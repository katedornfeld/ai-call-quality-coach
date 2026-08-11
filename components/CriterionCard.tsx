"use client";

import { StatusBadge } from "@/components/StatusBadge";
import type { CriterionResult } from "@/types/evaluation";

interface Props {
  criterion: CriterionResult;
  onChange: (update: Partial<CriterionResult>) => void;
}

export function CriterionCard({ criterion, onChange }: Props) {
  const {
    name,
    maxPoints,
    manualOnly,
    status,
    recommendedPoints,
    explanation,
    evidence,
    supervisorPoints,
    supervisorOverrideReason,
  } = criterion;

  const needsManualEntry = manualOnly || status === "insufficient_evidence";

  const isOverride =
    recommendedPoints !== null && supervisorPoints !== null && supervisorPoints !== recommendedPoints;

  function handleToggle(met: boolean) {
    onChange({ supervisorPoints: met ? maxPoints : 0, supervisorReviewed: true });
  }

  const metSelected = supervisorPoints === maxPoints;
  const notMetSelected = supervisorPoints === 0;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold text-slate-900">{name}</h4>
          <p className="text-xs text-slate-500">{maxPoints} points available</p>
        </div>
        <StatusBadge status={status} manualOnly={manualOnly} />
      </div>

      {!manualOnly && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">AI Explanation</p>
            <p className="mt-1 text-sm text-slate-700">{explanation || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Transcript Evidence</p>
            <p className="mt-1 text-sm italic text-slate-600">
              {evidence ? `"${evidence}"` : "No transcript evidence cited."}
            </p>
          </div>
        </div>
      )}

      {manualOnly && (
        <p className="mt-2 text-sm text-slate-600">{explanation}</p>
      )}

      <div className="mt-4 flex flex-wrap items-start gap-4 border-t border-slate-100 pt-3">
        <div className="text-sm">
          <span className="text-slate-500">AI recommended: </span>
          <span className="font-medium text-slate-800">
            {recommendedPoints === null ? "—" : recommendedPoints > 0 ? `Met (${maxPoints}/${maxPoints})` : `Not Met (0/${maxPoints})`}
          </span>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">
            Supervisor determination {needsManualEntry && <span className="text-red-600">(required)</span>}
          </p>
          <div className="mt-1 inline-flex overflow-hidden rounded-md border border-slate-300">
            <button
              type="button"
              onClick={() => handleToggle(true)}
              className={`px-3 py-1.5 text-sm font-medium transition ${
                metSelected
                  ? "bg-emerald-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Met ({maxPoints} pts)
            </button>
            <button
              type="button"
              onClick={() => handleToggle(false)}
              className={`border-l border-slate-300 px-3 py-1.5 text-sm font-medium transition ${
                notMetSelected
                  ? "bg-red-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Not Met (0 pts)
            </button>
          </div>
        </div>

        {isOverride && (
          <div className="min-w-[220px] flex-1">
            <label className="block text-xs font-medium text-red-600">
              Override reason (required)
            </label>
            <input
              type="text"
              value={supervisorOverrideReason}
              onChange={(e) => onChange({ supervisorOverrideReason: e.target.value })}
              placeholder="Why does this differ from the AI recommendation?"
              className="mt-1 w-full rounded-md border border-red-300 px-2 py-1 text-sm shadow-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </div>
        )}
      </div>
    </div>
  );
}
