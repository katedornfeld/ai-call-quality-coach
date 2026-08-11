import type { CoachingSummary as CoachingSummaryType, FirstContactResolution } from "@/types/evaluation";

const FCR_LABELS: Record<FirstContactResolution["recommendation"], string> = {
  likely_resolved: "Likely Resolved",
  likely_not_resolved: "Likely Not Resolved",
  unable_to_determine: "Unable to Determine",
};

export function CoachingSummary({
  summary,
  fcr,
  fcrConfirmed,
  onToggleFcrConfirmed,
}: {
  summary: CoachingSummaryType;
  fcr: FirstContactResolution;
  fcrConfirmed: boolean;
  onToggleFcrConfirmed: (checked: boolean) => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">Coaching Summary</h3>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-emerald-700">Strengths</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {summary.strengths.length ? (
              summary.strengths.map((s, i) => <li key={i}>{s}</li>)
            ) : (
              <li className="list-none text-slate-400">None identified.</li>
            )}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold text-amber-700">Coaching Opportunities</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {summary.opportunities.length ? (
              summary.opportunities.map((s, i) => <li key={i}>{s}</li>)
            ) : (
              <li className="list-none text-slate-400">None identified.</li>
            )}
          </ul>
        </div>
      </div>

      {summary.processImprovementOpportunity && (
        <div className="mt-4 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
          <strong className="font-semibold">Customer Experience / Process Improvement Opportunity:</strong>{" "}
          {summary.processImprovementOpportunity}
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
          First Contact Resolution <span className="font-normal text-slate-400">(non-point, AI recommendation only)</span>
        </p>
        <p className="mt-1.5 text-sm">
          <span className="font-medium text-slate-800">{FCR_LABELS[fcr.recommendation]}</span>
        </p>
        <p className="mt-1 text-sm text-slate-600">{fcr.explanation}</p>
        {fcr.evidence && <p className="mt-1 text-sm italic text-slate-500">&quot;{fcr.evidence}&quot;</p>}

        <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={fcrConfirmed}
            onChange={(e) => onToggleFcrConfirmed(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Supervisor has verified First Contact Resolution
        </label>
      </div>
    </section>
  );
}
