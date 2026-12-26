import type { Action, RunInput } from "./actions";
import type { ActionResponse, Answer, AppState, AskResult, AuditEntry, MapResult, Role, Step, VerifyResult } from "./types";

const OFFLINE = "The server did not answer. Check your connection and try again.";
export async function act(role: Role, action: Action): Promise<ActionResponse> {
  try {
    const res = await fetch("/api/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role, action }) });
    return (await res.json()) as ActionResponse;
  } catch { return { ok: false, error: OFFLINE }; }
}
export type RunResults = { map: MapResult[]; draft: Answer[]; ask: AskResult };
export type RunResponse<K extends keyof RunResults> = { ok: true; result: RunResults[K]; state: AppState } | { ok: false; error: string };
/** Streams each agent step to onStep, then resolves with the final result. */
export async function run<K extends keyof RunResults>(input: Extract<RunInput, { kind: K }>, onStep?: (s: Step) => void): Promise<RunResponse<K>> {
  try {
    const res = await fetch("/api/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
    if (!res.body) return { ok: false, error: OFFLINE };
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = "", out: RunResponse<K> = { ok: false, error: OFFLINE };
    for (;;) {
      const { done, value } = await reader.read();
      buf += done ? "\n" : dec.decode(value, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const m = JSON.parse(line);
        if (m.type === "step") onStep?.(m.step);
        else if (m.type === "result") out = { ok: true, result: m.result, state: m.state };
        else if (m.error) out = { ok: false, error: m.error };
      }
      if (done) return out;
    }
  } catch { return { ok: false, error: OFFLINE }; }
}
/** GET /api/audit = the sandbox log. POST /api/audit {op} = verify the real chain, or verify an altered copy. */
export async function getAudit(): Promise<AuditEntry[]> { const r = await fetch("/api/audit"); return r.ok ? (await r.json()).entries : []; }
export async function checkAudit(op: "verify" | "tamper"): Promise<{ result: VerifyResult; entries: AuditEntry[] } | { error: string }> {
  try { return await (await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op }) })).json(); } catch { return { error: OFFLINE }; }
}
