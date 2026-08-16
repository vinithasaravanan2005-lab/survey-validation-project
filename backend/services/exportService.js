const fs = require('fs');

/**
 * Exports survey anomalies to a CSV format.
 * @param {Array} anomalies Array of anomaly objects (with record_id, risk_score, ruleId, description, severity)
 * @returns {String} File path of the exported CSV
 */
function exportAnomaliesToCSV(anomalies) {
  const filePath = `./reports/anomaly_report_${Date.now()}.csv`;
  const header = 'Record ID,Risk Score,Risk Level,Rule ID,Description,Severity\n';
  const rows = anomalies.map(a =>
    `"${a.record_id || ''}",${a.risk_score || 0},"${a.risk_level || ''}","${a.ruleId}","${a.description}","${a.severity}"`
  ).join('\n');

  if (!fs.existsSync('./reports')) {
    fs.mkdirSync('./reports');
  }

  fs.writeFileSync(filePath, header + rows);
  return filePath;
}

module.exports = { exportAnomaliesToCSV };
