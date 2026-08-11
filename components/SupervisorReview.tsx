"use client";

interface Props {
  comments: string;
  onCommentsChange: (v: string) => void;
  finalScore: number;
  totalPossible: number;
  reviewChecked: boolean;
  onReviewCheckedChange: (v: boolean) => void;
  canApprove: boolean;
  blockedReasons: string[];
  approved: boolean;
  approvedAt: string | null;
  onApprove: () => void;
}

export function SupervisorReview({
  comments,
  onCommentsChange,
  finalScore,
  totalPossible,
  reviewChecked,
  onReviewCheckedChange,
  canApprove,
  blockedReasons,
  approved,
  approvedAt,
  onApprove,
}: Props) {
  return (
    <section className="rounded-xl border-2 border-slate-300 bg-white p-5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">Supervisor Review</h3>

      <div className="mt-4">
        <label htmlFor="comments" className="block text-sm font-medium text-slate-700">
          Supervisor comments
        </label>
        <textarea
          id="comments"
          rows={4}
          value={comments}
          onChange={(e) => onCommentsChange(e.target.value)}
          placeholder="Overall notes, context, or rationale for the final evaluation..."
          disabled={approved}
          className="mt-1.5 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-500"
        />
      </div>

      <div className="mt-4 flex items-baseline gap-2 rounded-md bg-slate-50 px-4 py-3">
        <span className="text-sm text-slate-600">Final Score:</span>
        <span className="text-2xl font-bold text-slate-900">{finalScore}</span>
        <span className="text-sm text-slate-500">/ {totalPossible}</span>
      </div>

      <label className="mt-4 flex items-start gap-2 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={reviewChecked}
          onChange={(e) => onReviewCheckedChange(e.target.checked)}
          disabled={approved}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span>
          I have reviewed the AI-generated assessment and supporting transcript evidence.
        </span>
      </label>

      {!approved && blockedReasons.length > 0 && (
        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <p className="font-semibold">Before you can approve, resolve the following:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {blockedReasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={onApprove}
          disabled={!canApprove || approved}
          className="inline-flex items-center justify-center rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {approved ? "Evaluation Approved" : "Approve Final Evaluation"}
        </button>
        {approved && approvedAt && (
          <span className="text-sm text-emerald-700">
            Approved {new Date(approvedAt).toLocaleString()}
          </span>
        )}
      </div>
    </section>
  );
}
