import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProjectPage from './pages/ProjectPage';
import BoardPage from './pages/BoardPage';
import BacklogPage from './pages/BacklogPage';
import PipelinesPage from './pages/PipelinesPage';
import SprintsPage from './pages/SprintsPage';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading"><div className="spinner" /><span>Loading...</span></div>;
  return user ? children : <Navigate to="/login" />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="projects/:id" element={<ProjectPage />} />
            <Route path="projects/:id/board" element={<BoardPage />} />
            <Route path="projects/:id/backlog" element={<BacklogPage />} />
            <Route path="projects/:id/pipelines" element={<PipelinesPage />} />
            <Route path="projects/:id/sprints" element={<SprintsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
