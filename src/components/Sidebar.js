// src/components/Sidebar.js
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import {
  LayoutDashboard, Target, CheckSquare, Users, BarChart3,
  Settings, LogOut, Bell, FileText, Shield,
} from "lucide-react";

const NAV_ITEMS = {
  employee: [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/my-goals", label: "My Goals", icon: Target },
    { path: "/check-ins", label: "My Check-ins", icon: CheckSquare },
  ],
  manager: [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/my-goals", label: "My Goals", icon: Target },
    { path: "/team-goals", label: "Team Goals", icon: Users },
    { path: "/team-checkins", label: "Team Check-ins", icon: CheckSquare },
    { path: "/reports", label: "Reports", icon: BarChart3 },
  ],
  admin: [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/my-goals", label: "My Goals", icon: Target },
    { path: "/all-goals", label: "All Goals", icon: FileText },
    { path: "/team-checkins", label: "Check-ins", icon: CheckSquare },
    { path: "/reports", label: "Reports & Analytics", icon: BarChart3 },
    { path: "/admin", label: "Admin Panel", icon: Settings },
    { path: "/audit-log", label: "Audit Log", icon: Shield },
  ],
};

export default function Sidebar() {
  const { state, logout } = useApp();
  const { currentUser, notifications } = state;
  const navigate = useNavigate();

  if (!currentUser) return null;

  const navItems = NAV_ITEMS[currentUser.role] || [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const roleLabel = {
    employee: "Employee",
    manager: "Manager (L1)",
    admin: "Admin / HR",
  }[currentUser.role];

  const roleColor = {
    employee: "var(--accent)",
    manager: "var(--green)",
    admin: "var(--purple)",
  }[currentUser.role];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <div className="logo-icon">G</div>
          <div>
            <div className="logo-text">GoalQuest</div>
            <div className="logo-sub">Performance Portal</div>
          </div>
        </div>
      </div>

      <div className="sidebar-user">
        <div className="avatar avatar-lg">{currentUser.avatar}</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{currentUser.name}</div>
          <div className="sidebar-user-role" style={{ color: roleColor }}>
            {roleLabel}
          </div>
          <div className="sidebar-user-dept">{currentUser.department}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `nav-item ${isActive ? "nav-item-active" : ""}`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        {unreadCount > 0 && (
          <div className="sidebar-notifications">
            <Bell size={16} />
            <span>{unreadCount} new notification{unreadCount > 1 ? "s" : ""}</span>
          </div>
        )}
        <button className="btn btn-ghost btn-sm sidebar-logout" onClick={handleLogout}>
          <LogOut size={16} />
          Sign Out
        </button>
      </div>

      <style>{`
        .sidebar {
          width: 260px;
          min-width: 260px;
          background: var(--navy-800);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          height: 100vh;
          position: sticky;
          top: 0;
          overflow-y: auto;
        }
        .sidebar-brand {
          padding: 24px 20px 16px;
          border-bottom: 1px solid var(--border);
        }
        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .logo-icon {
          width: 38px;
          height: 38px;
          background: linear-gradient(135deg, var(--accent), var(--purple));
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 1.1rem;
          color: white;
          flex-shrink: 0;
        }
        .logo-text {
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 1rem;
          color: var(--white);
        }
        .logo-sub {
          font-size: 0.7rem;
          color: var(--slate);
          letter-spacing: 0.05em;
        }
        .sidebar-user {
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid var(--border);
        }
        .sidebar-user-info { flex: 1; min-width: 0; }
        .sidebar-user-name {
          font-weight: 600;
          font-size: 0.9rem;
          color: var(--white);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .sidebar-user-role {
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.02em;
        }
        .sidebar-user-dept {
          font-size: 0.72rem;
          color: var(--slate);
        }
        .sidebar-nav {
          flex: 1;
          padding: 16px 12px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .nav-section-label {
          font-size: 0.68rem;
          font-weight: 600;
          color: var(--slate);
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 0 8px;
          margin-bottom: 8px;
          margin-top: 4px;
        }
        .nav-item {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 10px 12px;
          border-radius: var(--radius-sm);
          color: var(--slate-light);
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 500;
          transition: all var(--transition);
        }
        .nav-item:hover {
          background: var(--card-bg);
          color: var(--white);
        }
        .nav-item-active {
          background: rgba(79,142,247,0.12);
          color: var(--accent-bright);
          font-weight: 600;
        }
        .nav-item-active:hover {
          background: rgba(79,142,247,0.18);
          color: var(--accent-bright);
        }
        .sidebar-footer {
          padding: 16px 12px;
          border-top: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .sidebar-notifications {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: var(--amber-dim);
          border: 1px solid rgba(245,166,35,0.2);
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          color: var(--amber);
        }
        .sidebar-logout {
          width: 100%;
          justify-content: center;
        }
      `}</style>
    </aside>
  );
}