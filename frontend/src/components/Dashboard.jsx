import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { api } from '../api';

const COLORS = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#10b981' };
const PIE_COLORS = ['#ef4444', '#f59e0b', '#10b981'];

function StatCard({ label, value, color, sub }) {
  return (
    <div className="card fade-up">
      <div className="card-title">{label}</div>
      <div className="stat-val" style={{ color }}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function Dashboard({ refreshKey }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.dashboard()
      .then(r => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) return <div className="page-header"><p style={{ color: 'var(--text-muted)' }}>Loading dashboard…</p></div>;
  if (!data || data.total === 0) return (
    <div>
      <div className="page-header">
        <h1>📊 Dashboard</h1>
        <p>No data yet. Upload a CSV or submit a record to get started.</p>
      </div>
      <div className="alert alert-info">💡 Go to <strong>Upload CSV</strong> to batch-load the synthetic PLFS dataset.</div>
    </div>
  );

  const pieData = [
    { name: 'High Risk', value: data.high_risk },
    { name: 'Medium Risk', value: data.medium_risk },
    { name: 'Low Risk', value: data.low_risk },
  ];

  const enumData = data.enumerators.slice(0, 8).map(e => ({
    name: e.enumerator_id,
    flagged: e.flagged,
    total: e.total,
    rate: parseFloat(e.flag_rate)
  }));

  return (
    <div>
      <div className="page-header fade-up">
        <h1>📊 Dashboard</h1>
        <p>Real-time metrics for the PLFS Survey Data Validation Platform</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <StatCard label="Total Records" value={data.total.toLocaleString()} color="var(--accent-blue)" />
        <StatCard label="Flagged" value={data.flagged.toLocaleString()} color="var(--danger)" sub={`${((data.flagged/data.total)*100).toFixed(1)}% of total`} />
        <StatCard label="Cleared" value={data.cleared.toLocaleString()} color="var(--success)" />
        <StatCard label="High Risk" value={data.high_risk.toLocaleString()} color="#ef4444" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* Risk Distribution Pie */}
        <div className="card">
          <div className="card-title">Risk Distribution</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Enumerator Flag Rate Bar */}
        <div className="card">
          <div className="card-title">Enumerator Anomaly Rate (%)</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={enumData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                labelStyle={{ color: '#f1f5f9' }}
              />
              <Bar dataKey="rate" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Flagged Records */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 16 }}>Recent Flagged Records</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Status</th>
                <th>Risk Level</th>
                <th>Risk Score</th>
                <th>Anomalies</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.filter(r => r.record_status === 'flagged').slice(0, 10).map((r, i) => (
                <tr key={i}>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>{r.record_id}</td>
                  <td><span className={`pill badge-${r.record_status}`}>{r.record_status.toUpperCase()}</span></td>
                  <td><span className={`pill badge-${r.risk_level}`}>{r.risk_level}</span></td>
                  <td>
                    <div style={{ display: 'flex', align: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, color: r.risk_level === 'HIGH' ? 'var(--danger)' : r.risk_level === 'MEDIUM' ? 'var(--warning)' : 'var(--success)' }}>
                        {r.risk_score}
                      </span>
                      <div className="risk-bar" style={{ width: 60, display: 'inline-block' }}>
                        <div className="risk-fill" style={{ width: `${r.risk_score}%`, background: COLORS[r.risk_level] || '#64748b' }} />
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: 280 }}>
                    {r.anomalies_detected.map(a => a.description).join('; ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
