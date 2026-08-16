import React, { useState } from 'react'
import Dashboard from './components/Dashboard'
import UploadCSV from './components/UploadCSV'
import DataEntryForm from './components/DataEntryForm'
import RuleDefinition from './components/RuleDefinition'
import './index.css'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'upload',    label: 'Upload CSV', icon: '📂' },
  { id: 'entry',     label: 'Data Entry', icon: '📝' },
  { id: 'rules',     label: 'Rule Engine', icon: '⚙️' },
];

function App() {
  const [active, setActive] = useState('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = () => setRefreshKey(k => k + 1);

  const renderPage = () => {
    switch (active) {
      case 'dashboard': return <Dashboard refreshKey={refreshKey} />;
      case 'upload':    return <UploadCSV onUploadComplete={refresh} />;
      case 'entry':     return <DataEntryForm onSubmit={refresh} />;
      case 'rules':     return <RuleDefinition />;
      default:          return <Dashboard refreshKey={refreshKey} />;
    }
  };

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <nav className="sidebar">
        <div className="sidebar-logo">Survey<br />Intelligence<br />Platform</div>
        {NAV.map(item => (
          <button
            key={item.id}
            className={`nav-item${active === item.id ? ' active' : ''}`}
            onClick={() => setActive(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', padding: '0 8px', lineHeight: 1.5 }}>
          NSO · MoSPI<br />PLFS Validation Platform<br />v1.0
        </div>
      </nav>

      {/* Main content */}
      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}

export default App
