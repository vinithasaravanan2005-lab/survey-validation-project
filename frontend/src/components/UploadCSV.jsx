import React, { useState, useRef } from 'react';
import { api } from '../api';

export default function UploadCSV({ onUploadComplete }) {
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileRef = useRef();

  const handleFile = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please upload a valid .csv file.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.uploadCSV(file);
      setResult(res.data);
      if (onUploadComplete) onUploadComplete();
    } catch (e) {
      setError(e.response?.data?.error || 'Upload failed. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <h1>📂 Upload CSV</h1>
        <p>Batch-upload survey data for automated validation and anomaly detection</p>
      </div>

      {/* Upload zone */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div
          className={`upload-zone${dragOver ? ' drag-over' : ''}`}
          onClick={() => fileRef.current.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
        >
          <div className="upload-icon">🗂️</div>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>Drag & drop your CSV file here</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>or click to browse</p>
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
        </div>

        <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" onClick={() => api.sampleCSV()}>
            ⬇️ Download Sample CSV
          </button>
        </div>
      </div>

      {loading && (
        <div className="alert alert-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="spinner" /> Processing records against Rule Engine and ML model…
          </div>
        </div>
      )}

      {error && <div className="alert alert-error">❌ {error}</div>}

      {result && (
        <div className="fade-up">
          <div className="alert alert-success">✅ Upload complete! {result.summary.total} records processed.</div>
          <div className="grid grid-3" style={{ marginBottom: 20 }}>
            <div className="card" style={{ textAlign: 'center' }}>
              <div className="card-title">Total Processed</div>
              <div className="stat-val" style={{ color: 'var(--accent-blue)' }}>{result.summary.total}</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div className="card-title">Flagged</div>
              <div className="stat-val" style={{ color: 'var(--danger)' }}>{result.summary.flagged}</div>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div className="card-title">High Risk</div>
              <div className="stat-val" style={{ color: '#ef4444' }}>{result.summary.high_risk}</div>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div className="card-title" style={{ margin: 0 }}>Flagged Records</div>
              <button className="btn btn-success" onClick={() => api.exportCSV()}>⬇️ Export Report CSV</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Record ID</th>
                    <th>Risk</th>
                    <th>Score</th>
                    <th>Violation Reasons</th>
                  </tr>
                </thead>
                <tbody>
                  {result.records.filter(r => r.record_status === 'flagged').slice(0, 30).map((r, i) => (
                    <tr key={i}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>{r.record_id}</td>
                      <td><span className={`pill badge-${r.risk_level}`}>{r.risk_level}</span></td>
                      <td style={{ fontWeight: 700 }}>{r.risk_score}/100</td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {r.anomalies_detected.map(a => a.description).join(' • ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
