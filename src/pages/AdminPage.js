// src/pages/AdminPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, USERS, THRUST_AREAS, UOM_TYPES, QUARTERS } from "../data/mockData";
import { Settings, Users, Lock, Unlock, Share2, Plus, CheckCircle, AlertCircle, Globe } from "lucide-react";

function CycleConfigPanel() {
  const { state } = useApp();
  const [cycleOpen, setCycleOpen] = useState(true);

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <Settings size={18} style={{ color: "var(--accent)" }} />
        <div className="admin-card-title">Cycle Configuration</div>
      </div>
      <div className="cycle-info-grid">
        {[
          { label: "Cycle Year", value: state.cycleYear },
          { label: "Active Quarter", value: state.activeQuarter.toUpperCase() },
          { label: "Cycle Status", value: cycleOpen ? "Active" : "Closed", color: cycleOpen ? "var(--green)" : "var(--red)" },
          { label: "Goal Setting Phase", value: "1st May", note: "Opens" },
        ].map(({ label, value, color, note }) => (
          <div key={label} className="cycle-info-item">
            <div className="cii-label">{label}</div>
            <div className="cii-value" style={{ color: color || "var(--white)" }}>
              {value}
              {note && <span style={{ fontSize: "0.72rem", color: "var(--slate)", marginLeft: 6 }}>{note}</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="divider" />

      <div className="quarter-schedule">
        <div className="qs-title">Check-in Schedule</div>
        <div className="qs-grid">
          {[
            { phase: "Goal Setting", window: "1st May", action: "Create, Submit & Approve" },
            ...QUARTERS.map((q) => ({ phase: q.label, window: q.month, action: `Progress Update — ${q.period}` })),
          ].map(({ phase, window, action }) => (
            <div key={phase} className="qs-item">
              <div className="qs-phase">{phase}</div>
              <div className="qs-window">{window}</div>
              <div className="qs-action">{action}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
        <button className={`btn ${cycleOpen ? "btn-danger" : "btn-success"} btn-sm`} onClick={() => setCycleOpen((x) => !x)}>
          {cycleOpen ? <><Lock size={14} /> Close Cycle</> : <><Unlock size={14} /> Open Cycle</>}
        </button>
      </div>
    </div>
  );
}

function OrgHierarchyPanel() {
  const { state } = useApp();
  const managers = state.users.filter((u) => u.role === "manager");

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <Users size={18} style={{ color: "var(--purple)" }} />
        <div className="admin-card-title">Organisation Hierarchy</div>
      </div>
      {managers.map((mgr) => {
        const reports = state.users.filter((u) => u.managerId === mgr.id);
        return (
          <div key={mgr.id} className="org-group">
            <div className="org-manager">
              <div className="avatar" style={{ background: "linear-gradient(135deg, var(--green), var(--cyan))" }}>{mgr.avatar}</div>
              <div>
                <div className="org-mgr-name">{mgr.name}</div>
                <div className="org-mgr-dept">{mgr.department} · Manager</div>
              </div>
            </div>
            <div className="org-reports">
              {reports.map((emp) => (
                <div key={emp.id} className="org-report-item">
                  <div className="org-connector" />
                  <div className="avatar" style={{ width: 28, height: 28, fontSize: "0.65rem" }}>{emp.avatar}</div>
                  <div>
                    <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--white)" }}>{emp.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--slate)" }}>{emp.department} · Employee</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GoalUnlockPanel() {
  const { state, dispatch } = useApp();
  const [search, setSearch] = useState("");
  const [unlockNote, setUnlockNote] = useState({});

  const approvedGoals = state.goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED);
  const filtered = approvedGoals.filter((g) => {
    const emp = state.users.find((u) => u.id === g.employeeId);
    return (
      !search ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      emp?.name.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleUnlock = (goalId) => {
    dispatch({
      type: "UPDATE_GOAL",
      payload: {
        id: goalId,
        updates: { status: APPROVAL_STATUS.DRAFT },
        auditAction: `Goal unlocked by Admin. Reason: ${unlockNote[goalId] || "Admin intervention"}`,
        by: state.currentUser?.id,
      },
    });
  };

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <Unlock size={18} style={{ color: "var(--amber)" }} />
        <div className="admin-card-title">Goal Unlock (Exception Handling)</div>
      </div>
      <p style={{ fontSize: "0.875rem", color: "var(--slate)", marginBottom: 16 }}>
        Unlock approved goals for editing. All unlocks are audit-logged.
      </p>
      <input
        className="form-input"
        placeholder="Search by goal title or employee name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 16 }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 320, overflowY: "auto" }}>
        {filtered.slice(0, 10).map((goal) => {
          const emp = state.users.find((u) => u.id === goal.employeeId);
          return (
            <div key={goal.id} className="unlock-item">
              <div className="unlock-info">
                <div className="flex items-center gap-2">
                  <div className="avatar" style={{ width: 26, height: 26, fontSize: "0.6rem" }}>{emp?.avatar}</div>
                  <div>
                    <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--white)" }}>{goal.title}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--slate)" }}>{emp?.name} · {goal.thrustArea}</div>
                  </div>
                </div>
                <input
                  className="form-input"
                  placeholder="Reason for unlock..."
                  value={unlockNote[goal.id] || ""}
                  onChange={(e) => setUnlockNote((n) => ({ ...n, [goal.id]: e.target.value }))}
                  style={{ fontSize: "0.8rem", padding: "6px 10px", marginTop: 8 }}
                />
              </div>
              <button
                className="btn btn-ghost btn-sm"
                style={{ flexShrink: 0 }}
                onClick={() => handleUnlock(goal.id)}
              >
                <Unlock size={13} /> Unlock
              </button>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ color: "var(--slate)", fontSize: "0.875rem", textAlign: "center", padding: "20px 0" }}>
            No approved goals found.
          </div>
        )}
      </div>
    </div>
  );
}

function SharedGoalPusher() {
  const { state, dispatch } = useApp();
  const [form, setForm] = useState({
    thrustArea: "Compliance & Risk",
    title: "",
    description: "",
    uom: "zero",
    target: 0,
    weightage: 10,
  });
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [pushed, setPushed] = useState(false);

  const employees = state.users.filter((u) => u.role === "employee");

  const toggleEmployee = (id) => {
    setSelectedEmployees((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handlePush = () => {
    if (!form.title || !selectedEmployees.length) return;
    dispatch({
      type: "PUSH_SHARED_GOAL",
      payload: {
        sharedGoalTemplate: {
          ...form,
          cycleYear: state.cycleYear,
          weightage: Number(form.weightage),
        },
        targetEmployeeIds: selectedEmployees,
      },
    });
    setPushed(true);
    setTimeout(() => setPushed(false), 2500);
    setForm({ thrustArea: "Compliance & Risk", title: "", description: "", uom: "zero", target: 0, weightage: 10 });
    setSelectedEmployees([]);
  };

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <Share2 size={18} style={{ color: "var(--green)" }} />
        <div className="admin-card-title">Push Shared / Departmental Goal</div>
      </div>
      <p style={{ fontSize: "0.875rem", color: "var(--slate)", marginBottom: 16 }}>
        Push a KPI to multiple employees. Goal Title and Target are read-only for recipients; only weightage can be adjusted.
      </p>

      {pushed && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "var(--green-dim)", border: "1px solid rgba(34,200,122,0.25)", borderRadius: "var(--radius-sm)", marginBottom: 14, fontSize: "0.875rem", color: "var(--green)" }}>
          <CheckCircle size={15} /> Goal pushed to {selectedEmployees.length} employee(s) successfully!
        </div>
      )}

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">Thrust Area</label>
          <select className="form-select" value={form.thrustArea} onChange={(e) => setForm((f) => ({ ...f, thrustArea: e.target.value }))}>
            {THRUST_AREAS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Unit of Measurement</label>
          <select className="form-select" value={form.uom} onChange={(e) => setForm((f) => ({ ...f, uom: e.target.value }))}>
            {UOM_TYPES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Goal Title *</label>
        <input className="form-input" placeholder="e.g. Zero Safety Incidents" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">Target</label>
          {form.uom === "zero" ? (
            <input className="form-input" value="0 (Zero-based)" disabled />
          ) : form.uom === "timeline" ? (
            <input type="date" className="form-input" value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))} />
          ) : (
            <input type="number" className="form-input" value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))} />
          )}
        </div>
        <div className="form-group">
          <label className="form-label">Default Weightage (%)</label>
          <input type="number" className="form-input" value={form.weightage} onChange={(e) => setForm((f) => ({ ...f, weightage: e.target.value }))} min={10} max={100} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Select Recipients *</label>
        <div className="recipient-grid">
          {employees.map((emp) => (
            <div
              key={emp.id}
              className={`recipient-item ${selectedEmployees.includes(emp.id) ? "recipient-selected" : ""}`}
              onClick={() => toggleEmployee(emp.id)}
            >
              <div className="avatar" style={{ width: 28, height: 28, fontSize: "0.65rem" }}>{emp.avatar}</div>
              <div>
                <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--white)" }}>{emp.name.split(" ")[0]}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--slate)" }}>{emp.department}</div>
              </div>
              {selectedEmployees.includes(emp.id) && <CheckCircle size={14} style={{ color: "var(--green)", marginLeft: "auto" }} />}
            </div>
          ))}
        </div>
      </div>

      <button
        className="btn btn-primary"
        onClick={handlePush}
        disabled={!form.title || !selectedEmployees.length}
      >
        <Globe size={16} />
        Push to {selectedEmployees.length || 0} Employee{selectedEmployees.length !== 1 ? "s" : ""}
      </button>
    </div>
  );
}

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState("cycle");

  const sections = [
    { id: "cycle", label: "Cycle Config", icon: Settings },
    { id: "org", label: "Org Hierarchy", icon: Users },
    { id: "shared", label: "Shared Goals", icon: Share2 },
    { id: "unlock", label: "Goal Unlock", icon: Unlock },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Panel</h1>
          <p className="page-subtitle">Configure cycles, manage hierarchy, and handle exceptions</p>
        </div>
      </div>

      <div className="admin-layout">
        <div className="admin-sidebar">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`admin-nav-item ${activeSection === id ? "admin-nav-active" : ""}`}
              onClick={() => setActiveSection(id)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        <div className="admin-main">
          {activeSection === "cycle" && <CycleConfigPanel />}
          {activeSection === "org" && <OrgHierarchyPanel />}
          {activeSection === "shared" && <SharedGoalPusher />}
          {activeSection === "unlock" && <GoalUnlockPanel />}
        </div>
      </div>

      <style>{`
        .page { padding: 32px; max-width: 1100px; margin: 0 auto; }
        .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }

        .admin-layout { display: grid; grid-template-columns: 200px 1fr; gap: 20px; }
        .admin-sidebar { display: flex; flex-direction: column; gap: 4px; }
        .admin-nav-item {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 14px; border-radius: var(--radius-sm);
          border: none; background: transparent;
          color: var(--slate-light); font-family: var(--font-body);
          font-size: 0.875rem; font-weight: 500;
          cursor: pointer; transition: all var(--transition); text-align: left;
        }
        .admin-nav-item:hover { background: var(--card-bg); color: var(--white); }
        .admin-nav-active { background: rgba(79,142,247,0.12); color: var(--accent-bright); font-weight: 600; }

        .admin-card {
          background: var(--card-bg); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 24px;
        }
        .admin-card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; }
        .admin-card-title { font-family: var(--font-display); font-weight: 700; font-size: 1.1rem; color: var(--white); }

        .cycle-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .cycle-info-item { padding: 12px 16px; background: var(--navy-800); border-radius: var(--radius-sm); border: 1px solid var(--border); }
        .cii-label { font-size: 0.72rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; margin-bottom: 4px; }
        .cii-value { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }

        .quarter-schedule {}
        .qs-title { font-size: 0.78rem; font-weight: 600; color: var(--slate); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px; }
        .qs-grid { display: flex; flex-direction: column; gap: 6px; }
        .qs-item { display: grid; grid-template-columns: 180px 120px 1fr; gap: 12px; padding: 10px 12px; background: var(--navy-800); border-radius: var(--radius-sm); border: 1px solid var(--border); font-size: 0.82rem; }
        .qs-phase { font-weight: 600; color: var(--white); }
        .qs-window { color: var(--accent); }
        .qs-action { color: var(--slate); }

        .org-group { margin-bottom: 20px; }
        .org-manager { display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--navy-800); border-radius: var(--radius-sm); border: 1px solid var(--border-light); margin-bottom: 8px; }
        .org-mgr-name { font-family: var(--font-display); font-weight: 700; font-size: 0.95rem; color: var(--white); }
        .org-mgr-dept { font-size: 0.75rem; color: var(--slate); }
        .org-reports { padding-left: 30px; display: flex; flex-direction: column; gap: 6px; }
        .org-report-item { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--card-bg); border: 1px solid var(--border); border-radius: var(--radius-sm); position: relative; }
        .org-connector { position: absolute; left: -18px; top: 50%; width: 18px; height: 1px; background: var(--border-light); }

        .recipient-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
        .recipient-item {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 12px; background: var(--navy-800);
          border: 1px solid var(--border); border-radius: var(--radius-sm);
          cursor: pointer; transition: all var(--transition);
        }
        .recipient-item:hover { border-color: var(--border-light); }
        .recipient-selected { border-color: var(--green); background: var(--green-dim); }

        .unlock-item { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 12px; background: var(--navy-800); border: 1px solid var(--border); border-radius: var(--radius-sm); }
        .unlock-info { flex: 1; }

        @media (max-width: 768px) {
          .admin-layout { grid-template-columns: 1fr; }
          .admin-sidebar { flex-direction: row; flex-wrap: wrap; }
        }
      `}</style>
    </div>
  );
}