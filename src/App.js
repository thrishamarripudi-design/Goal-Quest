// src/App.js
import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";

import Sidebar from "./components/Sidebar";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import MyGoalsPage from "./pages/MyGoalsPage";
import CheckInsPage from "./pages/CheckInsPage";
import TeamGoalsPage from "./pages/TeamGoalsPage";
import TeamCheckInsPage from "./pages/TeamCheckInsPage";
import ReportsPage from "./pages/ReportsPage";
import AdminPage from "./pages/AdminPage";
import AuditLogPage from "./pages/AuditLogPage";
import AllGoalsPage from "./pages/AllGoalsPage";

function ProtectedRoute({ children, allowedRoles }) {
  const { state } = useApp();
  const { currentUser } = state;

  if (!currentUser) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AppLayout() {
  const { state } = useApp();
  const location = useLocation();
  const isLogin = location.pathname === "/login" || location.pathname === "/";

  if (isLogin || !state.currentUser) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/my-goals" element={<ProtectedRoute><MyGoalsPage /></ProtectedRoute>} />
          <Route
            path="/check-ins"
            element={<ProtectedRoute allowedRoles={["employee"]}><CheckInsPage /></ProtectedRoute>}
          />
          <Route
            path="/team-goals"
            element={<ProtectedRoute allowedRoles={["manager", "admin"]}><TeamGoalsPage /></ProtectedRoute>}
          />
          <Route
            path="/team-checkins"
            element={<ProtectedRoute allowedRoles={["manager", "admin"]}><TeamCheckInsPage /></ProtectedRoute>}
          />
          <Route
            path="/reports"
            element={<ProtectedRoute allowedRoles={["manager", "admin"]}><ReportsPage /></ProtectedRoute>}
          />
          <Route
            path="/all-goals"
            element={<ProtectedRoute allowedRoles={["admin"]}><AllGoalsPage /></ProtectedRoute>}
          />
          <Route
            path="/admin"
            element={<ProtectedRoute allowedRoles={["admin"]}><AdminPage /></ProtectedRoute>}
          />
          <Route
            path="/audit-log"
            element={<ProtectedRoute allowedRoles={["admin"]}><AuditLogPage /></ProtectedRoute>}
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>

      <style>{`
        .app-shell {
          display: flex;
          min-height: 100vh;
          background: var(--navy);
        }
        .app-main {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          min-height: 100vh;
        }
      `}</style>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AppProvider>
  );
}