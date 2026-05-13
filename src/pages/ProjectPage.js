import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get(`/projects/${id}`).then(r => setProject(r.data)).catch(() => navigate('/'));
    api.get(`/projects/${id}/stats`).then(r => setStats(r.data)).catch(() => {});
  }, [id]);

  if (!project) return <div className="loading"><div className="spinner" /></div>;

  const navCards = [
    { to: `/projects/${id}/board`, icon: '📋', label: 'Board', desc: 'Drag & drop Kanban board' },
    { to: `/projects/${id}/backlog`, icon: '📝', label: 'Backlog', desc: 'Manage all issues' },
    { to: `/projects/${id}/sprints`, icon: '🏃', label: 'Sprints', desc: 'Plan and track sprints' },
    { to: `/projects/${id}/pipelines`, icon: '⚙️', label: 'Pipelines', desc: 'CI/CD pipeline health' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <div style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: 8, padding: '4px 10px', fontSize: 12, fontFamily: 'var(--mono)', fontWeight: 700, color: '#fff' }}>{project.key}</div>
            <h1 style={{ fontSize: 22 }}>{project.name}</h1>
          </div>
          {project.description && <p style={{ color: 'var(--text3)' }}>{project.description}</p>}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 32 }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{stats.total}</div>
            <div style={{ color: 'var(--text3)', fontSize: 13 }}>Total Issues</div>
          </div>
          {stats.byType?.map(t => (
            <div key={t.type} className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--mono)', color: typeColor(t.type) }}>{t.count}</div>
              <div style={{ color: 'var(--text3)', fontSize: 13, textTransform: 'capitalize' }}>{t.type}s</div>
            </div>
          ))}
        </div>
      )}

      {/* Nav */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
        {navCards.map(c => (
          <Link key={c.to} to={c.to} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ cursor: 'pointer', transition: 'all 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = ''; }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>{c.icon}</div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{c.label}</div>
              <div style={{ color: 'var(--text3)', fontSize: 13 }}>{c.desc}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Status distribution */}
      {stats?.byStatus?.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Issue Status Distribution</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {stats.byStatus.map(s => (
              <div key={s.status} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`badge badge-${s.status.replace(/\s/g,'').toLowerCase()}`}>{s.status}</span>
                <span style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{s.count}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, height: 8, borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
            {stats.byStatus.map((s, i) => (
              <div key={s.status} style={{ flex: parseInt(s.count), background: statusBarColor(s.status, i), transition: 'flex 0.3s' }} title={`${s.status}: ${s.count}`} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const typeColor = t => ({ bug: 'var(--red)', story: 'var(--accent)', task: 'var(--green)', epic: 'var(--purple)' }[t] || 'var(--text2)');
const statusBarColor = (s, i) => {
  const colors = ['#6c8cff','#2dd4a0','#ffc85a','#ff8c5a','#9ca3af','#b06aff'];
  return colors[i % colors.length];
};
