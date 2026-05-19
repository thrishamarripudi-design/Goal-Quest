// src/context/AppContext.js
import React, { createContext, useContext, useReducer } from "react";
import { USERS, INITIAL_GOALS, ACTIVE_QUARTER, CYCLE_YEAR } from "../data/mockData";

const AppContext = createContext(null);

const initialState = {
  currentUser: null,
  users: USERS,
  goals: INITIAL_GOALS,
  activeQuarter: ACTIVE_QUARTER,
  cycleYear: CYCLE_YEAR,
  notifications: [],
  auditLogs: [],
};

function appReducer(state, action) {
  switch (action.type) {
    case "LOGIN":
      return { ...state, currentUser: action.payload };

    case "LOGOUT":
      return { ...state, currentUser: null };

    case "ADD_GOAL":
      return {
        ...state,
        goals: [...state.goals, action.payload],
      };

    case "UPDATE_GOAL": {
      const updatedGoals = state.goals.map((g) =>
        g.id === action.payload.id
          ? {
              ...g,
              ...action.payload.updates,
              auditLog: [
                ...(g.auditLog || []),
                {
                  action: action.payload.auditAction || "Goal Updated",
                  by: action.payload.by || state.currentUser?.id,
                  at: new Date().toISOString(),
                  details: action.payload.details || "",
                },
              ],
            }
          : g
      );
      return { ...state, goals: updatedGoals };
    }

    case "DELETE_GOAL":
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.payload),
      };

    case "UPDATE_ACHIEVEMENT": {
      const { goalId, quarter, actual, status } = action.payload;
      return {
        ...state,
        goals: state.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                achievements: {
                  ...g.achievements,
                  [quarter]: {
                    actual,
                    status,
                    updatedAt: new Date().toISOString().split("T")[0],
                  },
                },
                auditLog: [
                  ...(g.auditLog || []),
                  {
                    action: `Achievement Updated for ${quarter.toUpperCase()}`,
                    by: state.currentUser?.id,
                    at: new Date().toISOString(),
                    details: `Actual: ${actual}, Status: ${status}`,
                  },
                ],
              }
            : g
        ),
      };
    }

    case "ADD_CHECKIN": {
      const { goalId, quarter, comment, managerId } = action.payload;
      return {
        ...state,
        goals: state.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                checkins: {
                  ...g.checkins,
                  [quarter]: {
                    comment,
                    managerId,
                    date: new Date().toISOString().split("T")[0],
                  },
                },
                auditLog: [
                  ...(g.auditLog || []),
                  {
                    action: `Check-in Added for ${quarter.toUpperCase()}`,
                    by: managerId,
                    at: new Date().toISOString(),
                    details: comment,
                  },
                ],
              }
            : g
        ),
      };
    }

    case "PUSH_SHARED_GOAL": {
      // Admin pushes a shared goal to multiple employees
      const { sharedGoalTemplate, targetEmployeeIds } = action.payload;
      const newGoals = targetEmployeeIds.map((empId) => ({
        ...sharedGoalTemplate,
        id: `shared_${Date.now()}_${empId}`,
        employeeId: empId,
        isShared: true,
        sharedFromId: state.currentUser?.id,
        status: "Submitted",
        achievements: {
          q1: { actual: null, status: "Not Started", updatedAt: null },
          q2: { actual: null, status: "Not Started", updatedAt: null },
          q3: { actual: null, status: "Not Started", updatedAt: null },
          q4: { actual: null, status: "Not Started", updatedAt: null },
        },
        checkins: {},
        createdAt: new Date().toISOString().split("T")[0],
        auditLog: [
          {
            action: "Shared Goal Pushed by Admin",
            by: state.currentUser?.id,
            at: new Date().toISOString(),
          },
        ],
      }));
      return { ...state, goals: [...state.goals, ...newGoals] };
    }

    case "ADD_NOTIFICATION":
      return {
        ...state,
        notifications: [action.payload, ...state.notifications].slice(0, 50),
      };

    case "CLEAR_NOTIFICATION":
      return {
        ...state,
        notifications: state.notifications.filter((n) => n.id !== action.payload),
      };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const login = (userId) => {
    const user = USERS.find((u) => u.id === userId);
    if (user) dispatch({ type: "LOGIN", payload: user });
  };

  const logout = () => dispatch({ type: "LOGOUT" });

  // Computed helpers
  const getEmployeeGoals = (employeeId) =>
    state.goals.filter(
      (g) => g.employeeId === employeeId && g.cycleYear === state.cycleYear
    );

  const getTeamGoals = (managerId) => {
    const teamMembers = state.users.filter((u) => u.managerId === managerId);
    return teamMembers.map((emp) => ({
      employee: emp,
      goals: getEmployeeGoals(emp.id),
    }));
  };

  const getAllGoals = () => state.goals;

  const computeProgress = (goal, quarter) => {
    const ach = goal.achievements?.[quarter];
    if (!ach || ach.actual === null || ach.actual === undefined) return null;

    const { uom, target } = goal;
    const actual = parseFloat(ach.actual);
    const tgt = parseFloat(target);

    if (uom === "zero") return actual === 0 ? 100 : 0;
    if (uom === "timeline") {
      if (!ach.actual) return null;
      const completionDate = new Date(ach.actual);
      const deadline = new Date(target);
      return completionDate <= deadline ? 100 : Math.max(0, Math.round((1 - (completionDate - deadline) / (deadline - new Date(goal.createdAt))) * 100));
    }
    if (uom === "min_numeric" || uom === "min_percent") {
      return Math.min(Math.round((actual / tgt) * 100), 150);
    }
    if (uom === "max_numeric" || uom === "max_percent") {
      return tgt === 0 ? (actual === 0 ? 100 : 0) : Math.min(Math.round((tgt / actual) * 100), 150);
    }
    return null;
  };

  const computeOverallProgress = (employeeId) => {
    const empGoals = getEmployeeGoals(employeeId).filter(
      (g) => g.status === "Approved"
    );
    if (!empGoals.length) return 0;

    let totalWeightedScore = 0;
    let totalWeight = 0;

    empGoals.forEach((goal) => {
      // Use best quarter progress
      const quarters = ["q1", "q2", "q3", "q4"];
      let bestScore = 0;
      quarters.forEach((q) => {
        const score = computeProgress(goal, q);
        if (score !== null && score > bestScore) bestScore = score;
      });
      totalWeightedScore += (bestScore * goal.weightage) / 100;
      totalWeight += goal.weightage;
    });

    return totalWeight > 0 ? Math.round((totalWeightedScore * 100) / totalWeight) : 0;
  };

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        login,
        logout,
        getEmployeeGoals,
        getTeamGoals,
        getAllGoals,
        computeProgress,
        computeOverallProgress,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}