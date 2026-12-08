import React, { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext.jsx';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';
import './style.css';

const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/book" element={<BookParcelPage />} />
            <Route path="/my-parcels" element={<MyParcelsPage />} />
          </Route>
          <Route element={<ProtectedRoute role="agent" />}>
            <Route path="/agent" element={<Suspense fallback={<p role="status">Loading agent tools…</p>}><AgentPanel /></Suspense>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </AuthProvider>
  </BrowserRouter>
);
