// Canonical 100-point call quality scorecard definition.
// This is the single source of truth for governance: which criteria are
// manual-only and how many points each is worth. The API route and UI
// both read from here so the rules can't drift between what the model is
// told and what the app enforces. Every criterion is scored all-or-nothing
// (full points or zero) — there is no partial credit.

export type CriterionId =
  | "opening_branded"
  | "opening_identified"
  | "opening_demographics"
  | "resolution_clarifying_questions"
  | "resolution_correct_action"
  | "resolution_opportunity_taken"
  | "handling_hold_procedure"
  | "handling_transfer_appropriate"
  | "handling_warm_transfer"
  | "doc_salesforce_contact"
  | "doc_salesforce_case_created"
  | "doc_salesforce_case_fields"
  | "closing_issue_resolved"
  | "closing_commitments_reviewed"
  | "closing_additional_needs"
  | "closing_positive_statement"
  | "soft_grammar"
  | "soft_clarity"
  | "soft_positive_phrasing"
  | "soft_no_interrupting"
  | "soft_time_effective"
  | "soft_tone"
  | "soft_no_dead_air"
  | "soft_active_listening"
  | "soft_confidence"
  | "soft_empathy"
  | "soft_urgency";

export type ScorecardCategory =
  | "PROCESS KNOWLEDGE – OPENING"
  | "PROCESS KNOWLEDGE – RESOLUTION"
  | "CALL HANDLING"
  | "DOCUMENTATION"
  | "CLOSING"
  | "SOFT SKILLS";

export interface CriterionDefinition {
  id: CriterionId;
  category: ScorecardCategory;
  name: string;
  maxPoints: number;
  expectedBehavior: string;
  /** Never scored by AI — always requires supervisor entry (e.g. Salesforce, which the app has no access to). */
  manualOnly: boolean;
  /**
   * Criteria where a plain text transcript cannot reliably establish the
   * judgment (vocal tone, overlapping speech, dead air, clarity of speech)
   * unless the transcript itself contains explicit timestamp/audio markers.
   * These default to manual review unless the model finds explicit evidence.
   */
  requiresAudioEvidence: boolean;
}

export const SCORECARD: CriterionDefinition[] = [
  // PROCESS KNOWLEDGE – OPENING (10 points)
  {
    id: "opening_branded",
    category: "PROCESS KNOWLEDGE – OPENING",
    name: "Interaction branded?",
    maxPoints: 3,
    expectedBehavior: 'Agent says a branded greeting, e.g. "Thank you for calling 3M."',
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "opening_identified",
    category: "PROCESS KNOWLEDGE – OPENING",
    name: "Agent identified themselves?",
    maxPoints: 4,
    expectedBehavior: "Agent provides their name and offers assistance.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "opening_demographics",
    category: "PROCESS KNOWLEDGE – OPENING",
    name: "Verified demographics?",
    maxPoints: 3,
    expectedBehavior: "Obtain caller first name, last name, company name, and location.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },

  // PROCESS KNOWLEDGE – RESOLUTION (13 points)
  {
    id: "resolution_clarifying_questions",
    category: "PROCESS KNOWLEDGE – RESOLUTION",
    name: "Clarifying questions?",
    maxPoints: 3,
    expectedBehavior: "Ask for additional details needed to determine appropriate action/response.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "resolution_correct_action",
    category: "PROCESS KNOWLEDGE – RESOLUTION",
    name: "Correct information/action?",
    maxPoints: 9,
    expectedBehavior: "Provided accurate information and took appropriate action to resolve the issue.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "resolution_opportunity_taken",
    category: "PROCESS KNOWLEDGE – RESOLUTION",
    name: "Opportunity taken?",
    maxPoints: 1,
    expectedBehavior: "Informed caller of relevant programs, policies, processes, or helpful options when appropriate.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },

  // CALL HANDLING (9 points)
  {
    id: "handling_hold_procedure",
    category: "CALL HANDLING",
    name: "Hold procedure followed?",
    maxPoints: 3,
    expectedBehavior:
      "Ask permission, provide reason, thank caller for holding, address caller by name, and check in during extended holds.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "handling_transfer_appropriate",
    category: "CALL HANDLING",
    name: "Transfer appropriate?",
    maxPoints: 3,
    expectedBehavior: "Determine whether the agent had the ability to assist before transferring.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "handling_warm_transfer",
    category: "CALL HANDLING",
    name: "Warm transfer/details provided?",
    maxPoints: 3,
    expectedBehavior: "Agent provides caller details to the receiving agent.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },

  // DOCUMENTATION (16 points) — Salesforce access does not exist in this app.
  {
    id: "doc_salesforce_contact",
    category: "DOCUMENTATION",
    name: "Salesforce contact details accurate?",
    maxPoints: 4,
    expectedBehavior: "Requires direct Salesforce access to verify. Always manual.",
    manualOnly: true,
    requiresAudioEvidence: false,
  },
  {
    id: "doc_salesforce_case_created",
    category: "DOCUMENTATION",
    name: "Salesforce case created?",
    maxPoints: 6,
    expectedBehavior: "Requires direct Salesforce access to verify. Always manual.",
    manualOnly: true,
    requiresAudioEvidence: false,
  },
  {
    id: "doc_salesforce_case_fields",
    category: "DOCUMENTATION",
    name: "Salesforce case fields accurately completed?",
    maxPoints: 6,
    expectedBehavior: "Requires direct Salesforce access to verify. Always manual.",
    manualOnly: true,
    requiresAudioEvidence: false,
  },

  // CLOSING (19 points)
  {
    id: "closing_issue_resolved",
    category: "CLOSING",
    name: "Issue addressed/resolved?",
    maxPoints: 8,
    expectedBehavior: "The caller's issue was addressed and resolved.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "closing_commitments_reviewed",
    category: "CLOSING",
    name: "Commitments reviewed?",
    maxPoints: 3,
    expectedBehavior: "Agent reviewed any commitments made during the call.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "closing_additional_needs",
    category: "CLOSING",
    name: "Agent asked about additional needs?",
    maxPoints: 4,
    expectedBehavior: 'Agent asked "is there anything else I can help you with?" or equivalent.',
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "closing_positive_statement",
    category: "CLOSING",
    name: "Positive closing statement?",
    maxPoints: 4,
    expectedBehavior: "Agent closed the call with a positive statement.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },

  // SOFT SKILLS (33 points)
  {
    id: "soft_grammar",
    category: "SOFT SKILLS",
    name: "Proper grammar used?",
    maxPoints: 3,
    expectedBehavior: "Agent used proper grammar throughout the call.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "soft_clarity",
    category: "SOFT SKILLS",
    name: "Spoke clearly?",
    maxPoints: 3,
    expectedBehavior: "Agent spoke clearly and was easy to understand.",
    manualOnly: false,
    requiresAudioEvidence: true,
  },
  {
    id: "soft_positive_phrasing",
    category: "SOFT SKILLS",
    name: "Positive/affirmative phrasing?",
    maxPoints: 3,
    expectedBehavior: "Agent used positive/affirmative phrasing rather than negative framing.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "soft_no_interrupting",
    category: "SOFT SKILLS",
    name: "Did not interrupt/talk over customer?",
    maxPoints: 3,
    expectedBehavior: "Agent did not interrupt or talk over the customer.",
    manualOnly: false,
    requiresAudioEvidence: true,
  },
  {
    id: "soft_time_effective",
    category: "SOFT SKILLS",
    name: "Time used effectively?",
    maxPoints: 3,
    expectedBehavior: "Agent used call time efficiently without unnecessary delays.",
    manualOnly: false,
    // Judging "no unnecessary delays" requires knowing actual elapsed time /
    // pacing, which plain transcript text can't reliably convey.
    requiresAudioEvidence: true,
  },
  {
    id: "soft_tone",
    category: "SOFT SKILLS",
    name: "Appropriate tone?",
    maxPoints: 3,
    expectedBehavior: "Agent maintained an appropriate vocal tone throughout the call.",
    manualOnly: false,
    requiresAudioEvidence: true,
  },
  {
    id: "soft_no_dead_air",
    category: "SOFT SKILLS",
    name: "Avoided dead air?",
    maxPoints: 3,
    expectedBehavior: "Agent avoided prolonged silence/dead air on the call.",
    manualOnly: false,
    requiresAudioEvidence: true,
  },
  {
    id: "soft_active_listening",
    category: "SOFT SKILLS",
    name: "Actively listened?",
    maxPoints: 3,
    expectedBehavior: "Agent demonstrated active listening (e.g. paraphrasing, relevant follow-up).",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "soft_confidence",
    category: "SOFT SKILLS",
    name: "Agent remained confident?",
    maxPoints: 3,
    expectedBehavior: "Agent projected confidence throughout the call.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "soft_empathy",
    category: "SOFT SKILLS",
    name: "Expressed empathy as appropriate?",
    maxPoints: 3,
    expectedBehavior: "Agent expressed empathy where appropriate.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
  {
    id: "soft_urgency",
    category: "SOFT SKILLS",
    name: "Sense of urgency demonstrated as appropriate?",
    maxPoints: 3,
    expectedBehavior: "Agent demonstrated a sense of urgency where appropriate.",
    manualOnly: false,
    requiresAudioEvidence: false,
  },
];

export const TOTAL_POSSIBLE_POINTS = SCORECARD.reduce((sum, c) => sum + c.maxPoints, 0);

export const CATEGORY_ORDER: ScorecardCategory[] = [
  "PROCESS KNOWLEDGE – OPENING",
  "PROCESS KNOWLEDGE – RESOLUTION",
  "CALL HANDLING",
  "DOCUMENTATION",
  "CLOSING",
  "SOFT SKILLS",
];

export function criteriaByCategory(category: ScorecardCategory): CriterionDefinition[] {
  return SCORECARD.filter((c) => c.category === category);
}

export function getCriterion(id: CriterionId): CriterionDefinition {
  const found = SCORECARD.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown criterion id: ${id}`);
  return found;
}
