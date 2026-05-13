import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';

const statusColor = { planning: 'var(--text3)', active: 'var(--accent)', completed: 'var(--green)' };

export default function SprintsPage() {
  const { id: projectId } = useParams();
  const [sprints, setSprints] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: '', start_date: '', end_date: '', goal: '' });

  useEffect(() => {
    api.get(`/projects/${projectId}`).then(r => setProject(r.data));
    loadSprints();
  }, [projectId]);

  const loadSprints = async () => {
    try { const r = await api.get(`/sprints/project/${projectId}`); setSprints(r.data); }
    finally { setLoading(false); }
  };

  const createSprint = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/sprints', { ...form, project_id: projectId });
      setSprints(prev => [r.data, ...prev]);
      setShowNew(false);
      setForm({ name: '', start_date: '', end_date: '', goal: '' });
    } catch (err) { alert(err.response?.data?.error || 'Error'); }
  };

  const updateStatus = async (id, status) => {
    try {
      const r = await api.patch(`/sprints/${id}/status`, { status });
      setSprints(prev => prev.map(s => s.id === id ? r.data : s));
    } catch {}
  };

  const daysLeft = (endDate) => {
    if (!endDate) return null;
    const d = Math.ceil((new Date(endDate) - new Date()) / 86400000);
    return d;
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1>🏃 Sprints {project && <span style={{ fontSize: 14, color: 'var(--text3)', fontWeight: 400 }}>— {project.name}</span>}</h1>
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ New Sprint</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Total Sprints', value: sprints.length, color: 'var(--text)' },
          { label: 'Active', value: sprints.filter(s => s.status === 'active').length, color: 'var(--accent)' },
          { label: 'Completed', value: sprints.filter(s => s.status === 'completed').length, color: 'var(--green)' },
          { label: 'Planning', value: sprints.filter(s => s.status === 'planning').length, color: 'var(--text3)' },
        ].map(stat => (
          <div key={stat.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--mono)', color: stat.color }}>{stat.value}</div>
            <div style={{ color: 'var(--text3)', fontSize: 13 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {sprints.length === 0 ? (
        <div className="empty-state"><div className="icon">🏃</div><h3>No sprints yet</h3><p>Create a sprint to start planning your work</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {sprints.map(sprint => {
            const days = daysLeft(sprint.end_date);
            const isActive = sprint.status === 'active';
            return (
              <div key={sprint.id} className="card" style={{ borderColor: isActive ? 'rgba(108,140,255,0.4)' : 'var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                      <h3 style={{ fontWeight: 700, fontSize: 16 }}>{sprint.name}</h3>
                      <span style={{ background: `${statusColor[sprint.status]}20`, color: statusColor[sprint.status], borderRadius: 20, padding: '2px 10px', fontSize: 12, fontWeight: 500 }}>{sprint.status}</span>
                      {isActive && days !== null && (
                        <span style={{ fontSize: 12, color: days <= 2 ? 'var(--red)' : 'var(--text3)' }}>
                          {days > 0 ? `${days} days left` : days === 0 ? 'Ends today' : `Ended ${Math.abs(days)}d ago`}
                        </span>
                      )}
                    </div>
                    {sprint.goal && <p style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 8 }}>🎯 {sprint.goal}</p>}
                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text3)' }}>
                      {sprint.start_date && <span>📅 Start: {new Date(sprint.start_date).toLocaleDateString()}</span>}
                      {sprint.end_date && <span>🏁 End: {new Date(sprint.end_date).toLocaleDateString()}</span>}
                    </div>
                    {sprint.start_date && sprint.end_date && sprint.status === 'active' && (
                      <div style={{ marginTop: 12 }}>
                        <div style={{ height: 4, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{ height: '100%', background: 'var(--accent)', borderRadius: 2, width: `${progressPct(sprint.start_date, sprint.end_date)}%`, transition: 'width 0.3s' }} />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{progressPct(sprint.start_date, sprint.end_date)}% through sprint</div>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    {sprint.status === 'planning' && (
                      <button className="btn btn-primary btn-sm" onClick={() => updateStatus(sprint.id, 'active')}>▶ Start</button>
                    )}
                    {sprint.status === 'active' && (
                      <button className="btn btn-sm" style={{ background: 'rgba(45,212,160,0.15)', color: 'var(--green)', border: 'none' }} onClick={() => updateStatus(sprint.id, 'completed')}>✓ Complete</button>
                    )}
                    {sprint.status === 'completed' && <span style={{ fontSize: 12, color: 'var(--green)' }}>✅ Done</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showNew && (
        <div className="modal-overlay" onClick={() => setShowNew(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: 24, fontWeight: 700 }}>🏃 Create Sprint</h2>
            <form onSubmit={createSprint}>
              <div className="form-group">
                <label>Sprint Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Sprint 1" required />
              </div>
              <div className="form-group">
                <label>Goal</label>
                <input value={form.goal} onChange={e => setForm(f => ({ ...f, goal: e.target.value }))} placeholder="What's the goal of this sprint?" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Date</label>
                  <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>End Date</label>
                  <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Sprint</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function progressPct(start, end) {
  const total = new Date(end) - new Date(start);
  const elapsed = new Date() - new Date(start);
  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
}
