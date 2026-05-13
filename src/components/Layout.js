import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [showNewProject, setShowNewProject] = useState(false);
  const [form, setForm] = useState({ name: '', key: '', description: '' });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { id: activeProjectId } = useParams();

  useEffect(() => { fetchProjects(); }, []);

  const fetchProjects = async () => {
    try { const r = await api.get('/projects'); setProjects(r.data); } catch {}
  };

  const createProject = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/projects', form);
      setProjects(p => [r.data, ...p]);
      setShowNewProject(false);
      setForm({ name: '', key: '', description: '' });
      navigate(`/projects/${r.data.id}/board`);
    } catch (err) { alert(err.response?.data?.error || 'Error'); }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 240 : 60,
        background: 'var(--bg2)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.2s',
        overflow: 'hidden', flexShrink: 0,
        position: 'sticky', top: 0, height: '100vh'
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>⚡</div>
          {sidebarOpen && <span style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 15, background: 'linear-gradient(135deg, var(--accent), var(--accent2))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>FlowBoard</span>}
        </div>

        {/* Nav */}
        <nav style={{ padding: '12px 8px', flex: 1, overflowY: 'auto' }}>
          <NavLink to="/" end style={({ isActive }) => navStyle(isActive)}>
            <span>🏠</span>{sidebarOpen && 'Dashboard'}
          </NavLink>

          {sidebarOpen && <div style={{ padding: '16px 8px 6px', fontSize: 11, color: 'var(--text3)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Projects</div>}

          {projects.map(p => (
            <div key={p.id}>
              <NavLink to={`/projects/${p.id}/board`} style={({ isActive }) => ({ ...navStyle(isActive || String(activeProjectId) === String(p.id)), paddingLeft: sidebarOpen ? 10 : 12 })}>
                <span style={{ background: 'var(--bg4)', borderRadius: 4, padding: '1px 6px', fontSize: 11, fontFamily: 'var(--mono)', flexShrink: 0 }}>{p.key}</span>
                {sidebarOpen && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>}
              </NavLink>
              {sidebarOpen && String(activeProjectId) === String(p.id) && (
                <div style={{ paddingLeft: 12 }}>
                  {[
                    { to: `/projects/${p.id}/board`, label: '📋 Board' },
                    { to: `/projects/${p.id}/backlog`, label: '📝 Backlog' },
                    { to: `/projects/${p.id}/sprints`, label: '🏃 Sprints' },
                    { to: `/projects/${p.id}/pipelines`, label: '⚙️ Pipelines' },
                  ].map(({ to, label }) => (
                    <NavLink key={to} to={to} end style={({ isActive }) => ({ ...subNavStyle(isActive) })}>
                      {label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          ))}

          <button onClick={() => setShowNewProject(true)} className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 8, justifyContent: sidebarOpen ? 'flex-start' : 'center' }}>
            <span>+</span>{sidebarOpen && 'New Project'}
          </button>
        </nav>

        {/* User */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: 'var(--bg4)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 16 }}>{user?.avatar || '👤'}</div>
          {sidebarOpen && (
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
              <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: 12, padding: 0, cursor: 'pointer' }}>Sign out</button>
            </div>
          )}
          <button onClick={() => setSidebarOpen(s => !s)} style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: 14, cursor: 'pointer', padding: 4 }}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, overflow: 'auto', padding: '28px 32px', minHeight: '100vh' }}>
        <Outlet context={{ refreshProjects: fetchProjects }} />
      </main>

      {/* New Project Modal */}
      {showNewProject && (
        <div className="modal-overlay" onClick={() => setShowNewProject(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: 24, fontWeight: 700 }}>Create Project</h2>
            <form onSubmit={createProject}>
              <div className="form-group">
                <label>Project Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value, key: e.target.value.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,6) }))} placeholder="e.g. My Awesome App" required />
              </div>
              <div className="form-group">
                <label>Project Key *</label>
                <input value={form.key} onChange={e => setForm(f => ({ ...f, key: e.target.value.toUpperCase() }))} placeholder="e.g. MAA" maxLength={6} required style={{ fontFamily: 'var(--mono)' }} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="What is this project about?" />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewProject(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const navStyle = (active) => ({
  display: 'flex', alignItems: 'center', gap: 8,
  padding: '8px 10px', borderRadius: 8, fontSize: 14,
  color: active ? 'var(--text)' : 'var(--text2)',
  background: active ? 'var(--bg3)' : 'transparent',
  textDecoration: 'none', marginBottom: 2, transition: 'all 0.1s',
  fontWeight: active ? 500 : 400,
});

const subNavStyle = (active) => ({
  display: 'flex', alignItems: 'center', gap: 8,
  padding: '6px 10px', borderRadius: 6, fontSize: 13,
  color: active ? 'var(--text)' : 'var(--text2)',
  background: active ? 'var(--bg4)' : 'transparent',
  textDecoration: 'none', marginBottom: 1, transition: 'all 0.1s',
});
