// src/pages/TeamGoalsPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, UOM_TYPES } from "../data/mockData";
import { CheckCircle, XCircle, Edit2, ChevronDown, ChevronUp, Users, AlertCircle } from "lucide-react";

function InlineEditModal({ goal, onClose, onSave }) {
  const [target, setTarget] = useState(goal.target);
  const [weightage, setWeightage] = useState(goal.weightage);
  const [note, setNote] = useState("");

  const handleSave = () => {
    onSave({ target: goal.uom === "timeline" ? target : Number(target), weightage: Number(weightage), note });
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>Edit Before Approval</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--slate)", marginTop: 4 }}>{goal.title}</p>
          </div>
        </div>
        <div className="modal-body">
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Target</label>
              {goal.uom === "timeline" ? (
                <input type="date" className="form-input" value={target} onChange={(e) => setTarget(e.target.value)} />
              ) : goal.uom === "zero" ? (
                <input className="form-input" value="0 (Zero-based)" disabled />
              ) : (
                <input type="number" className="form-input" value={target} onChange={(e) => setTarget(e.target.value)} />
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Weightage (%)</label>
              <input type="number" className="form-input" value={weightage} onChange={(e) => setWeightage(e.target.value)} min={10} max={100} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Note to Employee (optional)</label>
            <textarea className="form-textarea" placeholder="Explain any adjustments..." value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save & Continue</button>
        </div>
      </div>
    </div>
  );
}

function EmployeeGoalSheet({ employee, goals, onApprove, onReturn, onEdit }) {
  const [expanded, setExpanded] = useState(true);
  const [returnNote, setReturnNote] = useState("");
  const [showReturnInput, setShowReturnInput] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

  const submitted = goals.filter((g) => g.status === APPROVAL_STATUS.SUBMITTED);
  const approved = goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED);
  const totalWeight = submitted.reduce((s, g) => s + g.weightage, 0);
  const weightValid = totalWeight === 100;

  if (submitted.length === 0 && approved.length === 0) return null;

  const handleApproveAll = () => {
    submitted.forEach((g) => onApprove(g.id));
  };

  const handleReturn = () => {
    if (!returnNote.trim()) return;
    submitted.forEach((g) => onReturn(g.id, returnNote));
    setShowReturnInput(false);
    setReturnNote("");
  };

  return (
    <div className="employee-sheet">
      <div className="es-header" onClick={() => setExpanded((x) => !x)}>
        <div className="flex items-center gap-3">
          <div className="avatar avatar-lg">{employee.avatar}</div>
          <div>
            <div className="es-name">{employee.name}</div>
            <div className="es-dept">{employee.department} · {goals.length} goal(s)</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {submitted.length > 0 && (
            <span className="badge badge-submitted">{submitted.length} Pending Review</span>
          )}
          {approved.length > 0 && (
            <span className="badge badge-approved">{approved.length} Approved</span>
          )}
          {!weightValid && submitted.length > 0 && (
            <span className="badge badge-returned">
              <AlertCircle size={11} /> Weight: {totalWeight}%
            </span>
          )}
          {expanded ? <ChevronUp size={18} style={{ color: "var(--slate)" }} /> : <ChevronDown size={18} style={{ color: "var(--slate)" }} />}
        </div>
      </div>

      {expanded && (
        <div className="es-body">
          {/* Submitted goals */}
          {submitted.length > 0 && (
            <div className="es-section">
              <div className="es-section-label">Submitted for Approval</div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Goal</th>
                      <th>Thrust Area</th>
                      <th>UoM</th>
                      <th>Target</th>
                      <th>Weight</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submitted.map((goal) => (
                      <tr key={goal.id}>
                        <td>
                          <div style={{ color: "var(--white)", fontWeight: 600, fontSize: "0.9rem" }}>{goal.title}</div>
                          {goal.description && <div style={{ fontSize: "0.78rem", color: "var(--slate)", marginTop: 2, maxWidth: 280 }}>{goal.description}</div>}
                        </td>
                        <td><span className="badge badge-draft" style={{ fontSize: "0.7rem" }}>{goal.thrustArea}</span></td>
                        <td style={{ fontSize: "0.8rem" }}>{UOM_TYPES.find((u) => u.value === goal.uom)?.label?.split("–")[0] || goal.uom}</td>
                        <td style={{ color: "var(--white)", fontWeight: 600 }}>
                          {goal.uom === "zero" ? "0" : goal.uom === "timeline" ? goal.target : goal.target?.toLocaleString()}
                        </td>
                        <td>
                          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--accent)" }}>{goal.weightage}%</span>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={(e) => { e.stopPropagation(); setEditingGoal(goal); }}
                              title="Edit before approving"
                            >
                              <Edit2 size={13} /> Edit
                            </button>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={(e) => { e.stopPropagation(); onApprove(goal.id); }}
                            >
                              <CheckCircle size={13} /> Approve
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="es-bulk-actions">
                <div className={`weightage-total ${weightValid ? "valid" : "invalid"}`} style={{ flex: 1, maxWidth: 300 }}>
                  <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                    <div
                      className={`progress-bar-fill ${weightValid ? "green" : "red"}`}
                      style={{ width: `${Math.min(totalWeight, 100)}%` }}
                    />
                  </div>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>{totalWeight}% / 100%</span>
                  {weightValid
                    ? <span style={{ color: "var(--green)", fontSize: "0.82rem" }}>✓</span>
                    : <span style={{ color: "var(--red)", fontSize: "0.82rem" }}>Invalid</span>
                  }
                </div>
                <div className="flex gap-2">
                  {!showReturnInput && (
                    <button className="btn btn-ghost btn-sm" onClick={() => setShowReturnInput(true)}>
                      <XCircle size={14} /> Return for Rework
                    </button>
                  )}
                  <button
                    className="btn btn-success btn-sm"
                    onClick={handleApproveAll}
                    disabled={!weightValid}
                    title={!weightValid ? "Cannot approve — total weightage must be 100%" : ""}
                  >
                    <CheckCircle size={14} /> Approve All ({submitted.length})
                  </button>
                </div>
              </div>

              {showReturnInput && (
                <div className="return-input-row">
                  <input
                    className="form-input"
                    placeholder="Reason for returning goals..."
                    value={returnNote}
                    onChange={(e) => setReturnNote(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-danger btn-sm" onClick={handleReturn}>
                    <XCircle size={14} /> Return
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setShowReturnInput(false)}>Cancel</button>
                </div>
              )}
            </div>
          )}

          {/* Approved goals summary */}
          {approved.length > 0 && (
            <div className="es-section">
              <div className="es-section-label" style={{ color: "var(--green)" }}>
                Approved Goals ({approved.length})
              </div>
              <div className="approved-goals-list">
                {approved.map((goal) => (
                  <div key={goal.id} className="approved-goal-item">
                    <div className="agi-info">
                      <div className="agi-title">{goal.title}</div>
                      <div className="agi-thrust">{goal.thrustArea}</div>
                    </div>
                    <div className="agi-right">
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--accent)", fontSize: "0.9rem" }}>
                        {goal.weightage}%
                      </span>
                      <span className="badge badge-approved">Approved</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {editingGoal && (
        <InlineEditModal
          goal={editingGoal}
          onClose={() => setEditingGoal(null)}
          onSave={(updates) => {
            onEdit(editingGoal.id, updates);
            setEditingGoal(null);
          }}
        />
      )}

      <style>{`
        .employee-sheet {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          margin-bottom: 16px;
          overflow: hidden;
        }
        .es-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 22px;
          cursor: pointer;
          transition: background var(--transition);
        }
        .es-header:hover { background: var(--card-hover); }
        .es-name { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }
        .es-dept { font-size: 0.8rem; color: var(--slate); margin-top: 2px; }
        .es-body { border-top: 1px solid var(--border); padding: 20px 22px; }
        .es-section { margin-bottom: 24px; }
        .es-section:last-child { margin-bottom: 0; }
        .es-section-label {
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--slate);
          margin-bottom: 12px;
        }
        .es-bulk-actions { display: flex; align-items: center; gap: 12px; margin-top: 14px; flex-wrap: wrap; }
        .return-input-row { display: flex; gap: 10px; margin-top: 12px; align-items: center; }

        .approved-goals-list { display: flex; flex-direction: column; gap: 8px; }
        .approved-goal-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          background: var(--navy-800);
          border-radius: var(--radius-sm);
          border: 1px solid var(--border);
        }
        .agi-info { flex: 1; }
        .agi-title { font-weight: 600; font-size: 0.875rem; color: var(--white); }
        .agi-thrust { font-size: 0.75rem; color: var(--slate); }
        .agi-right { display: flex; align-items: center; gap: 10px; }
      `}</style>
    </div>
  );
}

export default function TeamGoalsPage() {
  const { state, dispatch, getTeamGoals } = useApp();
  const { currentUser } = state;

  const teamData = getTeamGoals(currentUser.id);
  const pendingCount = teamData.reduce(
    (sum, { goals }) => sum + goals.filter((g) => g.status === APPROVAL_STATUS.SUBMITTED).length,
    0
  );

  const handleApprove = (goalId) => {
    dispatch({
      type: "UPDATE_GOAL",
      payload: {
        id: goalId,
        updates: { status: APPROVAL_STATUS.APPROVED, approvedAt: new Date().toISOString().split("T")[0] },
        auditAction: "Goal Approved by Manager",
        by: currentUser.id,
      },
    });
  };

  const handleReturn = (goalId, note) => {
    dispatch({
      type: "UPDATE_GOAL",
      payload: {
        id: goalId,
        updates: { status: APPROVAL_STATUS.RETURNED },
        auditAction: `Goal Returned for Rework: ${note}`,
        by: currentUser.id,
        details: note,
      },
    });
  };

  const handleEdit = (goalId, updates) => {
    dispatch({
      type: "UPDATE_GOAL",
      payload: {
        id: goalId,
        updates: { target: updates.target, weightage: updates.weightage },
        auditAction: `Target/Weightage edited by Manager${updates.note ? ": " + updates.note : ""}`,
        by: currentUser.id,
        details: updates.note,
      },
    });
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Goals</h1>
          <p className="page-subtitle">Review, edit, and approve your team's goal sheets</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2" style={{ color: "var(--slate-light)", fontSize: "0.875rem" }}>
            <Users size={16} />
            {teamData.length} direct reports
          </div>
          {pendingCount > 0 && (
            <span className="badge badge-submitted">
              <AlertCircle size={11} /> {pendingCount} Pending
            </span>
          )}
        </div>
      </div>

      {teamData.length === 0 && (
        <div style={{ textAlign: "center", padding: "64px", color: "var(--slate)" }}>
          <Users size={36} style={{ opacity: 0.4, marginBottom: 16 }} />
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem", color: "var(--white)", marginBottom: 8 }}>No Direct Reports</div>
          <div style={{ fontSize: "0.875rem" }}>You have no team members assigned under you.</div>
        </div>
      )}

      {teamData.map(({ employee, goals }) => (
        <EmployeeGoalSheet
          key={employee.id}
          employee={employee}
          goals={goals}
          onApprove={handleApprove}
          onReturn={handleReturn}
          onEdit={handleEdit}
        />
      ))}

      <style>{`
        .page { padding: 32px; max-width: 1100px; margin: 0 auto; }
        .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; gap: 16px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }
      `}</style>
    </div>
  );
}