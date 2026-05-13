import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import IssueModal from '../components/IssueModal';

const COLUMNS = [
  { id: 'todo', label: 'To Do', color: '#9ca3af' },
  { id: 'in progress', label: 'In Progress', color: '#6c8cff' },
  { id: 'development', label: 'Development', color: '#ff8c5a' },
  { id: 'in review', label: 'In Review', color: '#ffc85a' },
  { id: 'testing', label: 'Testing', color: '#b06aff' },
  { id: 'done', label: 'Done', color: '#2dd4a0' },
];

const typeEmoji = { bug: '🐛', story: '📖', task: '✅', epic: '⚡' };
const priorityDot = { low: '#2dd4a0', medium: '#ffc85a', high: '#ff8c5a', critical: '#ff5c6c' };

export default function BoardPage() {
  const { id: projectId } = useParams();
  const [issues, setIssues] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'new' | issue object
  const [filter, setFilter] = useState({ type: '', priority: '' });
  const dragItem = useRef(null);
  const dragOverCol = useRef(null);

  useEffect(() => {
    api.get(`/projects/${projectId}`).then(r => setProject(r.data));
    loadIssues();
  }, [projectId]);

  const loadIssues = async () => {
    setLoading(true);
    try {
      const r = await api.get(`/issues/project/${projectId}`);
      setIssues(r.data);
    } finally { setLoading(false); }
  };

  const handleDragStart = (e, issue) => {
    dragItem.current = issue;
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = async (e, colId) => {
    e.preventDefault();
    if (!dragItem.current || dragItem.current.status === colId) return;
    const updated = { ...dragItem.current, status: colId };
    setIssues(prev => prev.map(i => i.id === updated.id ? updated : i));
    try { await api.patch(`/issues/${updated.id}/status`, { status: colId }); }
    catch { loadIssues(); }
    dragItem.current = null;
  };

  const handleDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };

  const filteredIssues = issues.filter(i => {
    if (filter.type && i.type !== filter.type) return false;
    if (filter.priority && i.priority !== filter.priority) return false;
    return true;
  });

  const handleSave = (saved) => {
    if (modal?.id) {
      setIssues(prev => prev.map(i => i.id === saved.id ? saved : i));
    } else {
      setIssues(prev => [saved, ...prev]);
    }
    setModal(null);
  };

  const handleDelete = async (issueId) => {
    if (!window.confirm('Delete this issue?')) return;
    await api.delete(`/issues/${issueId}`);
    setIssues(prev => prev.filter(i => i.id !== issueId));
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div style={{ height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div className="page-header" style={{ flexShrink: 0 }}>
        <div>
          <h1>📋 Board {project && <span style={{ fontSize: 14, color: 'var(--text3)', fontWeight: 400 }}>— {project.name}</span>}</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select value={filter.type} onChange={e => setFilter(f => ({ ...f, type: e.target.value }))} style={{ width: 'auto' }}>
            <option value="">All Types</option>
            <option value="bug">🐛 Bug</option>
            <option value="story">📖 Story</option>
            <option value="task">✅ Task</option>
            <option value="epic">⚡ Epic</option>
          </select>
          <select value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))} style={{ width: 'auto' }}>
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <button className="btn btn-primary" onClick={() => setModal('new')}>+ Create Issue</button>
        </div>
      </div>

      {/* Board */}
      <div style={{ display: 'flex', gap: 14, overflow: 'auto', flex: 1, paddingBottom: 16 }}>
        {COLUMNS.map(col => {
          const colIssues = filteredIssues.filter(i => i.status === col.id);
          return (
            <div
              key={col.id}
              onDrop={e => handleDrop(e, col.id)}
              onDragOver={handleDragOver}
              style={{ minWidth: 240, width: 240, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 0 }}
            >
              {/* Column header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{col.label}</span>
                <span style={{ background: 'var(--bg3)', color: 'var(--text3)', borderRadius: 10, padding: '1px 7px', fontSize: 11, fontFamily: 'var(--mono)' }}>{colIssues.length}</span>
              </div>

              {/* Cards */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 80, borderRadius: 10, padding: '8px', background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--border)' }}>
                {colIssues.map(issue => (
                  <div
                    key={issue.id}
                    draggable
                    onDragStart={e => handleDragStart(e, issue)}
                    onClick={() => setModal(issue)}
                    style={{
                      background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10,
                      padding: '12px', cursor: 'grab', transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = col.color; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = ''; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <span style={{ fontSize: 16 }}>{typeEmoji[issue.type] || '📌'}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: priorityDot[issue.priority] || '#9ca3af' }} title={issue.priority} />
                        <button onClick={e => { e.stopPropagation(); handleDelete(issue.id); }} style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: 12, cursor: 'pointer', opacity: 0.5, padding: 2 }} title="Delete">✕</button>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, marginBottom: 8, color: 'var(--text)' }}>{issue.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className={`badge badge-${issue.type}`} style={{ fontSize: 11, padding: '1px 7px' }}>{issue.type}</span>
                      {issue.story_points > 0 && <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--mono)', background: 'var(--bg3)', borderRadius: 4, padding: '1px 6px' }}>{issue.story_points}pt</span>}
                    </div>
                    {issue.assignee_name && (
                      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text3)', fontSize: 11 }}>
                        <span>{issue.assignee_avatar || '👤'}</span>
                        <span>{issue.assignee_name}</span>
                      </div>
                    )}
                  </div>
                ))}
                {colIssues.length === 0 && <div style={{ color: 'var(--text3)', fontSize: 12, textAlign: 'center', padding: '16px 8px' }}>Drop here</div>}
              </div>
            </div>
          );
        })}
      </div>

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
