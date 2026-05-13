import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';

const statusColor = { passing: 'var(--green)', failed: 'var(--red)', running: 'var(--accent)', pending: 'var(--yellow)' };
const statusIcon = { passing: '✅', failed: '❌', running: '🔄', pending: '⏳' };

const SAMPLE_STAGES = [
  { name: 'Build', status: 'passed', duration: 45 },
  { name: 'Test', status: 'passed', duration: 120 },
  { name: 'Lint', status: 'passed', duration: 15 },
  { name: 'Security Scan', status: 'passed', duration: 30 },
  { name: 'Deploy Staging', status: 'running', duration: 0 },
  { name: 'Deploy Prod', status: 'pending', duration: 0 },
];

export default function PipelinesPage() {
  const { id: projectId } = useParams();
  const [pipelines, setPipelines] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ name: 'CI/CD Pipeline', branch: 'main' });
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    api.get(`/projects/${projectId}`).then(r => setProject(r.data));
    loadPipelines();
  }, [projectId]);

  const loadPipelines = async () => {
    try { const r = await api.get(`/pipelines/project/${projectId}`); setPipelines(r.data); }
    finally { setLoading(false); }
  };

  const triggerPipeline = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/pipelines', { ...newForm, project_id: projectId, stages: SAMPLE_STAGES });
      setPipelines(prev => [r.data, ...prev]);
      setShowNew(false);
      setNewForm({ name: 'CI/CD Pipeline', branch: 'main' });
    } catch (err) { alert(err.response?.data?.error || 'Error'); }
  };

  const deletePipeline = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this pipeline run?')) return;
    await api.delete(`/pipelines/${id}`);
    setPipelines(prev => prev.filter(p => p.id !== id));
  };

  // Health summary
  const total = pipelines.length;
  const passing = pipelines.filter(p => p.status === 'passing').length;
  const failed = pipelines.filter(p => p.status === 'failed').length;
  const running = pipelines.filter(p => p.status === 'running').length;
  const healthPct = total ? Math.round((passing / total) * 100) : 100;

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1>⚙️ Pipelines {project && <span style={{ fontSize: 14, color: 'var(--text3)', fontWeight: 400 }}>— {project.name}</span>}</h1>
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>▶ Run Pipeline</button>
      </div>

      {/* Health Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 28 }}>
        <div className="card" style={{ textAlign: 'center', borderColor: healthPct >= 80 ? 'rgba(45,212,160,0.3)' : 'rgba(255,92,108,0.3)' }}>
          <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'var(--mono)', color: healthPct >= 80 ? 'var(--green)' : 'var(--red)' }}>{healthPct}%</div>
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>Pipeline Health</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--green)' }}>{passing}</div>
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>✅ Passing</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--red)' }}>{failed}</div>
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>❌ Failed</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{running}</div>
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>🔄 Running</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--text2)' }}>{total}</div>
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>Total Runs</div>
        </div>
      </div>

      {/* Pipeline list */}
      {pipelines.length === 0 ? (
        <div className="empty-state"><div className="icon">⚙️</div><h3>No pipelines yet</h3><p>Trigger a pipeline run to get started</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {pipelines.map(p => {
            const stages = Array.isArray(p.stages) ? p.stages : (typeof p.stages === 'string' ? JSON.parse(p.stages) : []);
            return (
              <div key={p.id} className="card" style={{ cursor: 'pointer', transition: 'border-color 0.15s', borderColor: expanded === p.id ? statusColor[p.status] : 'var(--border)' }}
                onClick={() => setExpanded(expanded === p.id ? null : p.id)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ fontSize: 20 }}>{statusIcon[p.status] || '❓'}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{p.name}</span>
                      <span style={{ background: 'var(--bg3)', borderRadius: 4, padding: '1px 7px', fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--text3)' }}>#{p.id}</span>
                      <span style={{ background: 'var(--bg4)', borderRadius: 4, padding: '1px 7px', fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--accent)' }}>🌿 {p.branch}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                      Triggered by {p.triggered_by_avatar} {p.triggered_by_name} · {timeAgo(p.created_at)} · {p.duration_seconds}s
                    </div>
                  </div>
                  <span className={`badge badge-${p.status}`}>{p.status}</span>
                  <button onClick={e => deletePipeline(p.id, e)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 14, padding: 4 }}>🗑️</button>
                  <span style={{ color: 'var(--text3)', transition: 'transform 0.2s', display: 'inline-block', transform: expanded === p.id ? 'rotate(180deg)' : '' }}>▼</span>
                </div>

                {/* Stages */}
                {expanded === p.id && stages.length > 0 && (
                  <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pipeline Stages</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto', paddingBottom: 4 }}>
                      {stages.map((stage, idx) => (
                        <React.Fragment key={stage.name}>
                          <div style={{ textAlign: 'center', minWidth: 110 }}>
                            <div style={{ background: stageColor(stage.status), borderRadius: 8, padding: '8px 12px', marginBottom: 6, border: `1px solid ${stageBorder(stage.status)}` }}>
                              <div style={{ fontSize: 16, marginBottom: 2 }}>{stageIcon(stage.status)}</div>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{stage.name}</div>
                              {stage.duration > 0 && <div style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>{stage.duration}s</div>}
                            </div>
                            <span className={`badge badge-${stage.status === 'passed' ? 'passing' : stage.status}`} style={{ fontSize: 10 }}>{stage.status}</span>
                          </div>
                          {idx < stages.length - 1 && <div style={{ width: 24, height: 2, background: 'var(--border2)', flexShrink: 0 }} />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New pipeline modal */}
      {showNew && (
        <div className="modal-overlay" onClick={() => setShowNew(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: 24, fontWeight: 700 }}>▶ Run Pipeline</h2>
            <form onSubmit={triggerPipeline}>
              <div className="form-group">
                <label>Pipeline Name</label>
                <input value={newForm.name} onChange={e => setNewForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Branch</label>
                <input value={newForm.branch} onChange={e => setNewForm(f => ({ ...f, branch: e.target.value }))} placeholder="main" required />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">▶ Trigger Run</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const stageColor = s => ({ passed: 'rgba(45,212,160,0.08)', failed: 'rgba(255,92,108,0.08)', running: 'rgba(108,140,255,0.08)', pending: 'rgba(156,163,175,0.05)' }[s] || 'var(--bg3)');
const stageBorder = s => ({ passed: 'rgba(45,212,160,0.3)', failed: 'rgba(255,92,108,0.3)', running: 'rgba(108,140,255,0.3)', pending: 'rgba(156,163,175,0.15)' }[s] || 'var(--border)');
const stageIcon = s => ({ passed: '✅', failed: '❌', running: '🔄', pending: '⏳' }[s] || '❓');

function timeAgo(date) {
  const s = (Date.now() - new Date(date)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}
