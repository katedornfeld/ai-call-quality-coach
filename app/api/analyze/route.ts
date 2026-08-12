import { NextRequest } from "next/server";
import { analyzeTranscript } from "@/lib/anthropic";
import { buildEvaluationResult } from "@/lib/governance";

// Analysis runs 30-100+ seconds. Request the max Vercel allows for this
// route so the platform doesn't kill the function mid-stream; on the free
// Hobby plan this is still capped lower than our longest observed runs
// (up to ~112s) — see the deploy notes for the real fix (Pro plan, or
// lower `effort` in lib/anthropic.ts).
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  let body: { agentName?: string; transcript?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const agentName = (body.agentName || "").trim();
  const transcript = (body.transcript || "").trim();

  if (!transcript) {
    return Response.json({ error: "Call transcript is required." }, { status: 400 });
  }

  if (transcript.length < 40) {
    return Response.json(
      { error: "Transcript is too short to evaluate meaningfully. Paste the full call transcript." },
      { status: 400 }
    );
  }

  // Streamed as Server-Sent Events so the client can show live progress
  // instead of a blank multi-minute wait. Each event is one line of JSON:
  //   {"type":"progress", criteriaSeen, totalScoreable}
  //   {"type":"done", evaluation}
  //   {"type":"error", message}
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(event: object) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }

      try {
        const raw = await analyzeTranscript(agentName, transcript, (progress) => {
          send({ type: "progress", ...progress });
        });
        const evaluation = buildEvaluationResult(agentName, transcript, raw);
        send({ type: "done", evaluation });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error analyzing transcript.";
        console.error("Analyze error:", err);
        send({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
