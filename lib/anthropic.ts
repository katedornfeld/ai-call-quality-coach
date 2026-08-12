import Anthropic from "@anthropic-ai/sdk";
import { SCORECARD, type CriterionId } from "@/lib/scorecard";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to .env.local before analyzing a call."
      );
    }
    client = new Anthropic();
  }
  return client;
}

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5";

/** Only criteria the AI is ever allowed to score. Manual-only criteria (Salesforce) are excluded entirely. */
const SCOREABLE_CRITERIA = SCORECARD.filter((c) => !c.manualOnly);

export type RawCriterionStatus = "ai_evaluated" | "insufficient_evidence" | "manual_required";

export interface RawCriterionOutput {
  id: CriterionId;
  status: RawCriterionStatus;
  recommended_points: number | null;
  explanation: string;
  evidence: string;
}

export interface RawModelOutput {
  criteria: RawCriterionOutput[];
  first_contact_resolution: {
    recommendation: "likely_resolved" | "likely_not_resolved" | "unable_to_determine";
    explanation: string;
    evidence: string;
  };
  coaching_summary: {
    strengths: string[];
    opportunities: string[];
    process_improvement_opportunity: string | null;
  };
}

function buildJsonSchema() {
  const scoreableIds = SCOREABLE_CRITERIA.map((c) => c.id);
  return {
    type: "object" as const,
    properties: {
      criteria: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", enum: scoreableIds },
            status: {
              type: "string",
              enum: ["ai_evaluated", "insufficient_evidence", "manual_required"],
            },
            recommended_points: {
              type: ["integer", "null"],
              description:
                "This criterion's full max-point value if it was clearly met, 0 if it was clearly not met, or null if status is not ai_evaluated. Never a partial value — every criterion is all-or-nothing.",
            },
            explanation: { type: "string" },
            evidence: {
              type: "string",
              description:
                "Direct quote(s) from the transcript supporting the recommendation. Empty string if status is manual_required or insufficient_evidence.",
            },
          },
          required: ["id", "status", "recommended_points", "explanation", "evidence"],
          additionalProperties: false,
        },
      },
      first_contact_resolution: {
        type: "object",
        properties: {
          recommendation: {
            type: "string",
            enum: ["likely_resolved", "likely_not_resolved", "unable_to_determine"],
          },
          explanation: { type: "string" },
          evidence: { type: "string" },
        },
        required: ["recommendation", "explanation", "evidence"],
        additionalProperties: false,
      },
      coaching_summary: {
        type: "object",
        properties: {
          strengths: {
            type: "array",
            items: { type: "string" },
            description: "2 to 3 concrete strengths grounded in the transcript.",
          },
          opportunities: {
            type: "array",
            items: { type: "string" },
            description: "2 to 3 concrete coaching opportunities grounded in the transcript.",
          },
          process_improvement_opportunity: { type: ["string", "null"] },
        },
        required: ["strengths", "opportunities", "process_improvement_opportunity"],
        additionalProperties: false,
      },
    },
    required: ["criteria", "first_contact_resolution", "coaching_summary"],
    additionalProperties: false,
  };
}

function buildSystemPrompt(): string {
  const criteriaList = SCOREABLE_CRITERIA.map((c) => {
    const flags: string[] = [];
    if (c.requiresAudioEvidence)
      flags.push(
        "timing/audio-dependent — a plain transcript usually cannot establish this; use status manual_required unless the transcript contains explicit, reliable timestamp or audio-derived evidence that directly supports the judgment"
      );
    return `- id: "${c.id}" | ${c.name} (${c.maxPoints} pts) — ${c.expectedBehavior}${
      flags.length ? " [" + flags.join("; ") + "]" : ""
    }`;
  }).join("\n");

  return `You are an assistance tool for a supervisor evaluating a customer support call transcript against a fixed quality scorecard. You produce RECOMMENDATIONS ONLY. You are never the final evaluator, and your output must be labeled and treated as a recommendation requiring human review.

MANDATORY RULES (violating any of these makes your output unusable):

1. Every criterion is scored ALL-OR-NOTHING. When status is "ai_evaluated", recommended_points must be either 0 (the required behavior did not happen / was not met) or exactly the criterion's listed max-point value (the required behavior clearly happened / was met). Never output a partial value — judge whether the behavior occurred sufficiently, not how well it was executed on a sliding scale.
2. Score a criterion ("ai_evaluated") ONLY when the transcript contains clear, specific evidence for your determination, whether met or not met. Quote that evidence verbatim (or closely paraphrase a short excerpt) in the "evidence" field.
3. NEVER invent, assume, or infer behavior that is not present in the transcript. If the transcript is silent on a criterion, do not guess.
4. When evidence is insufficient to make a call, set status to "insufficient_evidence", recommended_points to null, and explain what evidence is missing.
5. Some criteria are timing/audio-dependent (marked below): silence/dead-air duration, speaking speed or pace, interruptions/talking over or overlapping speech, vocal tone, and vocal clarity are examples of characteristics a plain text transcript CANNOT reliably establish — dialogue text alone tells you what was said, not how quickly, how loudly, or with what pauses. Never infer or estimate any of these from wording, sentence length, or how the conversation "reads." For these criteria, default to status "manual_required" with recommended_points null. Only use "ai_evaluated" for them if the transcript itself contains explicit, reliable timestamps or audio-derived annotations (e.g. "[HOLD - 45 seconds]", a timestamp like 00:02:13, or a note like "[overlapping speech]") that directly support the specific judgment — and quote that exact annotation in the evidence field. A transcript with no such annotations means every timing/audio-dependent criterion stays manual_required, with no exceptions.
6. Do not make any disciplinary, employment, or performance-management recommendations of any kind.
7. First Contact Resolution: you may recommend "likely_resolved", "likely_not_resolved", or "unable_to_determine" with evidence, but this is a non-binding recommendation the supervisor must verify.
8. Coaching summary: identify 2-3 concrete strengths and 2-3 concrete coaching opportunities grounded in the transcript, and note a customer-experience or internal-process improvement opportunity if one genuinely exists (otherwise use null — do not fabricate one). The strengths, opportunities, and process-improvement text must NEVER assert or imply anything about silence/dead-air duration, speaking speed or pace, interruptions/overlapping speech, vocal tone, or vocal clarity unless the transcript contains the same kind of explicit timestamp/audio annotation required in rule 5 — a plain transcript gives you content and structure, not timing or delivery, so do not write things like "the call moved efficiently with no wasted time" or "the agent spoke without interrupting" unless you can point to that annotation.

SCOREABLE CRITERIA (score ONLY these ids; do not invent ids; documentation/Salesforce criteria are intentionally excluded because this tool has no access to Salesforce):
${criteriaList}

Return your analysis as structured data matching the required schema exactly. Every criterion id listed above must appear exactly once in your "criteria" array.`;
}

export interface AnalyzeProgress {
  criteriaSeen: number;
  totalScoreable: number;
}

// Matches the "id" field of a criterion object as soon as it appears in the
// streamed JSON — restricted to our known ids so it can't false-match text
// pulled from the transcript into an evidence/explanation string.
const CRITERION_ID_PATTERN = new RegExp(
  `"id"\\s*:\\s*"(${SCOREABLE_CRITERIA.map((c) => c.id).join("|")})"`,
  "g"
);

function countDistinctCriteriaSeen(accumulatedText: string): number {
  const seen = new Set<string>();
  for (const match of accumulatedText.matchAll(CRITERION_ID_PATTERN)) {
    seen.add(match[1]);
  }
  return seen.size;
}

export async function analyzeTranscript(
  agentName: string,
  transcript: string,
  onProgress?: (progress: AnalyzeProgress) => void
): Promise<RawModelOutput> {
  const anthropic = getClient();
  const totalScoreable = SCOREABLE_CRITERIA.length;

  const stream = anthropic.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    output_config: {
      effort: "high",
      format: {
        type: "json_schema",
        schema: buildJsonSchema(),
      },
    },
    system: buildSystemPrompt(),
    messages: [
      {
        role: "user",
        content: `Agent name/ID: ${agentName || "(not provided)"}\n\nCall transcript:\n"""\n${transcript}\n"""\n\nEvaluate this transcript against the scorecard criteria you were given.`,
      },
    ],
  });

  if (onProgress) {
    let accumulated = "";
    let lastCount = 0;
    stream.on("text", (delta) => {
      accumulated += delta;
      const count = countDistinctCriteriaSeen(accumulated);
      if (count !== lastCount) {
        lastCount = count;
        onProgress({ criteriaSeen: count, totalScoreable });
      }
    });
  }

  const response = await stream.finalMessage();

  if (response.stop_reason === "refusal") {
    throw new Error(
      "Claude declined to process this request (safety refusal). Try again, or review the transcript for sensitive content."
    );
  }

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Claude did not return a text response.");
  }

  let parsed: RawModelOutput;
  try {
    parsed = JSON.parse(textBlock.text);
  } catch {
    throw new Error("Claude's response was not valid JSON.");
  }

  return parsed;
}
