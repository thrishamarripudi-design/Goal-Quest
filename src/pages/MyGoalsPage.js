// src/pages/MyGoalsPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, UOM_TYPES } from "../data/mockData";
import GoalFormModal from "../components/GoalFormModal";
import {
  Plus, Edit2, Trash2, Send, Lock, Info, AlertTriangle,
  ChevronDown, ChevronUp, Link2, Target,
} from "lucide-react";

function GoalCard({ goal, onEdit, onDelete, canEdit, computeProgress, activeQ }) {
  const [expanded, setExpanded] = useState(false);
  const uomLabel = UOM_TYPES.find((u) => u.value === goal.uom)?.label || goal.uom;
  const progress = computeProgress(goal, activeQ);
  const pct = progress !== null ? Math.min(progress, 100) : 0;
  const progressColor = pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--slate)";

  const statusBadgeClass = {
    [APPROVAL_STATUS.DRAFT]: "badge-draft",
    [APPROVAL_STATUS.SUBMITTED]: "badge-submitted",
    [APPROVAL_STATUS.APPROVED]: "badge-approved",
    [APPROVAL_STATUS.RETURNED]: "badge-returned",
  }[goal.status] || "badge-draft";

  return (
    <div className={`goal-card ${goal.isShared ? "goal-card-shared" : ""}`}>
      <div className="gc-header">
        <div className="gc-header-left">
          <div className="gc-thrust">{goal.thrustArea}</div>
          <div className="gc-title">{goal.title}</div>
          {goal.isShared && (
            <div className="gc-shared-badge">
              <Link2 size={11} /> Shared Goal (Read-only)
            </div>
          )}
        </div>
        <div className="gc-header-right">
          <div className="gc-weight">{goal.weightage}%</div>
          <span className={`badge ${statusBadgeClass}`}>{goal.status}</span>
          {canEdit && !goal.isShared && (
            <div className="gc-actions">
              <button className="icon-btn" onClick={() => onEdit(goal)} title="Edit">
                <Edit2 size={14} />
              </button>
              {goal.status === APPROVAL_STATUS.DRAFT && (
                <button className="icon-btn icon-btn-danger" onClick={() => onDelete(goal.id)} title="Delete">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          )}
          {goal.status === APPROVAL_STATUS.APPROVED && (
            <Lock size={14} style={{ color: "var(--slate)" }} title="Locked after approval" />
          )}
          <button
            className="icon-btn"
            onClick={() => setExpanded((x) => !x)}
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      <div className="gc-meta">
        <span className="gc-meta-item">{uomLabel}</span>
        <span className="gc-sep">·</span>
        <span className="gc-meta-item">
          Target:{" "}
          <strong style={{ color: "var(--white)" }}>
            {goal.uom === "timeline"
              ? goal.target
              : goal.uom === "zero"
              ? "0 incidents"
              : goal.uom?.includes("percent") || goal.uom?.includes("pct")
              ? `${goal.target}%`
              : goal.target?.toLocaleString()}
          </strong>
        </span>
        {progress !== null && (
          <>
            <span className="gc-sep">·</span>
            <span style={{ color: progressColor, fontWeight: 600 }}>
              {progress}% achieved
            </span>
          </>
        )}
      </div>

      <div className="gc-progress-bar">
        <div className="progress-bar-wrapper">
          <div
            className={`progress-bar-fill ${pct >= 80 ? "green" : pct >= 50 ? "amber" : "red"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {expanded && (
        <div className="gc-expanded">
          {goal.description && (
            <div className="gc-desc">{goal.description}</div>
          )}
          <div className="gc-quarters">
            {["q1", "q2", "q3", "q4"].map((q) => {
              const ach = goal.achievements?.[q];
              const checkin = goal.checkins?.[q];
              const qProgress = computeProgress(goal, q);
              return (
                <div key={q} className="gc-quarter">
                  <div className="gc-q-header">
                    <div className="gc-q-label">{q.toUpperCase()}</div>
                    {ach?.status && (
                      <span
                        className={`badge badge-${(ach.status || "not-started").toLowerCase().replace(/ /g, "-")}`}
                        style={{ fontSize: "0.7rem", padding: "2px 8px" }}
                      >
                        {ach.status}
                      </span>
                    )}
                  </div>
                  <div className="gc-q-data">
                    <div className="gc-q-row">
                      <span>Actual:</span>
                      <strong style={{ color: "var(--white)" }}>
                        {ach?.actual !== null && ach?.actual !== undefined ? String(ach.actual) : "—"}
                      </strong>
                    </div>
                    {qProgress !== null && (
                      <div className="gc-q-row">
                        <span>Score:</span>
                        <strong style={{ color: qProgress >= 80 ? "var(--green)" : qProgress >= 50 ? "var(--amber)" : "var(--red)" }}>
                          {qProgress}%
                        </strong>
                      </div>
                    )}
                    {checkin && (
                      <div className="gc-q-checkin">
                        <div className="gc-q-checkin-label">Manager Comment:</div>
                        <div className="gc-q-checkin-text">"{checkin.comment}"</div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {goal.auditLog?.length > 0 && (
            <div className="gc-audit">
              <div className="gc-audit-title">Activity Log</div>
              {goal.auditLog.slice(-3).map((log, i) => (
                <div key={i} className="gc-audit-item">
                  <span className="gc-audit-dot" />
                  <span>{log.action}</span>
                  <span className="gc-audit-time">{new Date(log.at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MyGoalsPage() {
  const { state, dispatch, getEmployeeGoals, computeProgress } = useApp();
  const { currentUser, activeQuarter } = state;
  const [showModal, setShowModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [submitConfirm, setSubmitConfirm] = useState(false);

  const goals = getEmployeeGoals(currentUser.id);
  const draftGoals = goals.filter((g) => g.status === APPROVAL_STATUS.DRAFT);
  const submittedGoals = goals.filter((g) => g.status === APPROVAL_STATUS.SUBMITTED);
  const approvedGoals = goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED);
  const returnedGoals = goals.filter((g) => g.status === APPROVAL_STATUS.RETURNED);

  const totalWeight = goals
    .filter((g) => [APPROVAL_STATUS.DRAFT, APPROVAL_STATUS.SUBMITTED].includes(g.status))
    .reduce((s, g) => s + g.weightage, 0);

  const approvedWeight = approvedGoals.reduce((s, g) => s + g.weightage, 0);

  const canSubmit =
    draftGoals.length > 0 &&
    totalWeight === 100 &&
    goals.filter((g) => [APPROVAL_STATUS.DRAFT, APPROVAL_STATUS.SUBMITTED].includes(g.status)).length >= 1;

  const handleSave = (formData, asDraft) => {
    if (editGoal) {
      dispatch({
        type: "UPDATE_GOAL",
        payload: {
          id: editGoal.id,
          updates: {
            ...formData,
            status: asDraft ? APPROVAL_STATUS.DRAFT : editGoal.status,
          },
          auditAction: "Goal Updated",
          by: currentUser.id,
        },
      });
    } else {
      const newGoal = {
        id: `goal_${Date.now()}`,
        employeeId: currentUser.id,
        cycleYear: state.cycleYear,
        ...formData,
        status: asDraft ? APPROVAL_STATUS.DRAFT : APPROVAL_STATUS.DRAFT,
        isShared: false,
        sharedFromId: null,
        achievements: {
          q1: { actual: null, status: "Not Started", updatedAt: null },
          q2: { actual: null, status: "Not Started", updatedAt: null },
          q3: { actual: null, status: "Not Started", updatedAt: null },
          q4: { actual: null, status: "Not Started", updatedAt: null },
        },
        checkins: {},
        createdAt: new Date().toISOString().split("T")[0],
        approvedAt: null,
        auditLog: [
          { action: "Goal Created", by: currentUser.id, at: new Date().toISOString() },
        ],
      };
      dispatch({ type: "ADD_GOAL", payload: newGoal });
    }
    setShowModal(false);
    setEditGoal(null);
  };

  const handleDelete = (goalId) => {
    dispatch({ type: "DELETE_GOAL", payload: goalId });
  };

  const handleSubmitAll = () => {
    draftGoals.forEach((g) => {
      dispatch({
        type: "UPDATE_GOAL",
        payload: {
          id: g.id,
          updates: { status: APPROVAL_STATUS.SUBMITTED },
          auditAction: "Goal Submitted for Approval",
          by: currentUser.id,
        },
      });
    });
    setSubmitConfirm(false);
  };

  const openEdit = (goal) => {
    setEditGoal(goal);
    setShowModal(true);
  };

  const allEditableGoals = goals.filter((g) =>
    [APPROVAL_STATUS.DRAFT, APPROVAL_STATUS.RETURNED].includes(g.status)
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Goals</h1>
          <p className="page-subtitle">{state.cycleYear} Performance Cycle · {goals.length}/8 goals</p>
        </div>
        <div className="header-actions">
          {draftGoals.length > 0 && (
            <button
              className="btn btn-success"
              onClick={() => setSubmitConfirm(true)}
              disabled={!canSubmit}
              title={!canSubmit ? "All goals must total 100% weightage before submitting" : ""}
            >
              <Send size={16} />
              Submit for Approval
            </button>
          )}
          <button
            className="btn btn-primary"
            onClick={() => { setEditGoal(null); setShowModal(true); }}
            disabled={goals.length >= 8}
          >
            <Plus size={16} />
            Add Goal
          </button>
        </div>
      </div>

      {/* Weightage status */}
      {(draftGoals.length > 0 || submittedGoals.length > 0) && (
        <div className="card mb-4">
          <div className="weight-status-row">
            <div className="weight-status-info">
              <Target size={16} style={{ color: "var(--accent)" }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Pending Goal Sheet</div>
                <div style={{ color: "var(--slate)", fontSize: "0.8rem" }}>
                  {draftGoals.length} draft · {submittedGoals.length} submitted
                </div>
              </div>
            </div>
            <div className={`weightage-total ${totalWeight === 100 ? "valid" : "invalid"}`} style={{ flex: 1, maxWidth: 320 }}>
              <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                <div
                  className={`progress-bar-fill ${totalWeight === 100 ? "green" : totalWeight > 100 ? "red" : "amber"}`}
                  style={{ width: `${Math.min(totalWeight, 100)}%` }}
                />
              </div>
              <strong style={{ fontFamily: "var(--font-display)" }}>{totalWeight}% / 100%</strong>
              {totalWeight === 100
                ? <span style={{ color: "var(--green)", fontSize: "0.82rem" }}>✓ Ready</span>
                : <span style={{ color: "var(--red)", fontSize: "0.82rem" }}>
                    {totalWeight > 100 ? `Over by ${totalWeight - 100}%` : `${100 - totalWeight}% remaining`}
                  </span>
              }
            </div>
          </div>
        </div>
      )}

      {/* Validation notice */}
      {draftGoals.length > 0 && totalWeight !== 100 && (
        <div className="info-banner mb-4">
          <AlertTriangle size={16} />
          Goals cannot be submitted until total weightage equals exactly 100%. Currently at {totalWeight}%.
        </div>
      )}

      {/* Returned for rework */}
      {returnedGoals.length > 0 && (
        <div className="goal-group">
          <div className="goal-group-label" style={{ color: "var(--red)" }}>
            <AlertTriangle size={14} /> Returned for Rework ({returnedGoals.length})
          </div>
          {returnedGoals.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={openEdit} onDelete={handleDelete} canEdit={true} computeProgress={computeProgress} activeQ={activeQuarter} />
          ))}
        </div>
      )}

      {/* Draft goals */}
      {draftGoals.length > 0 && (
        <div className="goal-group">
          <div className="goal-group-label">Draft Goals ({draftGoals.length})</div>
          {draftGoals.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={openEdit} onDelete={handleDelete} canEdit={true} computeProgress={computeProgress} activeQ={activeQuarter} />
          ))}
        </div>
      )}

      {/* Submitted goals */}
      {submittedGoals.length > 0 && (
        <div className="goal-group">
          <div className="goal-group-label" style={{ color: "var(--amber)" }}>
            Submitted — Awaiting Approval ({submittedGoals.length})
          </div>
          {submittedGoals.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={openEdit} onDelete={handleDelete} canEdit={false} computeProgress={computeProgress} activeQ={activeQuarter} />
          ))}
        </div>
      )}

      {/* Approved goals */}
      {approvedGoals.length > 0 && (
        <div className="goal-group">
          <div className="goal-group-label" style={{ color: "var(--green)" }}>
            Approved & Locked ({approvedGoals.length}) · {approvedWeight}% weightage
          </div>
          {approvedGoals.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={openEdit} onDelete={handleDelete} canEdit={false} computeProgress={computeProgress} activeQ={activeQuarter} />
          ))}
        </div>
      )}

      {goals.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon"><Target size={36} /></div>
          <div className="empty-title">No Goals Yet</div>
          <div className="empty-sub">
            Start by adding your goals for the {state.cycleYear} performance cycle.
            You can add up to 8 goals with a total weightage of 100%.
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} />
            Add Your First Goal
          </button>
        </div>
      )}

      {/* Submit confirmation */}
      {submitConfirm && (
        <div className="modal-overlay" onClick={() => setSubmitConfirm(false)}>
          <div className="modal-content" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>Submit Goals for Approval?</h2>
            </div>
            <div className="modal-body">
              <p style={{ color: "var(--slate-light)", fontSize: "0.9rem", lineHeight: 1.6 }}>
                You are about to submit <strong style={{ color: "var(--white)" }}>{draftGoals.length} goal(s)</strong> to
                your manager for review. Once submitted, you will not be able to edit them
                unless they are returned for rework.
              </p>
              <div style={{ marginTop: 16, padding: "12px 16px", background: "var(--card-bg)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: "0.82rem", color: "var(--slate)", marginBottom: 4 }}>Total Weightage</div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: 700, color: "var(--green)" }}>{totalWeight}%</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSubmitConfirm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitAll}>
                <Send size={15} /> Confirm Submission
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <GoalFormModal
          goal={editGoal}
          existingGoals={goals}
          onClose={() => { setShowModal(false); setEditGoal(null); }}
          onSave={handleSave}
        />
      )}

      <style>{`
        .page { padding: 32px; max-width: 1000px; margin: 0 auto; }
        .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }
        .header-actions { display: flex; gap: 10px; flex-shrink: 0; }
        .mb-4 { margin-bottom: 16px; }

        .weight-status-row { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
        .weight-status-info { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }

        .info-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          background: var(--amber-dim);
          border: 1px solid rgba(245,166,35,0.25);
          border-radius: var(--radius-sm);
          font-size: 0.875rem;
          color: var(--amber);
        }

        .goal-group { margin-bottom: 32px; }
        .goal-group-label {
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--slate);
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .goal-card {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 20px;
          margin-bottom: 12px;
          transition: all var(--transition);
        }
        .goal-card:hover { border-color: var(--border-light); }
        .goal-card-shared { border-left: 3px solid var(--purple); }

        .gc-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
        .gc-header-left { flex: 1; min-width: 0; }
        .gc-thrust { font-size: 0.72rem; font-weight: 600; color: var(--accent); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
        .gc-title { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }
        .gc-shared-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.7rem;
          color: var(--purple);
          margin-top: 4px;
          padding: 2px 8px;
          background: var(--purple-dim);
          border-radius: 100px;
        }
        .gc-header-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
        .gc-weight { font-family: var(--font-display); font-size: 1.1rem; font-weight: 800; color: var(--accent); }
        .gc-actions { display: flex; gap: 4px; }

        .icon-btn {
          width: 30px;
          height: 30px;
          border-radius: 6px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--slate);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all var(--transition);
        }
        .icon-btn:hover { border-color: var(--border-light); color: var(--white); background: var(--card-bg); }
        .icon-btn-danger:hover { border-color: var(--red); color: var(--red); background: var(--red-dim); }

        .gc-meta { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--slate); margin-bottom: 10px; flex-wrap: wrap; }
        .gc-sep { color: var(--border-light); }
        .gc-meta-item {}

        .gc-progress-bar { }

        .gc-expanded { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border); }
        .gc-desc { font-size: 0.875rem; color: var(--slate-light); margin-bottom: 16px; line-height: 1.6; }

        .gc-quarters { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .gc-quarter {
          background: var(--navy-800);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 12px;
        }
        .gc-q-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
        .gc-q-label { font-family: var(--font-display); font-size: 0.8rem; font-weight: 700; color: var(--white); }
        .gc-q-data { display: flex; flex-direction: column; gap: 4px; }
        .gc-q-row { display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--slate); }
        .gc-q-checkin { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border); }
        .gc-q-checkin-label { font-size: 0.7rem; color: var(--slate); margin-bottom: 3px; }
        .gc-q-checkin-text { font-size: 0.78rem; color: var(--slate-light); font-style: italic; }

        .gc-audit { background: var(--navy-800); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px; }
        .gc-audit-title { font-size: 0.72rem; font-weight: 600; color: var(--slate); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
        .gc-audit-item { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--slate-light); padding: 3px 0; }
        .gc-audit-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--border-light); flex-shrink: 0; }
        .gc-audit-time { margin-left: auto; color: var(--slate); font-size: 0.72rem; }

        .empty-state {
          text-align: center;
          padding: 64px 32px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }
        .empty-icon { color: var(--slate); opacity: 0.5; margin-bottom: 8px; }
        .empty-title { font-family: var(--font-display); font-size: 1.25rem; font-weight: 700; color: var(--white); }
        .empty-sub { font-size: 0.9rem; color: var(--slate); max-width: 400px; line-height: 1.6; }

        @media (max-width: 600px) {
          .gc-quarters { grid-template-columns: 1fr 1fr; }
          .page { padding: 16px; }
        }
      `}</style>
    </div>
  );
}