import type { CriterionId, ScorecardCategory } from "@/lib/scorecard";

/** Status of a single criterion after governance rules have been applied. */
export type CriterionStatus =
  | "ai_evaluated" // Claude scored it with supporting evidence.
  | "insufficient_evidence" // Claude could not find enough evidence in the transcript.
  | "manual_required"; // Always manual (e.g. Salesforce, or audio-only judgment with no transcript evidence).

export interface CriterionResult {
  id: CriterionId;
  category: ScorecardCategory;
  name: string;
  maxPoints: number;
  manualOnly: boolean;
  status: CriterionStatus;
  /** AI-recommended points: either 0 (not met) or maxPoints (met) — all-or-nothing, no partial credit. Null when manual/insufficient evidence. */
  recommendedPoints: number | null;
  explanation: string;
  evidence: string;
  /** Supervisor-editable fields, filled in on Page 2. Also all-or-nothing: 0, maxPoints, or null (not yet reviewed). */
  supervisorPoints: number | null;
  supervisorOverrideReason: string;
  supervisorReviewed: boolean;
}

export interface FirstContactResolution {
  recommendation: "likely_resolved" | "likely_not_resolved" | "unable_to_determine";
  explanation: string;
  evidence: string;
  supervisorConfirmed: boolean;
}

export interface CoachingSummary {
  strengths: string[];
  opportunities: string[];
  processImprovementOpportunity: string | null;
}

export interface EvaluationResult {
  agentName: string;
  transcript: string;
  generatedAt: string;
  criteria: CriterionResult[];
  firstContactResolution: FirstContactResolution;
  coachingSummary: CoachingSummary;
}

export interface SupervisorReviewState {
  comments: string;
  finalScore: number | null;
  reviewCheckboxChecked: boolean;
  approved: boolean;
  approvedAt: string | null;
}
