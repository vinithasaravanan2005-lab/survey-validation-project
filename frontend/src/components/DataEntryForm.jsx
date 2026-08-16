import React, { useState } from 'react';
import { api } from '../api';

const EMPTY = { record_id: '', age: '', household_size: '', income: '', working_hours: '', employment_status: 'Employed', enumerator_id: '' };

export default function DataEntryForm({ onSubmit }) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(null); setResult(null);
    try {
      const data = {
        age: Number(form.age),
        household_size: Number(form.household_size),
        income: form.income ? Number(form.income) : null,
        working_hours: Number(form.working_hours),
        employment_status: form.employment_status,
        enumerator_id: form.enumerator_id || 'MANUAL'
      };
      const res = await api.ingest(form.record_id || `MANUAL-${Date.now()}`, data);
      setResult(res.data);
      if (onSubmit) onSubmit();
    } catch (e) {
      setError(e.response?.data?.error || 'Submission failed. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const riskColor = result ? (result.risk_level === 'HIGH' ? 'var(--danger)' : result.risk_level === 'MEDIUM' ? 'var(--warning)' : 'var(--success)') : 'transparent';

  return (
    <div className="fade-up">
      <div className="page-header">
        <h1>📝 Data Entry</h1>
        <p>Submit a single survey record for real-time validation</p>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginBottom: 20, fontSize: '1rem' }}>Survey Record</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Record ID (optional)</label>
              <input type="text" placeholder="e.g. PLFS-2024-00001" value={form.record_id} onChange={e => set('record_id', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Enumerator ID</label>
              <input type="text" placeholder="e.g. ENUM-001" value={form.enumerator_id} onChange={e => set('enumerator_id', e.target.value)} />
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label>Age *</label>
                <input type="number" placeholder="0–120" value={form.age} onChange={e => set('age', e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Household Size *</label>
                <input type="number" placeholder="1–30" value={form.household_size} onChange={e => set('household_size', e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label>Monthly Income (₹)</label>
                <input type="number" placeholder="Leave blank if missing" value={form.income} onChange={e => set('income', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Working Hours / Week *</label>
                <input type="number" placeholder="0–100" value={form.working_hours} onChange={e => set('working_hours', e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label>Employment Status *</label>
              <select value={form.employment_status} onChange={e => set('employment_status', e.target.value)}>
                <option>Employed</option>
                <option>Unemployed</option>
                <option>Out of Labor Force</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" type="submit" disabled={loading}>
                {loading ? <><div className="spinner" /> Validating…</> : '🔍 Validate Record'}
              </button>
              <button className="btn btn-outline" type="button" onClick={() => { setForm(EMPTY); setResult(null); setError(null); }}>
                Clear
              </button>
            </div>
          </form>
        </div>

        {/* Result Panel */}
        <div>
          {error && <div className="alert alert-error">❌ {error}</div>}
          {result && (
            <div className="card fade-up" style={{ borderLeft: `4px solid ${riskColor}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: '1rem' }}>Validation Result</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className={`pill badge-${result.record_status}`}>{result.record_status.toUpperCase()}</span>
                  <span className={`pill badge-${result.risk_level}`}>{result.risk_level}</span>
                </div>
              </div>

              {/* Risk Score */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Risk Score</span>
                  <span style={{ fontWeight: 800, fontSize: '1.4rem', color: riskColor }}>{result.risk_score}<span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>/100</span></span>
                </div>
                <div className="risk-bar">
                  <div className="risk-fill" style={{ width: `${result.risk_score}%`, background: riskColor }} />
                </div>
              </div>

              <hr className="sep" />

              {/* Anomalies */}
              {result.anomalies_detected.length === 0 ? (
                <div className="alert alert-success">✅ No anomalies detected. Record is valid.</div>
              ) : (
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                    {result.anomalies_detected.length} anomaly/anomalies detected:
                  </div>
                  {result.anomalies_detected.map((a, i) => (
                    <div key={i} style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.07)', borderLeft: '3px solid var(--danger)', borderRadius: 6, marginBottom: 8 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 2 }}>{a.description}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rule: {a.ruleId} • Severity: <span style={{ textTransform: 'uppercase', color: 'var(--danger)', fontWeight: 600 }}>{a.severity}</span></div>
                    </div>
                  ))}
                </div>
              )}

              {/* ML Reasons */}
              {result.ml_reasons && result.ml_reasons.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>🤖 ML Explainability:</div>
                  {result.ml_reasons.map((r, i) => (
                    <div key={i} style={{ fontSize: '0.8rem', padding: '6px 10px', background: 'rgba(139,92,246,0.1)', borderRadius: 6, marginBottom: 4, color: 'var(--accent-purple)' }}>
                      {r}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!result && !error && (
            <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>
              <div style={{ fontSize: '2rem', marginBottom: 12 }}>🔬</div>
              <p>Fill in the form and hit <strong>Validate Record</strong> to see the real-time anomaly detection result here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
