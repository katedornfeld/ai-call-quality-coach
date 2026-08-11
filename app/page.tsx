"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { EvaluationResult } from "@/types/evaluation";

export default function NewEvaluationPage() {
  const router = useRouter();
  const [agentName, setAgentName] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!transcript.trim()) {
      setError("Please paste a call transcript before analyzing.");
      return;
    }

    setLoading(true);
    setProgressText("Starting analysis…");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentName, transcript }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong analyzing the call.");
      }
      if (!res.body) {
        throw new Error("No response stream received.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let evaluation: EvaluationResult | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;

          let event: { type: string; [key: string]: unknown };
          try {
            event = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }

          if (event.type === "progress") {
            setProgressText(`Evaluating criteria… ${event.criteriaSeen} of ${event.totalScoreable}`);
          } else if (event.type === "done") {
            evaluation = event.evaluation as EvaluationResult;
          } else if (event.type === "error") {
            throw new Error(typeof event.message === "string" ? event.message : "Analysis failed.");
          }
        }
      }

      if (!evaluation) {
        throw new Error("Analysis did not complete. Please try again.");
      }

      sessionStorage.setItem("aicqc:evaluation", JSON.stringify(evaluation));
      router.push("/results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
      setLoading(false);
    }
  }

  return (
    <main className="flex-1 flex justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-3xl">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI Call Quality Coach</h1>
          <p className="mt-3 text-slate-600 leading-relaxed">
            Paste a customer support call transcript below. Claude will recommend scores against
            the standard 100-point quality scorecard, cite transcript evidence for every
            recommendation, and flag any criteria that require manual supervisor review — including
            Salesforce documentation, which this tool cannot see.
          </p>
          <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong className="font-semibold">This is a decision-support tool, not an autonomous
            evaluator.</strong>{" "}
            Every AI recommendation must be reviewed and approved by a supervisor before it becomes
            an official evaluation, and the AI can never make disciplinary recommendations or
            finalize a score on its own.
          </div>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label htmlFor="agentName" className="block text-sm font-medium text-slate-700">
              Agent name / ID
            </label>
            <input
              id="agentName"
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              placeholder="e.g. Jordan Rivera (EMP-4821)"
              className="mt-1.5 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="transcript" className="block text-sm font-medium text-slate-700">
              Call transcript
            </label>
            <textarea
              id="transcript"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={16}
              placeholder="Paste the full call transcript here..."
              className="mt-1.5 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              required
            />
            <p className="mt-1.5 text-xs text-slate-500">
              {transcript.trim().length.toLocaleString()} characters
            </p>
          </div>

          {error && (
            <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Analyzing…" : "Analyze Call"}
            </button>
            {loading && <span className="text-sm text-slate-500">{progressText}</span>}
          </div>
        </form>
      </div>
    </main>
  );
}
