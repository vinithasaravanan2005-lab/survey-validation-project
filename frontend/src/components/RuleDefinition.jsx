import React, { useState } from 'react';

const DEFAULT_RULES = [
  { id: '1', name: 'Age Check', type: 'hard', condition: '${age} < 0 || ${age} > 120', active: true },
  { id: '2', name: 'Income Missing', type: 'hard', condition: '${income} == null', active: true },
  { id: '3', name: 'Working Hours', type: 'hard', condition: '${working_hours} < 0 || ${working_hours} > 100', active: true },
  { id: '4', name: 'Household Size', type: 'hard', condition: '${household_size} < 1 || ${household_size} > 30', active: true },
  { id: '5', name: 'Employment Consistency', type: 'hard', condition: '${employment_status} == "Unemployed" && ${working_hours} > 0', active: true },
];

export default function RuleDefinition() {
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [newRule, setNewRule] = useState({ name: '', type: 'hard', condition: '' });
  const [msg, setMsg] = useState(null);

  const addRule = (e) => {
    e.preventDefault();
    if (!newRule.name || !newRule.condition) return;
    setRules(r => [...r, { ...newRule, id: String(Date.now()), active: true }]);
    setNewRule({ name: '', type: 'hard', condition: '' });
    setMsg({ type: 'success', text: '✅ Rule added successfully!' });
    setTimeout(() => setMsg(null), 3000);
  };

  const toggleRule = (id) => setRules(r => r.map(rule => rule.id === id ? { ...rule, active: !rule.active } : rule));

  const TYPE_COLOR = { hard: 'var(--danger)', soft: 'var(--warning)', probabilistic: 'var(--accent-purple)' };

  return (
    <div className="fade-up">
      <div className="page-header">
        <h1>⚙️ Rule Engine</h1>
        <p>Define and manage validation rules for incoming survey records</p>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        {/* Create Rule */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: 18 }}>Create New Rule</h3>
          {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
          <form onSubmit={addRule}>
            <div className="form-group">
              <label>Rule Name</label>
              <input type="text" placeholder="e.g. Minimum Age for Work" value={newRule.name}
                onChange={e => setNewRule(r => ({ ...r, name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Rule Type</label>
              <select value={newRule.type} onChange={e => setNewRule(r => ({ ...r, type: e.target.value }))}>
                <option value="hard">Hard Check (Error)</option>
                <option value="soft">Soft Check (Warning)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Condition Expression</label>
              <input type="text" placeholder={'e.g. ${age} < 15 && ${employment_status} == "Employed"'} value={newRule.condition}
                onChange={e => setNewRule(r => ({ ...r, condition: e.target.value }))} required />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
                Use <code>{"${field_name}"}</code> to reference fields. Expression should return <code>true</code> when anomaly is detected.
              </div>
            </div>
            <button className="btn btn-primary" type="submit">＋ Deploy Rule</button>
          </form>
        </div>

        {/* Active Rules */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1rem' }}>Active Rules</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{rules.filter(r => r.active).length} active</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {rules.map(rule => (
              <div key={rule.id} style={{
                padding: '12px 14px',
                background: rule.active ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.08)',
                borderRadius: 8,
                border: `1px solid ${rule.active ? 'var(--border)' : 'transparent'}`,
                opacity: rule.active ? 1 : 0.4,
                transition: 'all 0.2s'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.875rem' }}>{rule.name}</strong>
                    <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 99, background: `${TYPE_COLOR[rule.type]}20`, color: TYPE_COLOR[rule.type], fontWeight: 600 }}>
                      {rule.type.toUpperCase()}
                    </span>
                  </div>
                  <button className="btn btn-outline" style={{ padding: '4px 12px', fontSize: '0.75rem' }} onClick={() => toggleRule(rule.id)}>
                    {rule.active ? 'Disable' : 'Enable'}
                  </button>
                </div>
                <code style={{ fontSize: '0.78rem', color: 'var(--success)', display: 'block' }}>{rule.condition}</code>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
