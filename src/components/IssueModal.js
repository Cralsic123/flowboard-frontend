import React, { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['todo', 'in progress', 'in review', 'development', 'testing', 'done', 'cancelled'];
const TYPES = ['bug', 'story', 'task', 'epic'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

export default function IssueModal({ issue, projectId, onClose, onSave, mode = 'edit' }) {
  const { user } = useAuth();
  const [form, setForm] = useState(issue || {
    title: '', description: '', type: 'task', status: 'todo', priority: 'medium', story_points: 0
  });
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (issue?.id) {
      api.get(`/issues/${issue.id}`).then(r => {
        setForm(r.data);
        setComments(r.data.comments || []);
      }).catch(() => {});
    }
  }, [issue?.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let result;
      if (issue?.id) {
        result = await api.put(`/issues/${issue.id}`, form);
      } else {
        result = await api.post('/issues', { ...form, project_id: projectId });
      }
      onSave(result.data);
    } catch (err) { alert(err.response?.data?.error || 'Error saving'); }
    finally { setLoading(false); }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const r = await api.post(`/issues/${issue.id}/comments`, { body: newComment });
      setComments(c => [...c, r.data]);
      setNewComment('');
    } catch {}
  };

  const typeEmoji = { bug: '🐛', story: '📖', task: '✅', epic: '⚡' };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontWeight: 700, fontSize: 18 }}>{issue?.id ? 'Edit Issue' : 'Create Issue'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: 20, cursor: 'pointer', padding: 4 }}>✕</button>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Describe the issue..." required autoFocus />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Type</label>
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {TYPES.map(t => <option key={t} value={t}>{typeEmoji[t]} {t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Story Points</label>
              <input type="number" min="0" max="100" value={form.story_points} onChange={e => setForm(f => ({ ...f, story_points: e.target.value }))} />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Add more context..." />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
            {issue?.id && (
              <span style={{ fontSize: 12, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
                #{issue.id} · Created {timeAgo(issue.created_at)}
              </span>
            )}
            <div style={{ display: 'flex', gap: 10, marginLeft: 'auto' }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Issue'}</button>
            </div>
          </div>
        </form>

        {/* Comments */}
        {issue?.id && (
          <div style={{ marginTop: 28, borderTop: '1px solid var(--border)', paddingTop: 24 }}>
            <h3 style={{ marginBottom: 16, fontSize: 14, fontWeight: 700, color: 'var(--text2)' }}>Comments ({comments.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              {comments.map(c => (
                <div key={c.id} style={{ display: 'flex', gap: 10 }}>
                  <div style={{ width: 28, height: 28, background: 'var(--bg4)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 14 }}>{c.avatar || '👤'}</div>
                  <div style={{ flex: 1, background: 'var(--bg3)', borderRadius: 8, padding: '8px 12px' }}>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 4 }}><strong style={{ color: 'var(--text2)' }}>{c.name}</strong> · {timeAgo(c.created_at)}</div>
                    <div style={{ fontSize: 13 }}>{c.body}</div>
                  </div>
                </div>
              ))}
              {comments.length === 0 && <p style={{ color: 'var(--text3)', fontSize: 13 }}>No comments yet.</p>}
            </div>
            <form onSubmit={addComment} style={{ display: 'flex', gap: 8 }}>
              <input value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Add a comment..." style={{ flex: 1 }} />
              <button type="submit" className="btn btn-primary btn-sm">Post</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

function timeAgo(date) {
  const s = (Date.now() - new Date(date)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}
