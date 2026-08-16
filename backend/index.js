const express = require('express');
const axios = require('axios');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { evaluateRules } = require('./services/ruleEngine');
const { exportAnomaliesToCSV } = require('./services/exportService');

const app = express();
const port = process.env.PORT || 5000;
const ML_SERVICE_URL = 'http://127.0.0.1:8000';

// CORS for React frontend
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.json());

// Multer setup for CSV uploads
const upload = multer({ dest: 'uploads/' });

// ─── In-memory store (replaces MongoDB for now) ────────────────────────
const inMemoryRecords = [];

// ─── Health Check ───────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', service: 'Survey Data Backend API', records: inMemoryRecords.length });
});

// ─── Helper: process one survey record ─────────────────────────────────
async function processRecord(recordId, surveyData) {
  // 1. Rule-based deterministic validation
  const anomalies = evaluateRules(surveyData);

  // 2. ML probabilistic anomaly detection
  let mlScore = 0;
  let riskLevel = 'LOW';
  let mlReasons = [];
  try {
    const mlResponse = await axios.post(`${ML_SERVICE_URL}/predict`, {
      record_id: recordId,
      data: surveyData
    });
    mlScore = mlResponse.data.anomaly_score || 0;
    riskLevel = mlResponse.data.risk_level || 'LOW';
    mlReasons = mlResponse.data.reasons || [];

    if (mlResponse.data.flagged) {
      anomalies.push({
        ruleId: 'ML_ISOLATION_FOREST',
        description: `ML anomaly detected: ${mlReasons.join('; ')}`,
        severity: 'high'
      });
    }
  } catch (e) {
    mlReasons = ['ML service unavailable'];
  }

  const finalStatus = anomalies.length > 0 ? 'flagged' : 'cleared';

  return {
    record_id: recordId,
    data: surveyData,
    record_status: finalStatus,
    risk_score: mlScore,
    risk_level: riskLevel,
    anomalies_detected: anomalies,
    ml_reasons: mlReasons,
    timestamp: new Date().toISOString()
  };
}

// ─── Single Record Ingestion ────────────────────────────────────────────
app.post('/api/ingest', async (req, res) => {
  try {
    const surveyData = req.body.data;
    const recordId = req.body.record_id || `REC-${Date.now()}`;
    const result = await processRecord(recordId, surveyData);
    inMemoryRecords.push(result);
    res.json(result);
  } catch (error) {
    console.error('Ingestion error:', error.message);
    res.status(500).json({ error: 'Data ingestion failed', details: error.message });
  }
});

// ─── Batch CSV Upload ────────────────────────────────────────────────────
app.post('/api/upload-csv', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  const results = [];
  const rows = [];

  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', (row) => rows.push(row))
    .on('end', async () => {
      // Clean up temp file
      fs.unlinkSync(req.file.path);

      // Duplicate detection: track seen record_ids
      const seenIds = new Set();
      for (const row of rows) {
        const recordId = row.record_id || `REC-${Date.now()}-${Math.random()}`;
        
        // Cast numeric fields
        const surveyData = {
          ...row,
          age: Number(row.age),
          household_size: Number(row.household_size),
          income: row.income ? Number(row.income) : null,
          working_hours: Number(row.working_hours)
        };

        // Duplicate check
        if (seenIds.has(recordId)) {
          results.push({
            record_id: recordId,
            data: surveyData,
            record_status: 'flagged',
            risk_score: 100,
            risk_level: 'HIGH',
            anomalies_detected: [{ ruleId: 'DUP', description: 'Duplicate record_id detected', severity: 'high' }],
            ml_reasons: [],
            timestamp: new Date().toISOString()
          });
          continue;
        }
        seenIds.add(recordId);

        const result = await processRecord(recordId, surveyData);
        results.push(result);
        inMemoryRecords.push(result);
      }

      const summary = {
        total: results.length,
        flagged: results.filter(r => r.record_status === 'flagged').length,
        cleared: results.filter(r => r.record_status === 'cleared').length,
        high_risk: results.filter(r => r.risk_level === 'HIGH').length,
        medium_risk: results.filter(r => r.risk_level === 'MEDIUM').length,
        low_risk: results.filter(r => r.risk_level === 'LOW').length,
      };

      res.json({ summary, records: results });
    })
    .on('error', (err) => res.status(500).json({ error: err.message }));
});

// ─── Dashboard Metrics ──────────────────────────────────────────────────
app.get('/api/dashboard', (req, res) => {
  if (inMemoryRecords.length === 0) {
    return res.json({ total: 0, flagged: 0, cleared: 0, high_risk: 0, medium_risk: 0, low_risk: 0, enumerators: [], recent: [] });
  }

  // Enumerator-level analysis
  const enumeratorMap = {};
  for (const rec of inMemoryRecords) {
    const eid = rec.data.enumerator_id || 'Unknown';
    if (!enumeratorMap[eid]) enumeratorMap[eid] = { enumerator_id: eid, total: 0, flagged: 0 };
    enumeratorMap[eid].total++;
    if (rec.record_status === 'flagged') enumeratorMap[eid].flagged++;
  }
  const enumerators = Object.values(enumeratorMap).map(e => ({
    ...e,
    flag_rate: ((e.flagged / e.total) * 100).toFixed(1)
  })).sort((a, b) => b.flag_rate - a.flag_rate);

  res.json({
    total: inMemoryRecords.length,
    flagged: inMemoryRecords.filter(r => r.record_status === 'flagged').length,
    cleared: inMemoryRecords.filter(r => r.record_status === 'cleared').length,
    high_risk: inMemoryRecords.filter(r => r.risk_level === 'HIGH').length,
    medium_risk: inMemoryRecords.filter(r => r.risk_level === 'MEDIUM').length,
    low_risk: inMemoryRecords.filter(r => r.risk_level === 'LOW').length,
    enumerators: enumerators.slice(0, 10),
    recent: inMemoryRecords.slice(-20).reverse()
  });
});

// ─── Export Report as CSV ───────────────────────────────────────────────
app.get('/api/export', (req, res) => {
  const flagged = inMemoryRecords.filter(r => r.record_status === 'flagged');
  const filePath = exportAnomaliesToCSV(flagged.flatMap(r =>
    r.anomalies_detected.map(a => ({ ...a, record_id: r.record_id, risk_score: r.risk_score, risk_level: r.risk_level }))
  ));
  res.download(path.resolve(filePath), 'anomaly_report.csv');
});

// ─── Download Sample CSV ────────────────────────────────────────────────
app.get('/api/sample-csv', (req, res) => {
  const sampleCsvPath = path.resolve('../ml_service/synthetic_plfs.csv');
  if (fs.existsSync(sampleCsvPath)) {
    res.download(sampleCsvPath, 'sample_plfs_data.csv');
  } else {
    res.status(404).json({ error: 'Sample data not generated yet. Run generate_data.py first.' });
  }
});

app.listen(port, () => {
  console.log(`Backend API running on port ${port}`);
});
