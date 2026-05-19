// src/pages/DashboardPage.js
import React from "react";
import { useApp } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import {
  Target, CheckSquare, TrendingUp, Clock, ArrowRight,
  Users, AlertCircle, Star, Activity,
} from "lucide-react";
import { APPROVAL_STATUS, GOAL_STATUS, QUARTERS } from "../data/mockData";
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from "recharts";

function StatCard({ label, value, sub, color, icon: Icon, onClick }) {
  return (
    <div
      className="stat-card"
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default", "--card-color": color }}
    >
      <div className="stat-card-icon">
        <Icon size={20} style={{ color }} />
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
      {onClick && <div className="stat-arrow"><ArrowRight size={14} /></div>}
    </div>
  );
}

function QuarterBadge({ quarter, done }) {
  return (
    <div className={`quarter-pill ${done ? "quarter-done" : "quarter-pending"}`}>
      <span>{quarter.toUpperCase()}</span>
      {done ? "✓" : "·"}
    </div>
  );
}

export default function DashboardPage() {
  const { state, getEmployeeGoals, getTeamGoals, computeOverallProgress, computeProgress } = useApp();
  const { currentUser } = state;
  const navigate = useNavigate();

  const myGoals = getEmployeeGoals(currentUser.id);
  const approvedGoals = myGoals.filter((g) => g.status === APPROVAL_STATUS.APPROVED);
  const pendingGoals = myGoals.filter((g) =>
    [APPROVAL_STATUS.DRAFT, APPROVAL_STATUS.SUBMITTED].includes(g.status)
  );

  const overallProgress = computeOverallProgress(currentUser.id);

  // Quarter completion
  const quarters = ["q1", "q2", "q3", "q4"];
  const activeQ = state.activeQuarter;

  // Team stats for manager/admin
  const teamData = currentUser.role !== "employee" ? getTeamGoals(currentUser.id) : [];

  // Goals needing check-in today
  const goalsNeedingCheckin = approvedGoals.filter((g) => {
    const ach = g.achievements?.[activeQ];
    return !ach || ach.actual === null;
  });

  const progressColor =
    overallProgress >= 80 ? "var(--green)" :
    overallProgress >= 50 ? "var(--amber)" : "var(--red)";

  const chartData = [{ name: "Progress", value: overallProgress, fill: progressColor }];

  const statusCounts = {
    [GOAL_STATUS.COMPLETED]: approvedGoals.filter((g) =>
      g.achievements?.[activeQ]?.status === GOAL_STATUS.COMPLETED
    ).length,
    [GOAL_STATUS.ON_TRACK]: approvedGoals.filter((g) =>
      g.achievements?.[activeQ]?.status === GOAL_STATUS.ON_TRACK
    ).length,
    [GOAL_STATUS.NOT_STARTED]: approvedGoals.filter((g) =>
      !g.achievements?.[activeQ] || g.achievements?.[activeQ]?.status === GOAL_STATUS.NOT_STARTED
    ).length,
  };

  const allEmployees = state.users.filter((u) => u.role === "employee");
  const submissionRate = Math.round(
    (state.goals.filter((g) => g.status !== APPROVAL_STATUS.DRAFT).length /
      Math.max(state.goals.length, 1)) *
      100
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Welcome back, {currentUser.name.split(" ")[0]} 👋
          </h1>
          <p className="page-subtitle">
            {currentUser.department} · {state.cycleYear} Performance Cycle ·{" "}
            <span className="cycle-active">Active</span>
          </p>
        </div>
        <div className="header-actions">
          {currentUser.role === "employee" && myGoals.length === 0 && (
            <button className="btn btn-primary" onClick={() => navigate("/my-goals")}>
              <Target size={16} />
              Create First Goal
            </button>
          )}
          {currentUser.role === "employee" && goalsNeedingCheckin.length > 0 && (
            <button className="btn btn-secondary" onClick={() => navigate("/check-ins")}>
              <AlertCircle size={16} />
              {goalsNeedingCheckin.length} Update{goalsNeedingCheckin.length > 1 ? "s" : ""} Pending
            </button>
          )}
        </div>
      </div>

      {/* My Progress Summary */}
      <div className="dashboard-grid">
        {/* Progress ring */}
        <div className="card progress-ring-card">
          <div className="progress-ring-inner">
            <div style={{ width: 140, height: 140 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%"
                  cy="50%"
                  innerRadius="68%"
                  outerRadius="90%"
                  data={chartData}
                  startAngle={90}
                  endAngle={-270}
                >
                  <RadialBar dataKey="value" cornerRadius={6} background={{ fill: "rgba(255,255,255,0.05)" }} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="progress-ring-center">
              <div className="progress-ring-value" style={{ color: progressColor }}>
                {overallProgress}%
              </div>
              <div className="progress-ring-label">Progress</div>
            </div>
          </div>
          <div className="progress-ring-details">
            <div className="prd-title">My Goal Progress</div>
            <div className="prd-sub">{state.cycleYear} Annual Cycle</div>
            <div className="prd-stats">
              <span className="prd-stat">
                <span className="prd-dot" style={{ background: "var(--green)" }} />
                {statusCounts[GOAL_STATUS.COMPLETED]} Completed
              </span>
              <span className="prd-stat">
                <span className="prd-dot" style={{ background: "var(--amber)" }} />
                {statusCounts[GOAL_STATUS.ON_TRACK]} On Track
              </span>
              <span className="prd-stat">
                <span className="prd-dot" style={{ background: "var(--slate)" }} />
                {statusCounts[GOAL_STATUS.NOT_STARTED]} Not Started
              </span>
            </div>
            <div className="quarter-chips">
              {quarters.map((q) => {
                const hasAny = approvedGoals.some(
                  (g) => g.achievements?.[q]?.actual !== null && g.achievements?.[q]?.actual !== undefined
                );
                return <QuarterBadge key={q} quarter={q} done={hasAny} />;
              })}
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="stats-grid">
          <StatCard
            label="Total Goals"
            value={myGoals.length}
            sub={`${approvedGoals.length} approved`}
            color="var(--accent)"
            icon={Target}
            onClick={() => navigate("/my-goals")}
          />
          <StatCard
            label="Pending Approval"
            value={pendingGoals.length}
            sub="awaiting manager"
            color="var(--amber)"
            icon={Clock}
          />
          <StatCard
            label="Weightage Locked"
            value={`${approvedGoals.reduce((s, g) => s + g.weightage, 0)}%`}
            sub="of 100% total"
            color="var(--green)"
            icon={Star}
          />
          <StatCard
            label="Active Quarter"
            value={activeQ.toUpperCase()}
            sub="Current Check-in"
            color="var(--purple)"
            icon={Activity}
          />
        </div>
      </div>

      {/* Active goals overview */}
      {approvedGoals.length > 0 && (
        <div className="card mt-4">
          <div className="section-header">
            <div>
              <div className="section-title">My Active Goals</div>
              <div className="section-subtitle">Progress for {activeQ.toUpperCase()} — {QUARTERS.find((q) => q.id === activeQ)?.period}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/my-goals")}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          <div className="goals-quick-list">
            {approvedGoals.slice(0, 4).map((goal) => {
              const progress = computeProgress(goal, activeQ);
              const ach = goal.achievements?.[activeQ];
              const pct = progress !== null ? Math.min(progress, 100) : 0;
              const color = pct >= 80 ? "green" : pct >= 50 ? "amber" : "red";
              return (
                <div key={goal.id} className="goal-quick-item">
                  <div className="gqi-header">
                    <div className="gqi-info">
                      <div className="gqi-title">{goal.title}</div>
                      <div className="gqi-thrust">{goal.thrustArea}</div>
                    </div>
                    <div className="gqi-right">
                      <div className={`badge badge-${(ach?.status || "not-started").toLowerCase().replace(" ", "-")}`}>
                        {ach?.status || "Not Started"}
                      </div>
                      <div className="gqi-weight">{goal.weightage}%</div>
                    </div>
                  </div>
                  <div className="gqi-bar">
                    <div className="progress-bar-wrapper">
                      <div
                        className={`progress-bar-fill ${color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="gqi-pct" style={{ color: pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--slate)" }}>
                      {progress !== null ? `${progress}%` : "—"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manager / Admin team overview */}
      {currentUser.role !== "employee" && teamData.length > 0 && (
        <div className="card mt-4">
          <div className="section-header">
            <div>
              <div className="section-title">Team Overview</div>
              <div className="section-subtitle">Direct reports goal status</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/team-goals")}>
              Full View <ArrowRight size={14} />
            </button>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Goals</th>
                  <th>Approved</th>
                  <th>Pending</th>
                  <th>Progress</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {teamData.map(({ employee, goals }) => {
                  const approved = goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED).length;
                  const pending = goals.filter((g) => g.status === APPROVAL_STATUS.SUBMITTED).length;
                  const prog = computeOverallProgress(employee.id);
                  return (
                    <tr key={employee.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar">{employee.avatar}</div>
                          <div>
                            <div style={{ color: "var(--white)", fontWeight: 500 }}>{employee.name}</div>
                            <div className="text-xs text-muted">{employee.department}</div>
                          </div>
                        </div>
                      </td>
                      <td>{goals.length}</td>
                      <td><span style={{ color: "var(--green)" }}>{approved}</span></td>
                      <td>
                        {pending > 0 ? <span style={{ color: "var(--amber)" }}>{pending}</span> : <span className="text-muted">0</span>}
                      </td>
                      <td>
                        <div className="flex items-center gap-2" style={{ minWidth: 120 }}>
                          <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                            <div
                              className={`progress-bar-fill ${prog >= 80 ? "green" : prog >= 50 ? "amber" : "red"}`}
                              style={{ width: `${prog}%` }}
                            />
                          </div>
                          <span className="text-sm">{prog}%</span>
                        </div>
                      </td>
                      <td>
                        {pending > 0 ? (
                          <span className="badge badge-submitted">Needs Review</span>
                        ) : (
                          <span className="badge badge-approved">Up to Date</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin extra stats */}
      {currentUser.role === "admin" && (
        <div className="grid-3 mt-4">
          <StatCard
            label="Total Employees"
            value={allEmployees.length}
            sub="in org"
            color="var(--cyan)"
            icon={Users}
          />
          <StatCard
            label="Submission Rate"
            value={`${submissionRate}%`}
            sub="goals submitted"
            color="var(--green)"
            icon={TrendingUp}
          />
          <StatCard
            label="Pending Approvals"
            value={state.goals.filter((g) => g.status === APPROVAL_STATUS.SUBMITTED).length}
            sub="across all teams"
            color="var(--amber)"
            icon={Clock}
            onClick={() => navigate("/all-goals")}
          />
        </div>
      )}

      <style>{`
        .page { padding: 32px; max-width: 1200px; margin: 0 auto; }
        .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 32px; gap: 16px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; color: var(--white); }
        .page-subtitle { font-size: 0.9rem; color: var(--slate); margin-top: 4px; }
        .cycle-active { color: var(--green); font-weight: 600; }
        .header-actions { display: flex; gap: 10px; flex-shrink: 0; }

        .dashboard-grid { display: grid; grid-template-columns: 300px 1fr; gap: 20px; }
        .progress-ring-card { display: flex; align-items: center; gap: 20px; }
        .progress-ring-inner { position: relative; display: flex; align-items: center; justify-content: center; }
        .progress-ring-center {
          position: absolute;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .progress-ring-value { font-family: var(--font-display); font-size: 1.5rem; font-weight: 800; }
        .progress-ring-label { font-size: 0.7rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.05em; }
        .progress-ring-details { flex: 1; }
        .prd-title { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }
        .prd-sub { font-size: 0.8rem; color: var(--slate); margin-bottom: 12px; }
        .prd-stats { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
        .prd-stat { display: flex; align-items: center; gap: 8px; font-size: 0.82rem; color: var(--slate-light); }
        .prd-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .quarter-chips { display: flex; gap: 6px; }
        .quarter-pill {
          padding: 3px 10px;
          border-radius: 100px;
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .quarter-done { background: var(--green-dim); color: var(--green); }
        .quarter-pending { background: rgba(255,255,255,0.05); color: var(--slate); }

        .stats-grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 16px; }
        .stat-card {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 20px;
          transition: all var(--transition);
          position: relative;
          overflow: hidden;
        }
        .stat-card:hover { border-color: var(--border-light); background: var(--card-hover); }
        .stat-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: var(--card-color, var(--accent));
          opacity: 0.5;
        }
        .stat-card-icon { margin-bottom: 10px; }
        .stat-value { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; color: var(--white); }
        .stat-label { font-size: 0.82rem; font-weight: 600; color: var(--slate-light); margin-top: 2px; }
        .stat-sub { font-size: 0.75rem; color: var(--slate); margin-top: 2px; }
        .stat-arrow { position: absolute; bottom: 16px; right: 16px; color: var(--slate); }

        .goals-quick-list { display: flex; flex-direction: column; gap: 16px; }
        .goal-quick-item { padding-bottom: 16px; border-bottom: 1px solid var(--border); }
        .goal-quick-item:last-child { border-bottom: none; padding-bottom: 0; }
        .gqi-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 10px; gap: 12px; }
        .gqi-info { flex: 1; min-width: 0; }
        .gqi-title { font-weight: 600; font-size: 0.9rem; color: var(--white); margin-bottom: 3px; }
        .gqi-thrust { font-size: 0.78rem; color: var(--slate); }
        .gqi-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .gqi-weight { font-family: var(--font-display); font-size: 0.9rem; font-weight: 700; color: var(--accent); }
        .gqi-bar { display: flex; align-items: center; gap: 12px; }
        .gqi-bar .progress-bar-wrapper { flex: 1; }
        .gqi-pct { font-size: 0.82rem; font-weight: 600; min-width: 36px; text-align: right; }

        @media (max-width: 900px) {
          .dashboard-grid { grid-template-columns: 1fr; }
          .stats-grid { grid-template-columns: 1fr 1fr; grid-template-rows: auto; }
        }
        @media (max-width: 600px) {
          .page { padding: 20px; }
          .stats-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}