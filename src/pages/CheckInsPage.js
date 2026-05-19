// src/pages/CheckInsPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, GOAL_STATUS, QUARTERS, UOM_TYPES } from "../data/mockData";
import { Save, CheckCircle, Clock, AlertCircle, TrendingUp } from "lucide-react";

function AchievementForm({ goal, quarter, onSave }) {
  const ach = goal.achievements?.[quarter] || {};
  const [actual, setActual] = useState(ach.actual ?? "");
  const [status, setStatus] = useState(ach.status || GOAL_STATUS.NOT_STARTED);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const isTimeline = goal.uom === "timeline";
  const isZero = goal.uom === "zero";

  const handleSave = () => {
    if (!isZero) {
      if (isTimeline && !actual) { setError("Please select completion date"); return; }
      if (!isTimeline && (actual === "" || isNaN(Number(actual)))) { setError("Please enter valid numeric achievement"); return; }
    }
    setError("");
    const val = isZero ? 0 : isTimeline ? actual : Number(actual);
    onSave(goal.id, quarter, val, status);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const statusOptions = [GOAL_STATUS.NOT_STARTED, GOAL_STATUS.ON_TRACK, GOAL_STATUS.COMPLETED];

  return (
    <div className="achievement-form">
      <div className="af-row">
        {!isZero && (
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <label className="form-label">
              Actual Achievement
              {isTimeline ? " (Completion Date)" : ""}
            </label>
            {isTimeline ? (
              <input
                type="date"
                className="form-input"
                value={actual}
                onChange={(e) => setActual(e.target.value)}
              />
            ) : (
              <input
                type="number"
                className="form-input"
                placeholder={`Target: ${goal.target}`}
                value={actual}
                onChange={(e) => setActual(e.target.value)}
                min={0}
              />
            )}
          </div>
        )}
        {isZero && (
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <label className="form-label">Actual Incidents</label>
            <input
              type="number"
              className="form-input"
              placeholder="0"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              min={0}
            />
          </div>
        )}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{ minWidth: 150 }}
          >
            {statusOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div style={{ alignSelf: "flex-end" }}>
          <button className={`btn ${saved ? "btn-success" : "btn-primary"} btn-sm`} onClick={handleSave}>
            {saved ? <><CheckCircle size={14} /> Saved</> : <><Save size={14} /> Save</>}
          </button>
        </div>
      </div>
      {error && <div className="form-error" style={{ marginTop: 6 }}>{error}</div>}
    </div>
  );
}

export default function CheckInsPage() {
  const { state, dispatch, getEmployeeGoals, computeProgress } = useApp();
  const { currentUser, activeQuarter } = state;

  const [selectedQ, setSelectedQ] = useState(activeQuarter);

  const approvedGoals = getEmployeeGoals(currentUser.id).filter(
    (g) => g.status === APPROVAL_STATUS.APPROVED
  );

  const handleSave = (goalId, quarter, actual, status) => {
    dispatch({
      type: "UPDATE_ACHIEVEMENT",
      payload: { goalId, quarter, actual, status },
    });
  };

  const currentQuarterInfo = QUARTERS.find((q) => q.id === selectedQ);

  const completedInQ = approvedGoals.filter((g) => {
    const ach = g.achievements?.[selectedQ];
    return ach?.actual !== null && ach?.actual !== undefined;
  }).length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quarterly Check-ins</h1>
          <p className="page-subtitle">Log your actual achievements against planned targets</p>
        </div>
      </div>

      {/* Quarter selector */}
      <div className="quarter-tabs">
        {QUARTERS.map((q) => {
          const hasData = approvedGoals.some(
            (g) => g.achievements?.[q.id]?.actual !== null && g.achievements?.[q.id]?.actual !== undefined
          );
          return (
            <button
              key={q.id}
              className={`quarter-tab ${selectedQ === q.id ? "quarter-tab-active" : ""} ${q.id === activeQuarter ? "quarter-tab-current" : ""}`}
              onClick={() => setSelectedQ(q.id)}
            >
              <div className="qt-label">{q.label}</div>
              <div className="qt-sub">{q.period}</div>
              <div className="qt-month">{q.month}</div>
              {hasData && <div className="qt-dot" />}
              {q.id === activeQuarter && <div className="qt-active-badge">Active</div>}
            </button>
          );
        })}
      </div>

      {/* Quarter summary */}
      <div className="card checkin-summary">
        <div className="cs-left">
          <div className="cs-q">{currentQuarterInfo?.label}</div>
          <div className="cs-period">Period: {currentQuarterInfo?.period} · Check-in Window: {currentQuarterInfo?.month}</div>
        </div>
        <div className="cs-stats">
          <div className="cs-stat">
            <CheckCircle size={16} style={{ color: "var(--green)" }} />
            <span>{completedInQ}/{approvedGoals.length} Updated</span>
          </div>
          {completedInQ < approvedGoals.length && (
            <div className="cs-stat" style={{ color: "var(--amber)" }}>
              <Clock size={16} />
              <span>{approvedGoals.length - completedInQ} Pending</span>
            </div>
          )}
        </div>
      </div>

      {/* Goals */}
      {approvedGoals.length === 0 && (
        <div className="empty-state">
          <AlertCircle size={36} style={{ color: "var(--slate)", opacity: 0.5 }} />
          <div className="empty-title">No Approved Goals</div>
          <div className="empty-sub">Your goals need manager approval before you can log check-in achievements.</div>
        </div>
      )}

      {approvedGoals.map((goal) => {
        const ach = goal.achievements?.[selectedQ];
        const progress = computeProgress(goal, selectedQ);
        const pct = progress !== null ? Math.min(progress, 100) : 0;
        const hasAch = ach?.actual !== null && ach?.actual !== undefined;
        const checkin = goal.checkins?.[selectedQ];
        const uomLabel = UOM_TYPES.find((u) => u.value === goal.uom)?.label || goal.uom;

        return (
          <div key={goal.id} className="checkin-card">
            <div className="checkin-card-header">
              <div className="cc-info">
                <div className="cc-thrust">{goal.thrustArea}</div>
                <div className="cc-title">{goal.title}</div>
                <div className="cc-meta">
                  <span>{uomLabel}</span>
                  <span className="gc-sep">·</span>
                  <span>Target: <strong style={{ color: "var(--white)" }}>
                    {goal.uom === "zero" ? "0 incidents" : goal.uom === "timeline" ? goal.target : goal.target?.toLocaleString()}
                  </strong></span>
                  <span className="gc-sep">·</span>
                  <span>Weightage: <strong style={{ color: "var(--accent)" }}>{goal.weightage}%</strong></span>
                </div>
              </div>
              <div className="cc-right">
                {hasAch ? (
                  <span className="badge badge-on-track">Updated</span>
                ) : (
                  <span className="badge badge-not-started">Pending</span>
                )}
                {progress !== null && (
                  <div className="cc-score" style={{ color: pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--red)" }}>
                    <TrendingUp size={14} />
                    {progress}%
                  </div>
                )}
              </div>
            </div>

            {/* Planned vs Actual display */}
            <div className="cc-pvsa">
              <div className="pvsa-item">
                <div className="pvsa-label">Planned Target</div>
                <div className="pvsa-value pvsa-planned">
                  {goal.uom === "zero" ? "0" : goal.uom === "timeline" ? goal.target : goal.target?.toLocaleString()}
                </div>
              </div>
              <div className="pvsa-arrow">→</div>
              <div className="pvsa-item">
                <div className="pvsa-label">Actual Achievement</div>
                <div className="pvsa-value pvsa-actual">
                  {hasAch ? String(ach.actual) : "—"}
                </div>
              </div>
              {progress !== null && (
                <div className="pvsa-item">
                  <div className="pvsa-label">Score</div>
                  <div className="pvsa-value" style={{ color: pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--red)" }}>
                    {progress}%
                  </div>
                </div>
              )}
            </div>

            {/* Progress bar */}
            {hasAch && (
              <div style={{ marginBottom: 16 }}>
                <div className="progress-bar-wrapper">
                  <div
                    className={`progress-bar-fill ${pct >= 80 ? "green" : pct >= 50 ? "amber" : "red"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Update form */}
            <AchievementForm goal={goal} quarter={selectedQ} onSave={handleSave} />

            {/* Manager check-in comment */}
            {checkin && (
              <div className="cc-manager-comment">
                <div className="cc-mc-label">Manager Feedback</div>
                <div className="cc-mc-text">"{checkin.comment}"</div>
                <div className="cc-mc-meta">{checkin.date}</div>
              </div>
            )}
          </div>
        );
      })}

      <style>{`
        .page { padding: 32px; max-width: 900px; margin: 0 auto; }
        .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }

        .quarter-tabs { display: flex; gap: 10px; margin-bottom: 20px; overflow-x: auto; padding-bottom: 4px; }
        .quarter-tab {
          flex: 1;
          min-width: 130px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 14px 16px;
          cursor: pointer;
          text-align: left;
          transition: all var(--transition);
          position: relative;
        }
        .quarter-tab:hover { border-color: var(--border-light); }
        .quarter-tab-active { border-color: var(--accent); background: rgba(79,142,247,0.08); }
        .quarter-tab-current { }
        .qt-label { font-family: var(--font-display); font-size: 0.875rem; font-weight: 700; color: var(--white); }
        .qt-sub { font-size: 0.72rem; color: var(--slate); margin-top: 2px; }
        .qt-month { font-size: 0.72rem; color: var(--accent); margin-top: 2px; }
        .qt-dot {
          position: absolute;
          top: 10px;
          right: 10px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--green);
        }
        .qt-active-badge {
          display: inline-block;
          margin-top: 4px;
          padding: 1px 7px;
          background: rgba(79,142,247,0.15);
          border: 1px solid rgba(79,142,247,0.3);
          border-radius: 100px;
          font-size: 0.65rem;
          font-weight: 700;
          color: var(--accent);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .checkin-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          padding: 16px 20px;
        }
        .cs-q { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }
        .cs-period { font-size: 0.8rem; color: var(--slate); margin-top: 2px; }
        .cs-stats { display: flex; gap: 16px; }
        .cs-stat { display: flex; align-items: center; gap: 6px; font-size: 0.875rem; color: var(--slate-light); }

        .checkin-card {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 22px;
          margin-bottom: 16px;
          transition: all var(--transition);
        }
        .checkin-card:hover { border-color: var(--border-light); }
        .checkin-card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; gap: 16px; }
        .cc-info { flex: 1; }
        .cc-thrust { font-size: 0.72rem; font-weight: 600; color: var(--accent); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
        .cc-title { font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; color: var(--white); margin-bottom: 6px; }
        .cc-meta { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--slate); flex-wrap: wrap; }
        .gc-sep { color: var(--border-light); }
        .cc-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .cc-score { display: flex; align-items: center; gap: 5px; font-size: 0.9rem; font-weight: 700; font-family: var(--font-display); }

        .cc-pvsa { display: flex; align-items: center; gap: 20px; margin-bottom: 16px; padding: 14px 18px; background: var(--navy-800); border-radius: var(--radius-sm); border: 1px solid var(--border); }
        .pvsa-arrow { color: var(--slate); font-size: 1.25rem; }
        .pvsa-label { font-size: 0.72rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 600; margin-bottom: 4px; }
        .pvsa-value { font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; }
        .pvsa-planned { color: var(--slate-light); }
        .pvsa-actual { color: var(--green); }

        .achievement-form { background: var(--navy-800); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 16px; }
        .af-row { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
        .af-row .form-group { min-width: 160px; }

        .cc-manager-comment { margin-top: 14px; padding: 12px 16px; background: rgba(79,142,247,0.06); border: 1px solid rgba(79,142,247,0.15); border-radius: var(--radius-sm); }
        .cc-mc-label { font-size: 0.72rem; font-weight: 600; color: var(--accent); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
        .cc-mc-text { font-size: 0.875rem; color: var(--slate-light); font-style: italic; line-height: 1.5; }
        .cc-mc-meta { font-size: 0.72rem; color: var(--slate); margin-top: 4px; }

        .empty-state { text-align: center; padding: 64px 32px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .empty-title { font-family: var(--font-display); font-size: 1.25rem; font-weight: 700; color: var(--white); }
        .empty-sub { font-size: 0.875rem; color: var(--slate); max-width: 400px; line-height: 1.6; }
      `}</style>
    </div>
  );
}