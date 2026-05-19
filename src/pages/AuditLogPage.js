// src/pages/AuditLogPage.js
import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";
import { Shield, Search, Filter, Download } from "lucide-react";

function exportToCSV(data, filename) {
  if (!data.length) return;
  const keys = Object.keys(data[0]);
  const rows = data.map((r) => keys.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","));
  const csv = [keys.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function AuditLogPage() {
  const { state } = useApp();
  const [search, setSearch] = useState("");
  const [filterUser, setFilterUser] = useState("all");
  const [filterAction, setFilterAction] = useState("all");

  // Flatten all audit log entries from all goals
  const allLogs = useMemo(() => {
    const logs = [];
    state.goals.forEach((goal) => {
      const emp = state.users.find((u) => u.id === goal.employeeId);
      (goal.auditLog || []).forEach((log) => {
        const actor = state.users.find((u) => u.id === log.by);
        logs.push({
          goalId: goal.id,
          goalTitle: goal.title,
          employeeName: emp?.name || "Unknown",
          actorName: actor?.name || log.by || "System",
          actorRole: actor?.role || "system",
          action: log.action,
          details: log.details || "",
          timestamp: log.at,
          date: new Date(log.at).toLocaleDateString(),
          time: new Date(log.at).toLocaleTimeString(),
        });
      });
    });
    // Sort newest first
    return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [state.goals, state.users]);

  const uniqueActors = [...new Set(allLogs.map((l) => l.actorName))];
  const uniqueActions = [...new Set(allLogs.map((l) => l.action.split(":")[0].split("–")[0].trim()))];

  const filtered = allLogs.filter((log) => {
    const matchSearch =
      !search ||
      log.goalTitle.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.actorName.toLowerCase().includes(search.toLowerCase()) ||
      log.employeeName.toLowerCase().includes(search.toLowerCase());
    const matchUser = filterUser === "all" || log.actorName === filterUser;
    const matchAction = filterAction === "all" || log.action.startsWith(filterAction);
    return matchSearch && matchUser && matchAction;
  });

  const exportRows = filtered.map((l) => ({
    Date: l.date,
    Time: l.time,
    "Goal Title": l.goalTitle,
    Employee: l.employeeName,
    "Actor": l.actorName,
    "Actor Role": l.actorRole,
    Action: l.action,
    Details: l.details,
  }));

  const actionColor = (action) => {
    if (action.toLowerCase().includes("approved")) return "var(--green)";
    if (action.toLowerCase().includes("returned") || action.toLowerCase().includes("rework")) return "var(--red)";
    if (action.toLowerCase().includes("submit")) return "var(--amber)";
    if (action.toLowerCase().includes("created")) return "var(--accent)";
    if (action.toLowerCase().includes("unlock")) return "var(--purple)";
    if (action.toLowerCase().includes("check-in") || action.toLowerCase().includes("achievement")) return "var(--cyan)";
    return "var(--slate-light)";
  };

  const actionBg = (action) => {
    if (action.toLowerCase().includes("approved")) return "var(--green-dim)";
    if (action.toLowerCase().includes("returned")) return "var(--red-dim)";
    if (action.toLowerCase().includes("submit")) return "var(--amber-dim)";
    if (action.toLowerCase().includes("created")) return "var(--accent-dim)";
    if (action.toLowerCase().includes("unlock")) return "var(--purple-dim)";
    if (action.toLowerCase().includes("check-in") || action.toLowerCase().includes("achievement")) return "rgba(34,211,238,0.1)";
    return "rgba(255,255,255,0.05)";
  };

  const roleColor = { employee: "var(--accent)", manager: "var(--green)", admin: "var(--purple)", system: "var(--slate)" };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">
            Complete change history — all goal modifications, approvals, and system events
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => exportToCSV(exportRows, "GoalQuest_AuditLog.csv")}>
          <Download size={16} /> Export Log
        </button>
      </div>

      {/* Stats row */}
      <div className="audit-stats">
        {[
          { label: "Total Events", value: allLogs.length, color: "var(--accent)" },
          { label: "Goal Approvals", value: allLogs.filter((l) => l.action.toLowerCase().includes("approved")).length, color: "var(--green)" },
          { label: "Returns / Reworks", value: allLogs.filter((l) => l.action.toLowerCase().includes("returned")).length, color: "var(--red)" },
          { label: "Check-ins", value: allLogs.filter((l) => l.action.toLowerCase().includes("check-in")).length, color: "var(--cyan)" },
        ].map(({ label, value, color }) => (
          <div key={label} className="audit-stat-card">
            <div className="asc-value" style={{ color }}>{value}</div>
            <div className="asc-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="audit-filters">
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--slate)" }} />
          <input
            className="form-input"
            placeholder="Search goals, actions, users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <select className="form-select" value={filterUser} onChange={(e) => setFilterUser(e.target.value)} style={{ minWidth: 160 }}>
          <option value="all">All Users</option>
          {uniqueActors.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="form-select" value={filterAction} onChange={(e) => setFilterAction(e.target.value)} style={{ minWidth: 200 }}>
          <option value="all">All Actions</option>
          {uniqueActions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <div style={{ color: "var(--slate)", fontSize: "0.82rem", flexShrink: 0 }}>
          {filtered.length} event{filtered.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Log table */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Goal</th>
                <th>Employee</th>
                <th>Action</th>
                <th>Actor</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log, idx) => (
                <tr key={idx}>
                  <td style={{ whiteSpace: "nowrap", fontFamily: "monospace", fontSize: "0.78rem" }}>
                    <div style={{ color: "var(--white)" }}>{log.date}</div>
                    <div style={{ color: "var(--slate)", fontSize: "0.7rem" }}>{log.time}</div>
                  </td>
                  <td>
                    <div style={{ color: "var(--white)", fontWeight: 500, fontSize: "0.875rem", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {log.goalTitle}
                    </div>
                  </td>
                  <td style={{ color: "var(--slate-light)", fontSize: "0.875rem" }}>{log.employeeName}</td>
                  <td>
                    <span style={{
                      display: "inline-block",
                      padding: "3px 10px",
                      borderRadius: "100px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      background: actionBg(log.action),
                      color: actionColor(log.action),
                      whiteSpace: "nowrap",
                    }}>
                      {log.action.length > 40 ? log.action.slice(0, 40) + "…" : log.action}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{
                        width: 6, height: 6, borderRadius: "50%",
                        background: roleColor[log.actorRole] || "var(--slate)",
                        flexShrink: 0,
                      }} />
                      <div>
                        <div style={{ fontSize: "0.82rem", color: "var(--white)", fontWeight: 500 }}>{log.actorName}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--slate)", textTransform: "capitalize" }}>{log.actorRole}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: "var(--slate)", fontSize: "0.8rem", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {log.details || "—"}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--slate)" }}>
                    No audit events match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .page { padding: 32px; max-width: 1200px; margin: 0 auto; }
        .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }

        .audit-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 20px; }
        .audit-stat-card {
          background: var(--card-bg); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 16px 20px;
        }
        .asc-value { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .asc-label { font-size: 0.78rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; margin-top: 4px; }

        .audit-filters { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; flex-wrap: wrap; }
        .audit-filters .form-input, .audit-filters .form-select { background: var(--navy-700); }

        @media (max-width: 768px) {
          .audit-stats { grid-template-columns: 1fr 1fr; }
          .audit-filters { flex-direction: column; }
          .audit-filters > * { width: 100%; }
          .page { padding: 16px; }
        }
      `}</style>
    </div>
  );
}