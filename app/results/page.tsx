"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORY_ORDER } from "@/lib/scorecard";
import { summarize, allRequiredManualCriteriaReviewed } from "@/lib/governance";
import { CategorySection } from "@/components/CategorySection";
import { CoachingSummary } from "@/components/CoachingSummary";
import { SupervisorReview } from "@/components/SupervisorReview";
import type { CriterionResult, EvaluationResult } from "@/types/evaluation";

const STORAGE_KEY = "aicqc:evaluation";

export default function ResultsPage() {
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [criteria, setCriteria] = useState<CriterionResult[]>([]);
  const [fcrConfirmed, setFcrConfirmed] = useState(false);
  const [comments, setComments] = useState("");
  const [reviewChecked, setReviewChecked] = useState(false);
  const [approved, setApproved] = useState(false);
  const [approvedAt, setApprovedAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: EvaluationResult = JSON.parse(raw);
      setEvaluation(parsed);
      // Pre-fill supervisor score with the AI recommendation where one exists,
      // so the supervisor is editing/confirming rather than starting blank.
      setCriteria(
        parsed.criteria.map((c) => ({
          ...c,
          supervisorPoints: c.status === "ai_evaluated" ? c.recommendedPoints : null,
        }))
      );
    }
    setLoaded(true);
  }, []);

  function updateCriterion(id: string, update: Partial<CriterionResult>) {
    setCriteria((prev) => prev.map((c) => (c.id === id ? { ...c, ...update } : c)));
  }

  const summary = useMemo(() => summarize(criteria), [criteria]);

  const finalScore = useMemo(
    () => criteria.reduce((sum, c) => sum + (c.supervisorPoints ?? 0), 0),
    [criteria]
  );

  const missingOverrideReasons = useMemo(
    () =>
      criteria.filter(
        (c) =>
          c.recommendedPoints !== null &&
          c.supervisorPoints !== null &&
          c.supervisorPoints !== c.recommendedPoints &&
          !c.supervisorOverrideReason.trim()
      ),
    [criteria]
  );

  const manualCriteriaReady = allRequiredManualCriteriaReviewed(criteria);

  const blockedReasons: string[] = [];
  if (!reviewChecked) {
    blockedReasons.push('Check "I have reviewed the AI-generated assessment and supporting transcript evidence."');
  }
  if (!manualCriteriaReady) {
    blockedReasons.push("Enter a supervisor score for every criterion marked as requiring manual review.");
  }
  if (missingOverrideReasons.length > 0) {
    blockedReasons.push(
      `Provide an override reason for ${missingOverrideReasons.length} criterion score(s) you changed from the AI recommendation.`
    );
  }

  const canApprove = blockedReasons.length === 0;

  function handleApprove() {
    if (!canApprove) return;
    setApproved(true);
    setApprovedAt(new Date().toISOString());
  }

  if (!loaded) {
    return <main className="flex-1 p-10 text-center text-slate-500">Loading…</main>;
  }

  if (!evaluation) {
    return (
      <main className="flex-1 flex items-center justify-center p-10">
        <div className="text-center">
          <p className="text-slate-600">No evaluation found. Start a new evaluation first.</p>
          <Link href="/" className="mt-3 inline-block text-indigo-600 underline">
            Go to New Evaluation
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-lg border border-amber-400 bg-amber-100 px-4 py-2.5 text-center text-sm font-bold uppercase tracking-wide text-amber-900">
          AI Recommendation – Not an Official Evaluation
        </div>

        <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryStat label="Agent" value={evaluation.agentName || "—"} />
            <SummaryStat
              label="AI Recommended Score"
              value={`${summary.aiRecommendedScore} / ${summary.totalPossiblePoints}`}
            />
            <SummaryStat
              label="Status"
              value={approved ? "Approved" : "Awaiting Supervisor Review"}
              highlight={!approved}
            />
            <SummaryStat
              label="AI-Scored / Needs Review"
              value={`${summary.aiScoredCount} / ${summary.humanReviewCount}`}
            />
          </div>
        </header>

        {CATEGORY_ORDER.map((category) => {
          const categoryCriteria = criteria.filter((c) => c.category === category);
          if (categoryCriteria.length === 0) return null;
          return (
            <CategorySection
              key={category}
              category={category}
              criteria={categoryCriteria}
              onChangeCriterion={updateCriterion}
            />
          );
        })}

        <CoachingSummary
          summary={evaluation.coachingSummary}
          fcr={evaluation.firstContactResolution}
          fcrConfirmed={fcrConfirmed}
          onToggleFcrConfirmed={setFcrConfirmed}
        />

        <SupervisorReview
          comments={comments}
          onCommentsChange={setComments}
          finalScore={finalScore}
          totalPossible={summary.totalPossiblePoints}
          reviewChecked={reviewChecked}
          onReviewCheckedChange={setReviewChecked}
          canApprove={canApprove}
          blockedReasons={blockedReasons}
          approved={approved}
          approvedAt={approvedAt}
          onApprove={handleApprove}
        />

        <div className="pb-6 text-center">
          <Link href="/" className="text-sm text-indigo-600 underline">
            ← Start a new evaluation
          </Link>
        </div>
      </div>
    </main>
  );
}

function SummaryStat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${highlight ? "text-amber-700" : "text-slate-900"}`}>
        {value}
      </p>
    </div>
  );
}
