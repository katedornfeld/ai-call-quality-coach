import { SCORECARD, getCriterion, type CriterionId, type CriterionDefinition } from "@/lib/scorecard";
import type { RawModelOutput } from "@/lib/anthropic";
import type { CriterionResult, EvaluationResult, CriterionStatus } from "@/types/evaluation";

/** All-or-nothing: round any stray value to whichever boundary (0 or max) it's closer to. */
function toAllOrNothing(points: number, maxPoints: number): number {
  return points >= maxPoints / 2 ? maxPoints : 0;
}

/**
 * Matches an explicit timestamp or audio-derived duration/annotation
 * (e.g. "45 seconds", "00:02:13", "[HOLD - 45 seconds]", "[overlapping speech]").
 * A plain transcript with no such marker cannot support a timing/audio claim,
 * so "evidence" must contain one before a timing/audio-dependent criterion is
 * trusted as ai_evaluated — quoting dialogue text alone is not enough.
 */
const TIMING_EVIDENCE_PATTERN =
  /\d{1,2}:\d{2}(:\d{2})?|\b\d+\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b|\[[^\]]*(hold|silence|pause|dead\s*air|overlap|interrupt|cross-?talk|delay)[^\]]*\]/i;

function hasReliableTimingEvidence(evidence: string): boolean {
  return TIMING_EVIDENCE_PATTERN.test(evidence);
}

/**
 * Applies the application's governance rules on top of whatever Claude
 * returned. This is the enforcement layer: even if the model ignores its
 * instructions, the criteria below cannot be scored, and every score is
 * forced to all-or-nothing (full points or zero). Nothing here can be
 * bypassed by prompt content in the transcript.
 */
export function buildEvaluationResult(
  agentName: string,
  transcript: string,
  raw: RawModelOutput
): EvaluationResult {
  const rawById = new Map(raw.criteria.map((c) => [c.id, c]));

  const criteria: CriterionResult[] = SCORECARD.map((def) => {
    // Rule: manual-only criteria (Salesforce) are never scored by AI, full stop.
    if (def.manualOnly) {
      return {
        id: def.id,
        category: def.category,
        name: def.name,
        maxPoints: def.maxPoints,
        manualOnly: true,
        status: "manual_required" as CriterionStatus,
        recommendedPoints: null,
        explanation:
          "This application does not have access to Salesforce. This criterion must always be scored by the supervisor.",
        evidence: "",
        supervisorPoints: null,
        supervisorOverrideReason: "",
        supervisorReviewed: false,
      };
    }

    const rawResult = rawById.get(def.id);

    if (!rawResult) {
      // Model failed to return this criterion — never silently skip it.
      return {
        id: def.id,
        category: def.category,
        name: def.name,
        maxPoints: def.maxPoints,
        manualOnly: false,
        status: "insufficient_evidence" as CriterionStatus,
        recommendedPoints: null,
        explanation: "The AI did not return a recommendation for this criterion. Supervisor review required.",
        evidence: "",
        supervisorPoints: null,
        supervisorOverrideReason: "",
        supervisorReviewed: false,
      };
    }

    let status: CriterionStatus = rawResult.status;
    let recommendedPoints = rawResult.recommended_points;
    let explanation = rawResult.explanation || "";
    let evidence = rawResult.evidence || "";

    // Rule: timing/audio-dependent criteria (silence/dead-air duration, speaking
    // pace, interruptions/overlapping speech, tone, clarity) require an actual
    // timestamp or audio-derived annotation in the quoted evidence — not just any
    // non-empty quote, since dialogue text alone can't establish timing. If the
    // model claims ai_evaluated without that kind of evidence, don't trust the
    // claim; fall back to manual review instead.
    if (def.requiresAudioEvidence && status === "ai_evaluated" && !hasReliableTimingEvidence(evidence)) {
      status = "manual_required";
      recommendedPoints = null;
      explanation =
        "A plain transcript cannot reliably establish this without an explicit timestamp or audio-derived annotation, and none was found. Supervisor review required.";
      evidence = "";
    }

    // Rule: an ai_evaluated status requires a numeric recommendation. If missing, don't fabricate one.
    if (status === "ai_evaluated" && recommendedPoints === null) {
      status = "insufficient_evidence";
    }

    // Rule: every score is all-or-nothing — no partial credit, regardless of what the model returned.
    if (typeof recommendedPoints === "number") {
      recommendedPoints = toAllOrNothing(recommendedPoints, def.maxPoints);
    }

    return {
      id: def.id,
      category: def.category,
      name: def.name,
      maxPoints: def.maxPoints,
      manualOnly: false,
      status,
      recommendedPoints,
      explanation,
      evidence,
      supervisorPoints: null,
      supervisorOverrideReason: "",
      supervisorReviewed: false,
    };
  });

  return {
    agentName,
    transcript,
    generatedAt: new Date().toISOString(),
    criteria,
    firstContactResolution: {
      recommendation: raw.first_contact_resolution?.recommendation ?? "unable_to_determine",
      explanation: raw.first_contact_resolution?.explanation ?? "",
      evidence: raw.first_contact_resolution?.evidence ?? "",
      supervisorConfirmed: false,
    },
    coachingSummary: {
      strengths: raw.coaching_summary?.strengths ?? [],
      opportunities: raw.coaching_summary?.opportunities ?? [],
      processImprovementOpportunity: raw.coaching_summary?.process_improvement_opportunity ?? null,
    },
  };
}

export interface EvaluationSummary {
  aiRecommendedScore: number;
  totalPossiblePoints: number;
  aiScoredCount: number;
  humanReviewCount: number;
}

export function summarize(criteria: CriterionResult[]): EvaluationSummary {
  let aiRecommendedScore = 0;
  let aiScoredCount = 0;
  let humanReviewCount = 0;
  let totalPossiblePoints = 0;

  for (const c of criteria) {
    totalPossiblePoints += c.maxPoints;
    if (c.status === "ai_evaluated") {
      aiScoredCount += 1;
      aiRecommendedScore += c.recommendedPoints ?? 0;
    } else {
      humanReviewCount += 1;
    }
  }

  return { aiRecommendedScore, totalPossiblePoints, aiScoredCount, humanReviewCount };
}

/** All criteria requiring manual attention (manual-only or insufficient evidence) must have a supervisor entry before final approval. */
export function allRequiredManualCriteriaReviewed(criteria: CriterionResult[]): boolean {
  return criteria.every((c) => {
    const needsManualAttention = c.manualOnly || c.status === "insufficient_evidence";
    if (!needsManualAttention) return true;
    return c.supervisorReviewed && c.supervisorPoints !== null;
  });
}

export function getCriterionDefinition(id: CriterionId): CriterionDefinition {
  return getCriterion(id);
}
