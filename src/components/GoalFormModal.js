// src/components/GoalFormModal.js
import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { THRUST_AREAS, UOM_TYPES, APPROVAL_STATUS } from "../data/mockData";
import { X, Save, Info } from "lucide-react";

const defaultGoal = {
  thrustArea: "",
  title: "",
  description: "",
  uom: "",
  target: "",
  weightage: 10,
};

export default function GoalFormModal({ goal, existingGoals, onClose, onSave }) {
  const { state } = useApp();
  const isEdit = !!goal;
  const [form, setForm] = useState(
    goal
      ? {
          thrustArea: goal.thrustArea,
          title: goal.title,
          description: goal.description,
          uom: goal.uom,
          target: goal.target,
          weightage: goal.weightage,
        }
      : { ...defaultGoal }
  );
  const [errors, setErrors] = useState({});

  const otherGoalsWeight = existingGoals
    .filter((g) => g.id !== goal?.id)
    .reduce((sum, g) => sum + g.weightage, 0);

  const totalWeight = otherGoalsWeight + Number(form.weightage);
  const isWeightValid = totalWeight === 100;
  const weightRemaining = 100 - otherGoalsWeight;

  const MAX_GOALS = 8;
  const activeGoalCount = existingGoals.filter((g) => g.id !== goal?.id).length;
  const atMax = !isEdit && activeGoalCount >= MAX_GOALS;

  const selectedUom = UOM_TYPES.find((u) => u.value === form.uom);

  const validate = () => {
    const errs = {};
    if (!form.thrustArea) errs.thrustArea = "Thrust area is required";
    if (!form.title.trim()) errs.title = "Goal title is required";
    if (!form.uom) errs.uom = "Unit of measurement is required";
    if (form.uom === "timeline") {
      if (!form.target) errs.target = "Target date is required";
    } else if (form.uom !== "zero") {
      if (!form.target || isNaN(Number(form.target)) || Number(form.target) <= 0) {
        errs.target = "Valid numeric target is required";
      }
    }
    const w = Number(form.weightage);
    if (!w || w < 10) errs.weightage = "Minimum weightage is 10%";
    if (w > 100) errs.weightage = "Maximum weightage is 100%";
    if (totalWeight !== 100) errs.weightage = `Total weightage must equal 100% (currently ${totalWeight}%)`;
    return errs;
  };

  const handleSubmit = (asDraft = false) => {
    if (!asDraft) {
      const errs = validate();
      if (Object.keys(errs).length > 0) {
        setErrors(errs);
        return;
      }
    }
    onSave(
      {
        ...form,
        target: form.uom === "zero" ? 0 : form.uom === "timeline" ? form.target : Number(form.target),
        weightage: Number(form.weightage),
      },
      asDraft
    );
  };

  const field = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="modal-header">
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", fontWeight: 700 }}>
              {isEdit ? "Edit Goal" : "Add New Goal"}
            </h2>
            <p style={{ fontSize: "0.82rem", color: "var(--slate)", marginTop: 4 }}>
              {activeGoalCount}/{MAX_GOALS} goals · {otherGoalsWeight}% weight already allocated
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: "8px" }}>
            <X size={18} />
          </button>
        </div>

        {atMax && (
          <div className="modal-body" style={{ paddingTop: 16, paddingBottom: 0 }}>
            <div className="alert alert-error">
              <Info size={16} />
              Maximum of {MAX_GOALS} goals allowed per employee.
            </div>
          </div>
        )}

        {!atMax && (
          <div className="modal-body">
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Thrust Area *</label>
                <select
                  className="form-select"
                  value={form.thrustArea}
                  onChange={(e) => field("thrustArea", e.target.value)}
                >
                  <option value="">Select Thrust Area</option>
                  {THRUST_AREAS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                {errors.thrustArea && <div className="form-error">{errors.thrustArea}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Unit of Measurement *</label>
                <select
                  className="form-select"
                  value={form.uom}
                  onChange={(e) => field("uom", e.target.value)}
                >
                  <option value="">Select UoM</option>
                  {UOM_TYPES.map((u) => (
                    <option key={u.value} value={u.value}>{u.label}</option>
                  ))}
                </select>
                {selectedUom && (
                  <div className="form-hint">e.g. {selectedUom.eg}</div>
                )}
                {errors.uom && <div className="form-error">{errors.uom}</div>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Goal Title *</label>
              <input
                className="form-input"
                placeholder="e.g. Achieve Q1-Q4 Sales Target"
                value={form.title}
                onChange={(e) => field("title", e.target.value)}
                maxLength={120}
              />
              {errors.title && <div className="form-error">{errors.title}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                placeholder="Describe what this goal entails and how success will be measured..."
                value={form.description}
                onChange={(e) => field("description", e.target.value)}
                maxLength={500}
                rows={3}
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">
                  Target {form.uom === "zero" ? "(auto: 0)" : "*"}
                </label>
                {form.uom === "zero" ? (
                  <input className="form-input" value="0 (Zero-based)" disabled />
                ) : form.uom === "timeline" ? (
                  <input
                    className="form-input"
                    type="date"
                    value={form.target}
                    onChange={(e) => field("target", e.target.value)}
                  />
                ) : (
                  <input
                    className="form-input"
                    type="number"
                    placeholder="e.g. 5000000"
                    value={form.target}
                    onChange={(e) => field("target", e.target.value)}
                    min={0}
                  />
                )}
                {errors.target && <div className="form-error">{errors.target}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Weightage (%) * <span style={{ color: "var(--slate)", fontWeight: 400 }}>min 10%</span>
                </label>
                <input
                  className="form-input"
                  type="number"
                  placeholder="10"
                  value={form.weightage}
                  onChange={(e) => field("weightage", e.target.value)}
                  min={10}
                  max={weightRemaining + (isEdit ? Number(goal.weightage) : 0)}
                />
                <div className="form-hint">Remaining: {weightRemaining}% of 100%</div>
                {errors.weightage && <div className="form-error">{errors.weightage}</div>}
              </div>
            </div>

            {/* Weightage indicator */}
            <div className={`weightage-total ${isWeightValid ? "valid" : "invalid"}`}>
              <div className="progress-bar-wrapper" style={{ flex: 1 }}>
                <div
                  className={`progress-bar-fill ${isWeightValid ? "green" : totalWeight > 100 ? "red" : "amber"}`}
                  style={{ width: `${Math.min(totalWeight, 100)}%` }}
                />
              </div>
              <span style={{ fontWeight: 700, fontFamily: "var(--font-display)" }}>
                {totalWeight}% / 100%
              </span>
              {isWeightValid ? (
                <span style={{ color: "var(--green)", fontSize: "0.82rem" }}>✓ Valid</span>
              ) : (
                <span style={{ color: "var(--red)", fontSize: "0.82rem" }}>
                  {totalWeight > 100 ? "Over by " + (totalWeight - 100) + "%" : (100 - totalWeight) + "% remaining"}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          {!atMax && (
            <>
              <button className="btn btn-secondary" onClick={() => handleSubmit(true)}>
                <Save size={15} />
                Save as Draft
              </button>
              <button
                className="btn btn-primary"
                onClick={() => handleSubmit(false)}
                disabled={!isWeightValid}
              >
                {isEdit ? "Save Changes" : "Add Goal"}
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        .alert {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          border-radius: var(--radius-sm);
          font-size: 0.875rem;
          margin-bottom: 16px;
        }
        .alert-error {
          background: var(--red-dim);
          border: 1px solid rgba(240,92,92,0.3);
          color: var(--red);
        }
      `}</style>
    </div>
  );
}