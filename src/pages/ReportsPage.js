// src/pages/ReportsPage.js
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { APPROVAL_STATUS, GOAL_STATUS, QUARTERS, THRUST_AREAS } from "../data/mockData";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from "recharts";
import { Download, TrendingUp, Users, Target, CheckSquare } from "lucide-react";

const COLORS = ["#4f8ef7", "#22c87a", "#f5a623", "#a78bfa", "#22d3ee", "#f05c5c", "#fb923c", "#84cc16"];

function exportToCSV(data, filename) {
  if (!data.length) return;
  const keys = Object.keys(data[0]);
  const header = keys.join(",");
  const rows = data.map((row) =>
    keys.map((k) => `"${String(row[k] ?? "").replace(/"/g, '""')}"`).join(",")
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const { state, computeProgress, computeOverallProgress } = useApp();
  const { users, goals, cycleYear, activeQuarter } = state;
  const [activeTab, setActiveTab] = useState("overview");

  const employees = users.filter((u) => u.role === "employee");

  // ── Build data ────────────────────────────────────────────────
  // Achievement report rows
  const achievementRows = [];
  employees.forEach((emp) => {
    const empGoals = goals.filter((g) => g.employeeId === emp.id && g.cycleYear === cycleYear && g.status === APPROVAL_STATUS.APPROVED);
    empGoals.forEach((goal) => {
      QUARTERS.forEach((q) => {
        const ach = goal.achievements?.[q.id];
        const score = computeProgress(goal, q.id);
        achievementRows.push({
          Employee: emp.name,
          Department: emp.department,
          Goal: goal.title,
          "Thrust Area": goal.thrustArea,
          UoM: goal.uom,
          Target: String(goal.target),
          Weightage: `${goal.weightage}%`,
          Quarter: q.label,
          "Actual Achievement": ach?.actual !== null && ach?.actual !== undefined ? String(ach.actual) : "—",
          Status: ach?.status || GOAL_STATUS.NOT_STARTED,
          "Progress Score": score !== null ? `${score}%` : "—",
        });
      });
    });
  });

  // Completion dashboard
  const completionData = employees.map((emp) => {
    const empGoals = goals.filter((g) => g.employeeId === emp.id && g.cycleYear === cycleYear);
    const approved = empGoals.filter((g) => g.status === APPROVAL_STATUS.APPROVED);
    const checkinsDone = approved.filter((g) => g.checkins?.[activeQuarter]).length;
    const progress = computeOverallProgress(emp.id);
    return {
      name: emp.name.split(" ")[0],
      fullName: emp.name,
      department: emp.department,
      totalGoals: empGoals.length,
      approvedGoals: approved.length,
      checkinsDone,
      totalApproved: approved.length,
      progress,
    };
  });

  // Department breakdown
  const deptMap = {};
  goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED && g.cycleYear === cycleYear).forEach((goal) => {
    const emp = users.find((u) => u.id === goal.employeeId);
    if (!emp) return;
    const dept = emp.department;
    if (!deptMap[dept]) deptMap[dept] = { dept, goals: 0, weight: 0, progress: [] };
    deptMap[dept].goals++;
    deptMap[dept].weight += goal.weightage;
    const score = computeProgress(goal, activeQuarter);
    if (score !== null) deptMap[dept].progress.push(score);
  });
  const deptData = Object.values(deptMap).map((d) => ({
    name: d.dept,
    goals: d.goals,
    avgProgress: d.progress.length ? Math.round(d.progress.reduce((a, b) => a + b, 0) / d.progress.length) : 0,
  }));

  // Thrust area distribution
  const thrustMap = {};
  goals.filter((g) => g.cycleYear === cycleYear).forEach((g) => {
    thrustMap[g.thrustArea] = (thrustMap[g.thrustArea] || 0) + 1;
  });
  const thrustData = Object.entries(thrustMap).map(([name, value]) => ({ name, value }));

  // Quarter progress trend
  const quarterTrend = QUARTERS.map((q) => {
    const allApproved = goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED && g.cycleYear === cycleYear);
    const scores = allApproved
      .map((g) => computeProgress(g, q.id))
      .filter((s) => s !== null);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const updated = allApproved.filter((g) => {
      const ach = g.achievements?.[q.id];
      return ach?.actual !== null && ach?.actual !== undefined;
    }).length;
    return { quarter: q.label.replace(" Check-in", ""), avgScore: avg, updated };
  });

  // Status pie
  const statusCounts = {
    Completed: 0, "On Track": 0, "Not Started": 0,
  };
  goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED).forEach((g) => {
    const s = g.achievements?.[activeQuarter]?.status || GOAL_STATUS.NOT_STARTED;
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  });
  const statusPieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
  const statusColors = { Completed: "#22c87a", "On Track": "#f5a623", "Not Started": "#8892a4" };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "var(--navy-600)", border: "1px solid var(--border-light)", borderRadius: 8, padding: "10px 14px", fontSize: "0.82rem" }}>
        <div style={{ color: "var(--white)", fontWeight: 600, marginBottom: 4 }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color }}>{p.name}: {p.value}{p.name.toLowerCase().includes("score") || p.name.toLowerCase().includes("progress") ? "%" : ""}</div>
        ))}
      </div>
    );
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "achievement", label: "Achievement Report" },
    { id: "completion", label: "Completion Dashboard" },
    { id: "analytics", label: "Analytics" },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">{cycleYear} Performance Cycle · Real-time data</p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => exportToCSV(achievementRows, `GoalQuest_Achievement_Report_${cycleYear}.csv`)}
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="report-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`report-tab ${activeTab === t.id ? "report-tab-active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {activeTab === "overview" && (
        <div>
          {/* KPI strip */}
          <div className="kpi-strip">
            {[
              { label: "Total Goals", value: goals.filter((g) => g.cycleYear === cycleYear).length, icon: Target, color: "var(--accent)" },
              { label: "Approved", value: goals.filter((g) => g.status === APPROVAL_STATUS.APPROVED && g.cycleYear === cycleYear).length, icon: CheckSquare, color: "var(--green)" },
              { label: "Employees", value: employees.length, icon: Users, color: "var(--purple)" },
              { label: "Avg Progress", value: `${Math.round(employees.reduce((s, e) => s + computeOverallProgress(e.id), 0) / Math.max(employees.length, 1))}%`, icon: TrendingUp, color: "var(--amber)" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="kpi-card">
                <Icon size={20} style={{ color }} />
                <div className="kpi-value" style={{ color }}>{value}</div>
                <div className="kpi-label">{label}</div>
              </div>
            ))}
          </div>

          <div className="grid-2 mt-4">
            {/* Quarter trend */}
            <div className="card">
              <div className="card-title">Quarter-on-Quarter Progress</div>
              <div style={{ height: 220, marginTop: 16 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={quarterTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="quarter" stroke="var(--slate)" fontSize={11} />
                    <YAxis stroke="var(--slate)" fontSize={11} domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: "0.8rem", color: "var(--slate)" }} />
                    <Line type="monotone" dataKey="avgScore" name="Avg Score %" stroke="var(--accent)" strokeWidth={2} dot={{ fill: "var(--accent)" }} />
                    <Line type="monotone" dataKey="updated" name="Goals Updated" stroke="var(--green)" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: "var(--green)" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Goal status pie */}
            <div className="card">
              <div className="card-title">Goal Status — {activeQuarter.toUpperCase()}</div>
              <div style={{ height: 220, marginTop: 16, display: "flex", alignItems: "center", gap: 24 }}>
                <ResponsiveContainer width="60%" height="100%">
                  <PieChart>
                    <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
                      {statusPieData.map((entry) => (
                        <Cell key={entry.name} fill={statusColors[entry.name] || "var(--slate)"} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                  {statusPieData.map((s) => (
                    <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: statusColors[s.name], flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: "0.82rem", color: "var(--slate-light)" }}>{s.name}</div>
                      <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--white)", fontSize: "0.9rem" }}>{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid-2 mt-4">
            {/* Dept breakdown */}
            <div className="card">
              <div className="card-title">Progress by Department</div>
              <div style={{ height: 200, marginTop: 16 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} stroke="var(--slate)" fontSize={10} />
                    <YAxis dataKey="name" type="category" stroke="var(--slate)" fontSize={11} width={90} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="avgProgress" name="Avg Progress %" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Thrust area pie */}
            <div className="card">
              <div className="card-title">Goal Distribution by Thrust Area</div>
              <div style={{ height: 200, marginTop: 16, display: "flex", gap: 16, alignItems: "center" }}>
                <ResponsiveContainer width="55%" height="100%">
                  <PieChart>
                    <Pie data={thrustData} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={2}>
                      {thrustData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, overflow: "auto" }}>
                  {thrustData.map((t, i) => (
                    <div key={t.name} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: "0.75rem", color: "var(--slate)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</div>
                      <div style={{ fontWeight: 700, color: "var(--white)", fontSize: "0.8rem" }}>{t.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ACHIEVEMENT REPORT TAB ── */}
      {activeTab === "achievement" && (
        <div className="card">
          <div className="section-header">
            <div>
              <div className="section-title">Achievement Report</div>
              <div className="section-subtitle">Planned Target vs Actual Achievement — All Employees</div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => exportToCSV(achievementRows, `GoalQuest_Achievement_${cycleYear}.csv`)}>
              <Download size={14} /> Export
            </button>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Dept</th>
                  <th>Goal</th>
                  <th>Thrust Area</th>
                  <th>Target</th>
                  <th>Weight</th>
                  <th>Q1 Actual</th>
                  <th>Q2 Actual</th>
                  <th>Q3 Actual</th>
                  <th>Q4 Actual</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => {
                  const empGoals = goals.filter((g) => g.employeeId === emp.id && g.cycleYear === cycleYear && g.status === APPROVAL_STATUS.APPROVED);
                  return empGoals.map((goal, idx) => (
                    <tr key={goal.id}>
                      {idx === 0 && (
                        <td rowSpan={empGoals.length} style={{ verticalAlign: "top", paddingTop: 18 }}>
                          <div className="flex items-center gap-2">
                            <div className="avatar" style={{ width: 28, height: 28, fontSize: "0.65rem" }}>{emp.avatar}</div>
                            <div>
                              <div style={{ color: "var(--white)", fontWeight: 600, fontSize: "0.875rem" }}>{emp.name}</div>
                            </div>
                          </div>
                        </td>
                      )}
                      {idx === 0 && <td rowSpan={empGoals.length} style={{ color: "var(--slate)" }}>{emp.department}</td>}
                      <td style={{ color: "var(--white)" }}>{goal.title}</td>
                      <td><span className="badge badge-draft" style={{ fontSize: "0.68rem" }}>{goal.thrustArea}</span></td>
                      <td style={{ color: "var(--white)", fontWeight: 600 }}>
                        {goal.uom === "zero" ? "0" : goal.uom === "timeline" ? goal.target : goal.target?.toLocaleString()}
                      </td>
                      <td style={{ color: "var(--accent)", fontWeight: 700, fontFamily: "var(--font-display)" }}>{goal.weightage}%</td>
                      {["q1", "q2", "q3", "q4"].map((q) => {
                        const ach = goal.achievements?.[q];
                        const score = computeProgress(goal, q);
                        const hasVal = ach?.actual !== null && ach?.actual !== undefined;
                        return (
                          <td key={q}>
                            {hasVal ? (
                              <div>
                                <div style={{ color: "var(--white)", fontWeight: 600, fontSize: "0.875rem" }}>{String(ach.actual)}</div>
                                {score !== null && (
                                  <div style={{ fontSize: "0.72rem", color: score >= 80 ? "var(--green)" : score >= 50 ? "var(--amber)" : "var(--red)" }}>
                                    {score}%
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: "var(--slate)" }}>—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── COMPLETION DASHBOARD TAB ── */}
      {activeTab === "completion" && (
        <div className="card">
          <div className="section-header">
            <div>
              <div className="section-title">Completion Dashboard</div>
              <div className="section-subtitle">Real-time check-in completion status — {activeQuarter.toUpperCase()}</div>
            </div>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Dept</th>
                  <th>Goals</th>
                  <th>Approved</th>
                  <th>Check-ins Done</th>
                  <th>Completion</th>
                  <th>Overall Progress</th>
                </tr>
              </thead>
              <tbody>
                {completionData.map((row) => {
                  const rate = row.totalApproved > 0 ? Math.round((row.checkinsDone / row.totalApproved) * 100) : 0;
                  return (
                    <tr key={row.fullName}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar" style={{ width: 30, height: 30, fontSize: "0.7rem" }}>
                            {users.find((u) => u.name === row.fullName)?.avatar || row.fullName[0]}
                          </div>
                          <span style={{ color: "var(--white)", fontWeight: 600 }}>{row.fullName}</span>
                        </div>
                      </td>
                      <td>{row.department}</td>
                      <td>{row.totalGoals}</td>
                      <td style={{ color: "var(--green)", fontWeight: 600 }}>{row.approvedGoals}</td>
                      <td>
                        <span style={{ color: rate === 100 ? "var(--green)" : rate > 0 ? "var(--amber)" : "var(--slate)" }}>
                          {row.checkinsDone}/{row.totalApproved}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2" style={{ minWidth: 120 }}>
                          <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                            <div
                              className={`progress-bar-fill ${rate === 100 ? "green" : rate > 0 ? "amber" : "red"}`}
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span style={{ fontSize: "0.82rem", fontWeight: 600, color: rate === 100 ? "var(--green)" : "var(--slate-light)" }}>
                            {rate}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2" style={{ minWidth: 120 }}>
                          <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                            <div
                              className={`progress-bar-fill ${row.progress >= 80 ? "green" : row.progress >= 50 ? "amber" : "red"}`}
                              style={{ width: `${row.progress}%` }}
                            />
                          </div>
                          <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>{row.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── ANALYTICS TAB ── */}
      {activeTab === "analytics" && (
        <div>
          <div className="card">
            <div className="section-title" style={{ marginBottom: 20 }}>Employee Progress Heatmap</div>
            <div className="heatmap">
              <div className="heatmap-header">
                <div className="heatmap-emp-col">Employee</div>
                {QUARTERS.map((q) => <div key={q.id} className="heatmap-cell-header">{q.id.toUpperCase()}</div>)}
                <div className="heatmap-cell-header">Overall</div>
              </div>
              {employees.map((emp) => {
                const empGoals = goals.filter((g) => g.employeeId === emp.id && g.status === APPROVAL_STATUS.APPROVED && g.cycleYear === cycleYear);
                const overall = computeOverallProgress(emp.id);
                return (
                  <div key={emp.id} className="heatmap-row">
                    <div className="heatmap-emp-col">
                      <div className="flex items-center gap-2">
                        <div className="avatar" style={{ width: 26, height: 26, fontSize: "0.62rem" }}>{emp.avatar}</div>
                        <div style={{ fontSize: "0.82rem", color: "var(--white)" }}>{emp.name.split(" ")[0]}</div>
                      </div>
                    </div>
                    {QUARTERS.map((q) => {
                      const scores = empGoals.map((g) => computeProgress(g, q.id)).filter((s) => s !== null);
                      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
                      const bg = avg === null ? "rgba(255,255,255,0.03)" : avg >= 80 ? "rgba(34,200,122,0.2)" : avg >= 50 ? "rgba(245,166,35,0.2)" : "rgba(240,92,92,0.2)";
                      const color = avg === null ? "var(--slate)" : avg >= 80 ? "var(--green)" : avg >= 50 ? "var(--amber)" : "var(--red)";
                      return (
                        <div key={q.id} className="heatmap-cell" style={{ background: bg }}>
                          <span style={{ color, fontWeight: 700, fontFamily: "var(--font-display)", fontSize: "0.85rem" }}>
                            {avg !== null ? `${avg}%` : "—"}
                          </span>
                        </div>
                      );
                    })}
                    <div className="heatmap-cell" style={{ background: overall >= 80 ? "rgba(34,200,122,0.25)" : overall >= 50 ? "rgba(245,166,35,0.25)" : "rgba(240,92,92,0.15)" }}>
                      <span style={{ color: overall >= 80 ? "var(--green)" : overall >= 50 ? "var(--amber)" : "var(--red)", fontWeight: 700, fontFamily: "var(--font-display)" }}>
                        {overall}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card mt-4">
            <div className="section-title" style={{ marginBottom: 20 }}>Department Performance</div>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="var(--slate)" fontSize={11} />
                  <YAxis stroke="var(--slate)" fontSize={11} domain={[0, 100]} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "0.8rem", color: "var(--slate)" }} />
                  <Bar dataKey="goals" name="Goals" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="avgProgress" name="Avg Progress %" fill="var(--green)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .page { padding: 32px; max-width: 1200px; margin: 0 auto; }
        .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; }
        .page-title { font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; }
        .page-subtitle { font-size: 0.875rem; color: var(--slate); margin-top: 4px; }

        .report-tabs { display: flex; gap: 4px; margin-bottom: 24px; background: var(--navy-800); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 4px; width: fit-content; }
        .report-tab {
          padding: 8px 18px; border-radius: 6px; border: none; background: transparent;
          color: var(--slate-light); font-family: var(--font-body); font-size: 0.875rem; font-weight: 500;
          cursor: pointer; transition: all var(--transition);
        }
        .report-tab:hover { color: var(--white); background: var(--card-bg); }
        .report-tab-active { background: var(--accent); color: var(--white-pure); }

        .kpi-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        .kpi-card {
          background: var(--card-bg); border: 1px solid var(--border); border-radius: var(--radius);
          padding: 20px; display: flex; flex-direction: column; gap: 6px;
        }
        .kpi-value { font-family: var(--font-display); font-size: 2rem; font-weight: 800; }
        .kpi-label { font-size: 0.8rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
        .card-title { font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--white); }
        .mt-4 { margin-top: 20px; }

        .heatmap { border: 1px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
        .heatmap-header { display: grid; grid-template-columns: 160px repeat(5, 1fr); background: var(--navy-800); border-bottom: 1px solid var(--border); }
        .heatmap-row { display: grid; grid-template-columns: 160px repeat(5, 1fr); border-bottom: 1px solid var(--border); }
        .heatmap-row:last-child { border-bottom: none; }
        .heatmap-emp-col { padding: 12px 14px; display: flex; align-items: center; }
        .heatmap-cell-header { padding: 10px; text-align: center; font-size: 0.72rem; font-weight: 700; color: var(--slate); text-transform: uppercase; letter-spacing: 0.06em; }
        .heatmap-cell { padding: 12px; display: flex; align-items: center; justify-content: center; transition: background 0.3s; }

        @media (max-width: 900px) {
          .kpi-strip { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 600px) {
          .page { padding: 16px; }
          .kpi-strip { grid-template-columns: 1fr 1fr; }
          .report-tabs { flex-wrap: wrap; width: 100%; }
        }
      `}</style>
    </div>
  );
}