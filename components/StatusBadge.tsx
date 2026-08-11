import type { CriterionStatus } from "@/types/evaluation";

const STYLES: Record<CriterionStatus, string> = {
  ai_evaluated: "bg-emerald-50 text-emerald-800 border-emerald-300",
  insufficient_evidence: "bg-amber-50 text-amber-900 border-amber-300",
  manual_required: "bg-slate-100 text-slate-700 border-slate-300",
};

const LABELS: Record<CriterionStatus, string> = {
  ai_evaluated: "AI Evaluated",
  insufficient_evidence: "Unable to Evaluate – Supervisor Review Required",
  manual_required: "Manual Supervisor Review Required",
};

export function StatusBadge({ status, manualOnly }: { status: CriterionStatus; manualOnly: boolean }) {
  const label = manualOnly ? "Manual Supervisor Review Required" : LABELS[status];
  const style = manualOnly ? STYLES.manual_required : STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
