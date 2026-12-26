import { RunSchema } from "@/lib/actions";
import { LIMITS } from "@/lib/agents";
import { keywordControls, kindOf, showsFailure } from "@/lib/ai/local";
import { runAsk, runDraft, runMap } from "@/lib/ai/engine";
import { addRun } from "@/lib/db/actions";
import { allow, fail, ipOf, readBody } from "@/lib/db/http";
import { loadRaw, mutate, Refused, sandboxId, viewState } from "@/lib/db/store";
import type { Answer, AppState, MapResult, RawState } from "@/lib/types";
export const maxDuration = 60;

function saveAnswers(raw: RawState, answers: Answer[]) {
  raw.answers = answers;
  const ids = new Set(answers.map((a) => `AP-${a.id}`));
  raw.approvals = raw.approvals.filter((a) => !ids.has(a.id)).concat(answers.map((a) => ({
    id: `AP-${a.id}`, kind: "answer" as const, ref: a.id, title: `Send answer to question ${a.id.slice(1)}: ${raw.questions.find((q) => q.id === a.id)?.text ?? ""}`,
    detail: `Draft says ${a.value}. ${a.text}`, status: "pending" as const, reason: null, decidedAt: null, by: null,
  })));
}
function saveEvidence(raw: RawState, results: MapResult[]) {
  for (const [i, r] of results.entries()) {
    // the keyword rules must agree with the model before pasted text can count
    const direct = keywordControls(r.text).filter((c) => r.controls.includes(c));
    if (!["valid", "expiring", "expired", "shows failure"].includes(r.status) || !direct.length) continue;
    if (raw.evidence.filter((e) => e.id.startsWith("U-")).length >= 20) throw new Refused("This demo holds up to 20 pasted records. Reset the demo to add more.", 409);
    raw.evidence.push({ id: `U-${Date.now().toString(36)}${i}`, title: "Pasted record", source: "Pasted by you", kind: kindOf(r.text), text: r.text, date: r.date, controls: direct, shows_failure: showsFailure(r.text), synthetic: false });
  }
}

export async function POST(req: Request) {
  try {
    const sandbox = await sandboxId();
    const parsed = RunSchema.safeParse(await readBody(req, sandbox));
    if (!parsed.success) throw new Refused("Check the input: use between 3 and 1,500 characters per snippet, or 500 for a question.");
    const input = parsed.data, { raw, saved } = await loadRaw(sandbox), state = viewState(raw, saved), s = state.settings[0];
    const recent = raw.runs.filter((r) => r.engine === "Live model" && Date.parse(r.at) > Date.now() - 3_600_000).length;
    const wanted = !s.localOnly && (input.kind === "draft" ? s.drafterLive : s.readerLive);
    const live = wanted && saved && recent < LIMITS.liveRunsPerHour && allow(`live:${ipOf(req)}`, 30, 3_600_000);
    const limitNote = wanted && !live ? "The hourly limit for live runs is reached, so the local engine answered." : null;
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctl) {
        const send = (o: unknown) => { try { ctl.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { /* the visitor left */ } };
        try {
          const o = { live, onStep: (step: unknown) => send({ type: "step", step }) };
          const r = input.kind === "map" ? await runMap(state, input.snippets, o) : input.kind === "draft" ? await runDraft(state, o) : await runAsk(state, input.question, o);
          let next: AppState = state;
          if (saved) next = (await mutate((now) => {
            const run = addRun(now, { kind: input.kind, engine: r.engine, summary: r.summary, steps: r.steps, note: r.note ?? limitNote });
            if (input.kind === "draft") saveAnswers(now, r.result as Answer[]);
            if (input.kind === "map" && input.save) saveEvidence(now, r.result as MapResult[]);
            return { logs: [{ actor: `AI, ${r.engine}`, action: `ai_${input.kind}`, payload: `${run.id}: ${r.summary}` }], out: null };
          })).state;
          send({ type: "result", result: r.result, state: next });
        } catch (e) { send({ type: "error", error: e instanceof Refused ? e.message : "The run stopped. Try again." }); }
        ctl.close();
      },
    });
    return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
  } catch (e) { return fail(e); }
}
