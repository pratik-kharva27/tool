import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

// Layout
import Header from './components/Layout/Header';
import Sidebar, { MobileNav } from './components/Layout/Sidebar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import RemoteConnect from './pages/RemoteConnect';
import RemoteSession from './pages/RemoteSession';
import JoinMeeting from './pages/JoinMeeting';
import Meeting from './pages/Meeting';
import Conversations from './pages/Conversations';
import FileManager from './pages/FileManager';

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function AppLayout({ children }) {
  return (
    <div className="flex h-screen bg-dark-900">
      <Sidebar />
      <div className="flex min-w-0 flex-col flex-1 overflow-hidden">
        <Header />
        <MobileNav />
        <main className="flex-1 overflow-y-auto p-3 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout><Dashboard /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppLayout><Dashboard /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/remote/new"
        element={
          <ProtectedRoute>
            <AppLayout><RemoteConnect /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/remote/:sessionId"
        element={
          <ProtectedRoute>
            <RemoteSession />
          </ProtectedRoute>
        }
      />
      <Route
        path="/meeting/new"
        element={
          <ProtectedRoute>
            <AppLayout><JoinMeeting /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/meeting/join"
        element={
          <ProtectedRoute>
            <AppLayout><JoinMeeting /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/meeting/:meetingId"
        element={
          <ProtectedRoute>
            <Meeting />
          </ProtectedRoute>
        }
      />
      <Route
        path="/files"
        element={
          <ProtectedRoute>
            <AppLayout><FileManager /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route path="/chat" element={<ProtectedRoute><AppLayout><Conversations /></AppLayout></ProtectedRoute>} />
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
