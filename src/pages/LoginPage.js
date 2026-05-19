// src/pages/LoginPage.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { USERS } from "../data/mockData";
import { LogIn, Shield, User, Users, ChevronRight } from "lucide-react";

const DEMO_ROLES = [
  {
    role: "employee",
    label: "Employee",
    desc: "Create goals, log achievements, view check-ins",
    color: "var(--accent)",
    bg: "rgba(79,142,247,0.1)",
    border: "rgba(79,142,247,0.3)",
    icon: User,
    users: USERS.filter((u) => u.role === "employee"),
  },
  {
    role: "manager",
    label: "Manager (L1)",
    desc: "Approve goals, conduct check-ins, view team progress",
    color: "var(--green)",
    bg: "rgba(34,200,122,0.1)",
    border: "rgba(34,200,122,0.3)",
    icon: Users,
    users: USERS.filter((u) => u.role === "manager"),
  },
  {
    role: "admin",
    label: "Admin / HR",
    desc: "Full access: configure cycles, manage org, audit logs",
    color: "var(--purple)",
    bg: "rgba(167,139,250,0.1)",
    border: "rgba(167,139,250,0.3)",
    icon: Shield,
    users: USERS.filter((u) => u.role === "admin"),
  },
];

export default function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const handleLogin = () => {
    if (!selectedUser) return;
    login(selectedUser);
    navigate("/dashboard");
  };

  const roleConfig = DEMO_ROLES.find((r) => r.role === selectedRole);

  return (
    <div className="login-page">
      <div className="login-bg-grid" />
      <div className="login-glow" />

      <div className="login-container">
        <div className="login-header">
          <div className="login-logo">
            <div className="login-logo-icon">G</div>
            <div>
              <h1 className="login-title">GoalQuest</h1>
              <p className="login-tagline">Performance & Goal Management Portal</p>
            </div>
          </div>
          <div className="login-badge">
            <span>ATOMQUEST Hackathon 1.0</span>
          </div>
        </div>

        <div className="login-card">
          <h2 className="login-card-title">Select Your Role</h2>
          <p className="login-card-sub">
            Choose a role to demo the portal. Each role provides a different experience.
          </p>

          <div className="role-grid">
            {DEMO_ROLES.map(({ role, label, desc, color, bg, border, icon: Icon }) => (
              <button
                key={role}
                className={`role-card ${selectedRole === role ? "role-card-selected" : ""}`}
                style={{
                  "--role-color": color,
                  "--role-bg": bg,
                  "--role-border": border,
                }}
                onClick={() => {
                  setSelectedRole(role);
                  setSelectedUser(null);
                }}
              >
                <div className="role-card-icon">
                  <Icon size={22} style={{ color }} />
                </div>
                <div className="role-card-label">{label}</div>
                <div className="role-card-desc">{desc}</div>
                {selectedRole === role && (
                  <div className="role-card-check">✓</div>
                )}
              </button>
            ))}
          </div>

          {selectedRole && roleConfig && (
            <div className="user-select-section" style={{ "--role-color": roleConfig.color }}>
              <div className="user-select-label">Select User</div>
              <div className="user-list">
                {roleConfig.users.map((user) => (
                  <button
                    key={user.id}
                    className={`user-item ${selectedUser === user.id ? "user-item-selected" : ""}`}
                    onClick={() => setSelectedUser(user.id)}
                  >
                    <div className="avatar" style={{ background: `linear-gradient(135deg, ${roleConfig.color}, var(--purple))` }}>
                      {user.avatar}
                    </div>
                    <div className="user-item-info">
                      <div className="user-item-name">{user.name}</div>
                      <div className="user-item-dept">{user.email}</div>
                    </div>
                    {selectedUser === user.id && (
                      <div className="user-item-check" style={{ color: roleConfig.color }}>✓</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            className="btn btn-primary login-btn"
            disabled={!selectedUser}
            onClick={handleLogin}
          >
            <LogIn size={18} />
            Enter Portal
            <ChevronRight size={16} />
          </button>

          <div className="login-hint">
            <Shield size={13} />
            Demo credentials — no real authentication required
          </div>
        </div>

        <div className="login-features">
          {["Goal Creation & Approval", "Quarterly Check-ins", "Live Progress Tracking", "Analytics & Reports"].map((f) => (
            <div key={f} className="login-feature-pill">
              <span className="login-feature-dot" />
              {f}
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 24px;
        }
        .login-bg-grid {
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(rgba(79,142,247,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(79,142,247,0.04) 1px, transparent 1px);
          background-size: 40px 40px;
          pointer-events: none;
        }
        .login-glow {
          position: fixed;
          top: -200px;
          right: -200px;
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(79,142,247,0.12), transparent 70%);
          pointer-events: none;
        }
        .login-container {
          width: 100%;
          max-width: 620px;
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .login-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .login-logo {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .login-logo-icon {
          width: 52px;
          height: 52px;
          background: linear-gradient(135deg, var(--accent), var(--purple));
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 1.5rem;
          color: white;
        }
        .login-title {
          font-family: var(--font-display);
          font-size: 1.75rem;
          font-weight: 800;
          background: linear-gradient(135deg, var(--white), var(--accent-bright));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .login-tagline {
          font-size: 0.8rem;
          color: var(--slate);
        }
        .login-badge {
          padding: 6px 14px;
          background: rgba(167,139,250,0.12);
          border: 1px solid rgba(167,139,250,0.25);
          border-radius: 100px;
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--purple);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .login-card {
          background: var(--navy-700);
          border: 1px solid var(--border-light);
          border-radius: var(--radius-lg);
          padding: 32px;
          box-shadow: var(--shadow-lg);
        }
        .login-card-title {
          font-family: var(--font-display);
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--white);
          margin-bottom: 6px;
        }
        .login-card-sub {
          font-size: 0.875rem;
          color: var(--slate);
          margin-bottom: 24px;
        }
        .role-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 24px;
        }
        .role-card {
          background: var(--role-bg, var(--card-bg));
          border: 1px solid var(--role-border, var(--border));
          border-radius: var(--radius);
          padding: 18px 14px;
          cursor: pointer;
          text-align: center;
          transition: all var(--transition);
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        .role-card:hover { transform: translateY(-2px); }
        .role-card-selected {
          border-color: var(--role-color);
          background: var(--role-bg);
          box-shadow: 0 0 0 1px var(--role-color);
        }
        .role-card-icon {
          width: 42px;
          height: 42px;
          background: rgba(255,255,255,0.06);
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .role-card-label {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.875rem;
          color: var(--white);
        }
        .role-card-desc {
          font-size: 0.72rem;
          color: var(--slate);
          line-height: 1.4;
        }
        .role-card-check {
          position: absolute;
          top: 10px;
          right: 10px;
          width: 20px;
          height: 20px;
          background: var(--role-color);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.65rem;
          font-weight: 700;
          color: white;
        }
        .user-select-section {
          margin-bottom: 24px;
          animation: fadeIn 0.2s ease;
        }
        .user-select-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--slate);
          letter-spacing: 0.06em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        .user-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .user-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 14px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all var(--transition);
          text-align: left;
        }
        .user-item:hover { border-color: var(--role-color, var(--accent)); background: var(--card-hover); }
        .user-item-selected { border-color: var(--role-color, var(--accent)); background: rgba(79,142,247,0.07); }
        .user-item-info { flex: 1; }
        .user-item-name { font-weight: 600; font-size: 0.9rem; color: var(--white); }
        .user-item-dept { font-size: 0.78rem; color: var(--slate); }
        .user-item-check { font-size: 0.875rem; font-weight: 700; }
        .login-btn {
          width: 100%;
          justify-content: center;
          padding: 14px;
          font-size: 0.9375rem;
          font-weight: 600;
          margin-bottom: 12px;
        }
        .login-hint {
          display: flex;
          align-items: center;
          gap: 6px;
          justify-content: center;
          font-size: 0.78rem;
          color: var(--slate);
        }
        .login-features {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
        }
        .login-feature-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 100px;
          font-size: 0.78rem;
          color: var(--slate-light);
        }
        .login-feature-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--accent);
          flex-shrink: 0;
        }
        @media (max-width: 560px) {
          .role-grid { grid-template-columns: 1fr; }
          .login-header { flex-direction: column; align-items: flex-start; gap: 12px; }
        }
      `}</style>
    </div>
  );
}