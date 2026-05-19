// src/pages/AllGoalsPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, UOM_TYPES } from "../data/mockData";
import { Search, Filter, FileText, CheckCircle, XCircle, Clock } from "lucide-react";

export default function AllGoalsPage() {
  const { state, dispatch, computeProgress } = useApp();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDept, setFilterDept] = useState("all");
  const [filterEmp, setFilterEmp] = useState("all");

  const { goals, users, cycleYear, currentUser, activeQuarter } = state;

  const employees = users.filter((u) => u.role === "employee");
  const depts = [...new Set(employees.map((e) => e.department))];

  const filteredGoals = goals.filter((g) => {
    if (g.cycleYear !== cycleYear) return false;
    const emp = users.find((u) => u.id === g.employeeId);
    const matchSearch =
      !search ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      emp?.name.toLowerCase().includes(search.toLowerCase()) ||
      g.thrustArea.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || g.status === filterStatus;
    const matchDept = filterDept === "all" || emp?.department === filterDept;
    const matchEmp = filterEmp === "all" || g.employeeId === filterEmp;
    return matchSearch && matchStatus && matchDept && matchEmp;
  });

  const handleApprove = (goalId) => {
    dispatch({
      type: "UPDATE_GOAL",
      payload: {
        id: goalId,
        updates: { status: APPROVAL_STATUS.APPROVED, approvedAt: new Date().toISOString().split("T")[0] },
        auditAction: "Goal Approved by Admin",
        by: currentUser.id,
      },
    });
  };

  const handleReturn = (goalId) => {
    dispatch({
      type: "UPDATE_GOAL",
      payload: {
        id: goalId,
        updates: { status: APPROVAL_STATUS.RETURNED },
        auditAction: "Goal Returned by Admin",
        by: currentUser.id,
      },
    });
  };

  const statusCounts = {
    all: goals.filter((g) => g.cycleYear === cycleYear).length,
    [APPROVAL_STATUS.DRAFT]: goals.filter((g) => g.cycleYear === cycleYear && g.status === APPROVAL_STATUS.DRAFT).length,
    [APPROVAL_STATUS.SUBMITTED]: goals.filter((g) => g.cycleYear === cycleYear && g.status === APPROVAL_STATUS.SUBMITTED).length,
    [APPROVAL_STATUS.APPROVED]: goals.filter((g) => g.cycleYear === cycleYear && g.status === APPROVAL_STATUS.APPROVED).length,
    [APPROVAL_STATUS.RETURNED]: goals.filter((g) => g.cycleYear === cycleYear && g.status === APPROVAL_STATUS.RETURNED).length,
  };

  const statusBadge = {
    [APPROVAL_STATUS.DRAFT]: "badge-draft",
    [APPROVAL_STATUS.SUBMITTED]: "badge-submitted",
    [APPROVAL_STATUS.APPROVED]: "badge-approved",
    [APPROVAL_STATUS.RETURNED]: "badge-returned",
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">All Goals</h1>
          <p className="page-subtitle">{cycleYear} Cycle · {goals.filter((g) => g.cycleYear === cycleYear).length} total goals across all employees</p>
        </div>
      </div>

      {/* Quick filter pills */}
      <div className="status-pills">
        {[
          { key: "all", label: `All (${statusCounts.all})` },
          { key: APPROVAL_STATUS.SUBMITTED, label: `Pending (${statusCounts[APPROVAL_STATUS.SUBMITTED]})`, color: "var(--amber)" },
          { key: APPROVAL_STATUS.APPROVED, label: `Approved (${statusCounts[APPROVAL_STATUS.APPROVED]})`, color: "var(--green)" },
          { key: APPROVAL_STATUS.DRAFT, label: `Draft (${statusCounts[APPROVAL_STATUS.DRAFT]})` },
          { key: APPROVAL_STATUS.RETURNED, label: `Returned (${statusCounts[APPROVAL_STATUS.RETURNED]})`, color: "var(--red)" },
        ].map(({ key, label, color }) => (
          <button
            key={key}
            className={`status-pill ${filterStatus === key ? "status-pill-active" : ""}`}
            style={{ "--pill-color": color || "var(--slate-light)" }}
            onClick={() => setFilterStatus(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search and filters */}
      <div className="filter-row">
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--slate)" }} />
          <input
            className="form-input"
            placeholder="Search goals, employees, thrust areas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <select className="form-select" value={filterDept} onChange={(e) => setFilterDept(e.target.value)} style={{ minWidth: 150 }}>
          <option value="all">All Departments</option>
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select className="form-select" value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)} style={{ minWidth: 180 }}>
          <option value="all">All Employees</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <div style={{ color: "var(--slate)", fontSize: "0.82rem", flexShrink: 0 }}>
          {filteredGoals.length} result{filteredGoals.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Goals table */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Goal</th>
                <th>Thrust Area</th>
                <th>UoM</th>
                <th>Target</th>
                <th>Weight</th>
                <th>{activeQuarter.toUpperCase()} Progress</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredGoals.map((goal) => {
                const emp = users.find((u) => u.id === goal.employeeId);
                const progress = computeProgress(goal, activeQuarter);
                const pct = progress !== null ? Math.min(progress, 100) : 0;
                const uomShort = UOM_TYPES.find((u) => u.value === goal.uom)?.label?.split("–")[0]?.trim() || goal.uom;

                return (
                  <tr key={goal.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="avatar" style={{ width: 28, height: 28, fontSize: "0.62rem" }}>{emp?.avatar}</div>
                        <div>
                          <div style={{ color: "var(--white)", fontWeight: 600, fontSize: "0.875rem" }}>{emp?.name}</div>
                          <div style={{ fontSize: "0.72rem", color: "var(--slate)" }}>{emp?.department}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <div style={{ color: "var(--white)", fontWeight: 500, fontSize: "0.875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {goal.title}
                      </div>
                      {goal.isShared && (
                        <span style={{ fontSize: "0.68rem", color: "var(--purple)", background: "var(--purple-dim)", padding: "1px 6px", borderRadius: "100px" }}>
                          Shared
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-draft" style={{ fontSize: "0.68rem" }}>{goal.thrustArea}</span>
                    </td>
                    <td style={{ fontSize: "0.78rem", color: "var(--slate)", whiteSpace: "nowrap" }}>{uomShort}</td>
                    <td style={{ color: "var(--white)", fontWeight: 600, fontSize: "0.875rem" }}>
                      {goal.uom === "zero" ? "0" : goal.uom === "timeline" ? goal.target : goal.target?.toLocaleString()}
                    </td>
                    <td>
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--accent)", fontSize: "0.875rem" }}>
                        {goal.weightage}%
                      </span>
                    </td>
                    <td>
                      {progress !== null ? (
                        <div className="flex items-center gap-2" style={{ minWidth: 100 }}>
                          <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                            <div
                              className={`progress-bar-fill ${pct >= 80 ? "green" : pct >= 50 ? "amber" : "red"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span style={{ fontSize: "0.78rem", fontWeight: 600, color: pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--red)" }}>
                            {progress}%
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: "var(--slate)", fontSize: "0.78rem" }}>No data</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${statusBadge[goal.status] || "badge-draft"}`}>{goal.status}</span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        {goal.status === APPROVAL_STATUS.SUBMITTED && (
                          <>
                            <button className="btn btn-success btn-sm" style={{ padding: "5px 10px" }} onClick={() => handleApprove(goal.id)} title="Approve">
                              <CheckCircle size={13} />
                            </button>
                            <button className="btn btn-danger btn-sm" style={{ padding: "5px 10px" }} onClick={() => handleReturn(goal.id)} title="Return">
                              <XCircle size={13} />
                            </button>
                          </>
                        )}
                        {goal.status === APPROVAL_STATUS.APPROVED && (
                          <span style={{ color: "var(--slate)", fontSize: "0.78rem" }}>Locked</span>
                        )}
                        {goal.status === APPROVAL_STATUS.DRAFT && (
                          <span style={{ color: "var(--slate)", fontSize: "0.78rem" }}>Draft</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredGoals.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: "center", padding: "40px", color: "var(--slate)" }}>
                    <FileText size={28} style={{ opacity: 0.3, marginBottom: 10, display: "block", margin: "0 auto 10px" }} />
                    No goals match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .page { padding: 32px; max-width: 1300px; margin: 0 auto; }
        .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }

        .status-pills { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
        .status-pill {
          padding: 6px 14px; border-radius: 100px;
          border: 1px solid var(--border); background: transparent;
          color: var(--pill-color, var(--slate-light));
          font-size: 0.82rem; font-weight: 600; cursor: pointer;
          transition: all var(--transition); font-family: var(--font-body);
        }
        .status-pill:hover { border-color: var(--pill-color, var(--border-light)); background: var(--card-bg); }
        .status-pill-active {
          background: var(--card-bg);
          border-color: var(--pill-color, var(--accent));
          box-shadow: 0 0 0 1px var(--pill-color, var(--accent));
        }

        .filter-row { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; flex-wrap: wrap; }
        .filter-row .form-input, .filter-row .form-select { background: var(--navy-700); }
      `}</style>
    </div>
  );
}