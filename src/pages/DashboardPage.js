import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recentIssues, setRecentIssues] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get('/projects');
        setProjects(r.data);
        // Load issues from first few projects
        if (r.data.length > 0) {
          const issuePromises = r.data.slice(0, 3).map(p => api.get(`/issues/project/${p.id}`));
          const results = await Promise.all(issuePromises);
          const all = results.flatMap(r => r.data).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 8);
          setRecentIssues(all);
        }
      } catch {} finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading...</span></div>;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 6 }}>{greeting}, {user?.name?.split(' ')[0]} {user?.avatar}</h1>
        <p style={{ color: 'var(--text3)' }}>Here's what's happening across your projects.</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 32 }}>
        {[
          { label: 'Projects', value: projects.length, icon: '🗂️', color: 'var(--accent)' },
          { label: 'Total Issues', value: projects.reduce((s, p) => s + parseInt(p.issue_count || 0), 0), icon: '🐛', color: 'var(--red)' },
          { label: 'Active Sprints', value: '—', icon: '🏃', color: 'var(--green)' },
          { label: 'Team Members', value: 1, icon: '👥', color: 'var(--purple)' },
        ].map(stat => (
          <div key={stat.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ fontSize: 28 }}>{stat.icon}</div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color: stat.color, fontFamily: 'var(--mono)' }}>{stat.value}</div>
              <div style={{ color: 'var(--text3)', fontSize: 13 }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Projects */}
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Your Projects</h2>
          {projects.length === 0 ? (
            <div className="card">
              <div className="empty-state" style={{ padding: '30px 20px' }}>
                <div className="icon">🗂️</div>
                <h3>No projects yet</h3>
                <p>Click the sidebar to create your first project</p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {projects.map(p => (
                <Link key={p.id} to={`/projects/${p.id}/board`} style={{ textDecoration: 'none' }}>
                  <div className="card" style={{ cursor: 'pointer', transition: 'border-color 0.15s', ':hover': { borderColor: 'var(--accent)' } }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: 8, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontFamily: 'var(--mono)', fontWeight: 700, color: '#fff', flexShrink: 0 }}>{p.key}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: 'var(--text)' }}>{p.name}</div>
                        <div style={{ color: 'var(--text3)', fontSize: 12 }}>{p.issue_count || 0} issues</div>
                      </div>
                      <span style={{ color: 'var(--text3)', fontSize: 18 }}>›</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Issues */}
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Recent Issues</h2>
          {recentIssues.length === 0 ? (
            <div className="card">
              <div className="empty-state" style={{ padding: '30px 20px' }}>
                <div className="icon">📝</div>
                <h3>No issues yet</h3>
                <p>Issues from your projects will appear here</p>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {recentIssues.map((issue, i) => (
                <div key={issue.id} style={{ padding: '12px 16px', borderBottom: i < recentIssues.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 16 }}>{typeIcon(issue.type)}</span>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>{timeAgo(issue.created_at)}</div>
                  </div>
                  <span className={`badge badge-${issue.status.replace(/\s/g,'').toLowerCase()}`}>{issue.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const typeIcon = t => ({ bug: '🐛', story: '📖', task: '✅', epic: '⚡' }[t] || '📌');

function timeAgo(date) {
  const s = (Date.now() - new Date(date)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}
