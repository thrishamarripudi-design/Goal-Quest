// src/pages/TeamCheckInsPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, GOAL_STATUS, QUARTERS, UOM_TYPES } from "../data/mockData";
import { MessageSquare, CheckCircle, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, Send } from "lucide-react";

function CheckInCommentForm({ goalId, quarter, existingComment, onSave }) {
  const [comment, setComment] = useState(existingComment?.comment || "");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!comment.trim()) return;
    onSave(goalId, quarter, comment);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="checkin-comment-form">
      <div className="ccf-header">
        <MessageSquare size={14} style={{ color: "var(--accent)" }} />
        <span>Manager Check-in Comment</span>
        {existingComment && (
          <span style={{ color: "var(--slate)", fontSize: "0.75rem" }}>
            Last updated: {existingComment.date}
          </span>
        )}
      </div>
      {existingComment && (
        <div className="ccf-existing">"{existingComment.comment}"</div>
      )}
      <div className="ccf-input-row">
        <textarea
          className="form-textarea"
          placeholder="Add a structured check-in comment to document the discussion..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          style={{ flex: 1 }}
        />
        <button
          className={`btn ${saved ? "btn-success" : "btn-primary"} btn-sm`}
          onClick={handleSave}
          disabled={!comment.trim()}
        >
          {saved ? <><CheckCircle size={14} /> Saved</> : <><Send size={14} /> Submit</>}
        </button>
      </div>
    </div>
  );
}

function ScoreIndicator({ score }) {
  if (score === null) return <span style={{ color: "var(--slate)" }}>—</span>;
  const color = score >= 80 ? "var(--green)" : score >= 50 ? "var(--amber)" : "var(--red)";
  const Icon = score >= 80 ? TrendingUp : score >= 50 ? Minus : TrendingDown;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, color, fontWeight: 700, fontFamily: "var(--font-display)" }}>
      <Icon size={14} />
      {score}%
    </div>
  );
}

function EmployeeCheckinPanel({ employee, goals, selectedQ, onAddCheckin, computeProgress }) {
  const [expanded, setExpanded] = useState(true);
  const approvedGoals = goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED);

  const completedCheckins = approvedGoals.filter((g) => g.checkins?.[selectedQ]).length;
  const totalGoals = approvedGoals.length;

  if (approvedGoals.length === 0) return null;

  return (
    <div className="emp-checkin-panel">
      <div className="ecp-header" onClick={() => setExpanded((x) => !x)}>
        <div className="flex items-center gap-3">
          <div className="avatar avatar-lg">{employee.avatar}</div>
          <div>
            <div className="ecp-name">{employee.name}</div>
            <div className="ecp-dept">{employee.department}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="ecp-progress-chip">
            <div className="progress-bar-wrapper" style={{ width: 80 }}>
              <div
                className="progress-bar-fill green"
                style={{ width: `${totalGoals > 0 ? (completedCheckins / totalGoals) * 100 : 0}%` }}
              />
            </div>
            <span style={{ fontSize: "0.8rem", color: "var(--slate-light)" }}>
              {completedCheckins}/{totalGoals} checked
            </span>
          </div>
          {expanded ? <ChevronUp size={18} style={{ color: "var(--slate)" }} /> : <ChevronDown size={18} style={{ color: "var(--slate)" }} />}
        </div>
      </div>

      {expanded && (
        <div className="ecp-body">
          {approvedGoals.map((goal) => {
            const ach = goal.achievements?.[selectedQ];
            const hasAchievement = ach?.actual !== null && ach?.actual !== undefined;
            const score = computeProgress(goal, selectedQ);
            const checkin = goal.checkins?.[selectedQ];
            const uomLabel = UOM_TYPES.find((u) => u.value === goal.uom)?.label?.split("–")[0] || "";

            return (
              <div key={goal.id} className="goal-checkin-row">
                <div className="gcr-top">
                  <div className="gcr-info">
                    <div className="gcr-thrust">{goal.thrustArea}</div>
                    <div className="gcr-title">{goal.title}</div>
                  </div>
                  <div className="gcr-stats">
                    <div className="gcr-stat-item">
                      <div className="gcr-stat-label">Target</div>
                      <div className="gcr-stat-val" style={{ color: "var(--white)" }}>
                        {goal.uom === "zero" ? "0" : goal.uom === "timeline" ? goal.target : goal.target?.toLocaleString()}
                      </div>
                    </div>
                    <div className="gcr-arrow">→</div>
                    <div className="gcr-stat-item">
                      <div className="gcr-stat-label">Actual ({selectedQ.toUpperCase()})</div>
                      <div className="gcr-stat-val" style={{ color: hasAchievement ? "var(--green)" : "var(--slate)" }}>
                        {hasAchievement ? String(ach.actual) : "Not submitted"}
                      </div>
                    </div>
                    <div className="gcr-stat-item">
                      <div className="gcr-stat-label">Score</div>
                      <ScoreIndicator score={score} />
                    </div>
                    <div className="gcr-stat-item">
                      <div className="gcr-stat-label">Status</div>
                      <span className={`badge badge-${(ach?.status || "not-started").toLowerCase().replace(/ /g, "-")}`} style={{ fontSize: "0.7rem" }}>
                        {ach?.status || "Not Started"}
                      </span>
                    </div>
                    <div className="gcr-stat-item">
                      <div className="gcr-stat-label">Weight</div>
                      <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--accent)", fontSize: "0.9rem" }}>
                        {goal.weightage}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                {score !== null && (
                  <div style={{ margin: "10px 0" }}>
                    <div className="progress-bar-wrapper">
                      <div
                        className={`progress-bar-fill ${score >= 80 ? "green" : score >= 50 ? "amber" : "red"}`}
                        style={{ width: `${Math.min(score, 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Check-in comment form */}
                <CheckInCommentForm
                  goalId={goal.id}
                  quarter={selectedQ}
                  existingComment={checkin}
                  onSave={onAddCheckin}
                />
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        .emp-checkin-panel {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          margin-bottom: 16px;
          overflow: hidden;
        }
        .ecp-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 18px 22px; cursor: pointer; transition: background var(--transition);
        }
        .ecp-header:hover { background: var(--card-hover); }
        .ecp-name { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }
        .ecp-dept { font-size: 0.78rem; color: var(--slate); margin-top: 2px; }
        .ecp-progress-chip { display: flex; align-items: center; gap: 10px; }
        .ecp-body { border-top: 1px solid var(--border); padding: 0; }

        .goal-checkin-row {
          padding: 20px 22px;
          border-bottom: 1px solid var(--border);
        }
        .goal-checkin-row:last-child { border-bottom: none; }
        .gcr-top { display: flex; align-items: flex-start; gap: 20px; margin-bottom: 10px; flex-wrap: wrap; }
        .gcr-info { flex: 1; min-width: 200px; }
        .gcr-thrust { font-size: 0.7rem; font-weight: 600; color: var(--accent); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 3px; }
        .gcr-title { font-family: var(--font-display); font-weight: 700; font-size: 0.95rem; color: var(--white); }

        .gcr-stats { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; flex-shrink: 0; }
        .gcr-stat-item { text-align: center; }
        .gcr-stat-label { font-size: 0.68rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 600; margin-bottom: 3px; }
        .gcr-stat-val { font-size: 0.9rem; font-weight: 600; color: var(--slate-light); }
        .gcr-arrow { color: var(--slate); font-size: 1rem; }

        .checkin-comment-form {
          background: var(--navy-800);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 14px;
          margin-top: 12px;
        }
        .ccf-header {
          display: flex; align-items: center; gap: 8px;
          font-size: 0.78rem; font-weight: 600; color: var(--slate-light);
          margin-bottom: 8px;
          text-transform: uppercase; letter-spacing: 0.04em;
        }
        .ccf-existing {
          font-size: 0.875rem; color: var(--slate-light); font-style: italic;
          padding: 8px 12px;
          background: rgba(79,142,247,0.06);
          border: 1px solid rgba(79,142,247,0.12);
          border-radius: var(--radius-sm);
          margin-bottom: 8px;
          line-height: 1.5;
        }
        .ccf-input-row { display: flex; gap: 10px; align-items: flex-end; }
        .ccf-input-row .form-textarea { margin-bottom: 0; }
      `}</style>
    </div>
  );
}

export default function TeamCheckInsPage() {
  const { state, dispatch, getTeamGoals, computeProgress } = useApp();
  const { currentUser, activeQuarter } = state;
  const [selectedQ, setSelectedQ] = useState(activeQuarter);

  const teamData = getTeamGoals(currentUser.id);

  const handleAddCheckin = (goalId, quarter, comment) => {
    dispatch({
      type: "ADD_CHECKIN",
      payload: { goalId, quarter, comment, managerId: currentUser.id },
    });
  };

  const totalApprovedGoals = teamData.reduce(
    (s, { goals }) => s + goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED).length, 0
  );
  const totalCheckins = teamData.reduce(
    (s, { goals }) =>
      s + goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED && g.checkins?.[selectedQ]).length,
    0
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Check-ins</h1>
          <p className="page-subtitle">Review Planned vs Actual and add structured check-in comments</p>
        </div>
        <div className="checkin-completion-chip">
          <CheckCircle size={16} style={{ color: totalCheckins === totalApprovedGoals ? "var(--green)" : "var(--amber)" }} />
          <span>{totalCheckins}/{totalApprovedGoals} check-ins completed</span>
        </div>
      </div>

      {/* Quarter selector */}
      <div className="quarter-tabs">
        {QUARTERS.map((q) => (
          <button
            key={q.id}
            className={`quarter-tab ${selectedQ === q.id ? "quarter-tab-active" : ""}`}
            onClick={() => setSelectedQ(q.id)}
          >
            <div className="qt-label">{q.label}</div>
            <div className="qt-sub">{q.period}</div>
            {q.id === activeQuarter && <div className="qt-active-badge">Active</div>}
          </button>
        ))}
      </div>

      {teamData.map(({ employee, goals }) => (
        <EmployeeCheckinPanel
          key={employee.id}
          employee={employee}
          goals={goals}
          selectedQ={selectedQ}
          onAddCheckin={handleAddCheckin}
          computeProgress={computeProgress}
        />
      ))}

      {teamData.length === 0 && (
        <div style={{ textAlign: "center", padding: "64px", color: "var(--slate)" }}>
          <MessageSquare size={36} style={{ opacity: 0.4, marginBottom: 16 }} />
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem", color: "var(--white)", marginBottom: 8 }}>No Team Members</div>
          <div style={{ fontSize: "0.875rem" }}>No direct reports found for your account.</div>
        </div>
      )}

      <style>{`
        .page { padding: 32px; max-width: 1100px; margin: 0 auto; }
        .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; flex-wrap: wrap; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }
        .checkin-completion-chip {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 16px;
          background: var(--card-bg); border: 1px solid var(--border);
          border-radius: 100px; font-size: 0.875rem; color: var(--slate-light);
          flex-shrink: 0;
        }
        .quarter-tabs { display: flex; gap: 10px; margin-bottom: 20px; overflow-x: auto; padding-bottom: 4px; }
        .quarter-tab {
          flex: 1; min-width: 130px;
          background: var(--card-bg); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 14px 16px;
          cursor: pointer; text-align: left; transition: all var(--transition);
        }
        .quarter-tab:hover { border-color: var(--border-light); }
        .quarter-tab-active { border-color: var(--accent); background: rgba(79,142,247,0.08); }
        .qt-label { font-family: var(--font-display); font-size: 0.875rem; font-weight: 700; color: var(--white); }
        .qt-sub { font-size: 0.72rem; color: var(--slate); margin-top: 2px; }
        .qt-active-badge {
          display: inline-block; margin-top: 4px; padding: 1px 7px;
          background: rgba(79,142,247,0.15); border: 1px solid rgba(79,142,247,0.3);
          border-radius: 100px; font-size: 0.65rem; font-weight: 700;
          color: var(--accent); letter-spacing: 0.04em; text-transform: uppercase;
        }
      `}</style>
    </div>
  );
}