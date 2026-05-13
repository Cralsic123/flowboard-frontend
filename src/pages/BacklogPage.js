import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import IssueModal from '../components/IssueModal';

const typeEmoji = { bug: '🐛', story: '📖', task: '✅', epic: '⚡' };
const STATUSES = ['todo', 'in progress', 'in review', 'development', 'testing', 'done', 'cancelled'];

export default function BacklogPage() {
  const { id: projectId } = useParams();
  const [issues, setIssues] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState({ type: '', status: '', priority: '', search: '' });

  useEffect(() => {
    api.get(`/projects/${projectId}`).then(r => setProject(r.data));
    loadIssues();
  }, [projectId]);

  const loadIssues = async () => {
    setLoading(true);
    try { const r = await api.get(`/issues/project/${projectId}`); setIssues(r.data); }
    finally { setLoading(false); }
  };

  const handleDelete = async (issueId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this issue?')) return;
    await api.delete(`/issues/${issueId}`);
    setIssues(prev => prev.filter(i => i.id !== issueId));
  };

  const handleSave = (saved) => {
    if (modal?.id) setIssues(prev => prev.map(i => i.id === saved.id ? saved : i));
    else setIssues(prev => [saved, ...prev]);
    setModal(null);
  };

  const filtered = issues.filter(i => {
    if (filter.type && i.type !== filter.type) return false;
    if (filter.status && i.status !== filter.status) return false;
    if (filter.priority && i.priority !== filter.priority) return false;
    if (filter.search && !i.title.toLowerCase().includes(filter.search.toLowerCase())) return false;
    return true;
  });

  const grouped = { bug: [], story: [], task: [], epic: [] };
  filtered.forEach(i => { if (grouped[i.type]) grouped[i.type].push(i); });

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1>📝 Backlog {project && <span style={{ fontSize: 14, color: 'var(--text3)', fontWeight: 400 }}>— {project.name}</span>}</h1>
        <button className="btn btn-primary" onClick={() => setModal('new')}>+ Create Issue</button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
        <input value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))} placeholder="🔍 Search issues..." style={{ maxWidth: 220 }} />
        <select value={filter.type} onChange={e => setFilter(f => ({ ...f, type: e.target.value }))} style={{ width: 'auto' }}>
          <option value="">All Types</option>
          <option value="bug">🐛 Bug</option>
          <option value="story">📖 Story</option>
          <option value="task">✅ Task</option>
          <option value="epic">⚡ Epic</option>
        </select>
        <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))} style={{ width: 'auto' }}>
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <select value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))} style={{ width: 'auto' }}>
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <span style={{ color: 'var(--text3)', fontSize: 13, alignSelf: 'center', marginLeft: 4 }}>{filtered.length} issues</span>
      </div>

      {/* Issues Table */}
      {filtered.length === 0 ? (
        <div className="empty-state"><div className="icon">📝</div><h3>No issues found</h3><p>Create an issue or adjust your filters</p></div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Table header */}
          <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 100px 100px 100px 80px 40px', gap: 12, padding: '10px 16px', background: 'var(--bg3)', borderBottom: '1px solid var(--border)', fontSize: 12, color: 'var(--text3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <span>Type</span><span>Title</span><span>Status</span><span>Priority</span><span>Assignee</span><span>Points</span><span></span>
          </div>
          {filtered.map((issue, i) => (
            <div
              key={issue.id}
              onClick={() => setModal(issue)}
              style={{ display: 'grid', gridTemplateColumns: '40px 1fr 100px 100px 100px 80px 40px', gap: 12, padding: '12px 16px', borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none', alignItems: 'center', cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
              onMouseLeave={e => e.currentTarget.style.background = ''}
            >
              <span title={issue.type} style={{ fontSize: 16 }}>{typeEmoji[issue.type] || '📌'}</span>
              <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</span>
              <span><span className={`badge badge-${issue.status.replace(/\s/g,'').toLowerCase()}`} style={{ fontSize: 11 }}>{issue.status}</span></span>
              <span><span className={`badge badge-${issue.priority}`} style={{ fontSize: 11 }}>{issue.priority}</span></span>
              <span style={{ color: 'var(--text3)', fontSize: 13 }}>{issue.assignee_name ? `${issue.assignee_avatar} ${issue.assignee_name}` : '—'}</span>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: issue.story_points ? 'var(--text)' : 'var(--text3)' }}>{issue.story_points || '—'}</span>
              <button onClick={e => handleDelete(issue.id, e)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 14, padding: 4 }} title="Delete">🗑️</button>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <IssueModal
          issue={modal === 'new' ? null : modal}
          projectId={projectId}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
