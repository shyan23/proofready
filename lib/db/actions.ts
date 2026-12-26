import "server-only";
import type { Action } from "../actions";
import { judgeCase } from "../ai/cases";
import { AS_OF, CASES } from "../seed";
import { answerValue, daysBetween, deriveState, fmtDate, isDate, maskSecrets } from "../rules";
import type { Approval, CaseResult, RawState, Role, Run } from "../types";
import { freshSeed, Refused, type Log } from "./store";

export const ACTOR: Record<Role, string> = { lead: "Maya, ops lead", owner: "CEO, owner", auditor: "Auditor", msp: "MSP" };
type Out = { case?: CaseResult; message?: string };
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export function addRun(raw: RawState, r: Omit<Run, "id" | "at">): Run {
  const run = { ...r, id: uid("RUN"), at: new Date().toISOString() };
  raw.runs.push(run);
  if (raw.runs.length > 40) raw.runs.splice(0, raw.runs.length - 40);
  return run;
}
const put = <T extends { id: string }>(list: T[], item: T) => { const i = list.findIndex((x) => x.id === item.id); if (i < 0) list.push(item); else list[i] = item; };
/** R9 again, at the moment of approval and of sending. */
function stillTrue(raw: RawState, questionId: string) {
  const s = deriveState(raw), a = raw.answers.find((x) => x.questionId === questionId)!;
  const now = answerValue(a.controls, (id) => s.controls.find((c) => c.id === id)?.status === "pass");
  if ((a.value === "Yes" && now !== "Yes") || (a.value === "Partial" && now === "No")) throw new Refused(`The evidence now supports only "${now}". Draft the answers again (R9).`, 409);
}
function rerank(raw: RawState, note: string) {
  const s = deriveState(raw), order = s.gaps.map((g) => `${g.title} ${g.priority}`).join(", ");
  addRun(raw, { kind: "automation", engine: "Code", summary: `Re-ranked ${s.gaps.length} gaps`, note, steps: [{ agent: "Prioritiser", input: `${s.gaps.length} failing controls, ${raw.deadlines.length} deadlines`, output: order || "No gaps", ruleIds: [...new Set(s.gaps.flatMap((g) => g.ruleIds))], confidence: null, ms: 1, engine: "Code" }] });
  return order;
}

/** Applies one checked action to the records in memory. The store saves the result and the log together. */
export function applyAction(raw: RawState, action: Action, role: Role): { logs: Log[]; out: Out } {
  const actor = ACTOR[role], at = new Date().toISOString();
  const done = (payload: string, out: Out = {}, name: string = action.type) => ({ logs: [{ actor, action: name, payload }], out: { message: payload, ...out } });
  const reason = "reason" in action ? maskSecrets(action.reason).text : "";
  const byId = (id: string) => { const a = raw.approvals.find((x) => x.id === id); if (!a) throw new Refused("That approval item does not exist.", 404); if (a.status !== "pending") throw new Refused(`That item was already ${a.status}.`, 409); return a; };
  const decide = (a: Approval, status: "approved" | "rejected") => put(raw.approvals, { ...a, status, reason, decidedAt: at, by: actor });

  switch (action.type) {
    case "reset": throw new Refused("Reset is handled by the store.");
    case "load_sample": {
      const live = raw.runs.filter((r) => r.engine === "Live model"), seed = freshSeed(); // live runs stay, so the hourly limit cannot be reset
      Object.assign(raw, seed, { runs: [...seed.runs, ...live], corrections: raw.corrections, settings: raw.settings });
      return done("Sample company loaded: Cedarleaf Clinic Software");
    }
    case "fix_gap": {
      const c = deriveState(raw).controls.find((x) => x.id === action.controlId);
      if (!c) throw new Refused("That control does not exist.", 404);
      if (c.status === "pass") throw new Refused(`${c.title} already passes.`, 409);
      if (c.via) throw new Refused(`${c.title} is proven through ${c.via}. Fix that control, or ask the owner to approve the crosswalk row (R10).`, 409);
      put(raw.evidence, { id: `FIX-${c.id}`, title: `Re-check: ${c.title}`, source: "Recorded by Maya", kind: "export", date: AS_OF, controls: [c.id], recheck: true, synthetic: true,
        text: c.id === "CC6.1" ? `MFA export ${AS_OF}: 64 accounts, all admins have MFA` : `Re-check ${AS_OF}: ${c.title.toLowerCase()} confirmed by a person` });
      return done(`${c.title} (${c.id}) marked as fixed with a new dated record`);
    }
    case "undo_fix": {
      const n = raw.evidence.length;
      raw.evidence = raw.evidence.filter((e) => e.id !== `FIX-${action.controlId}`);
      if (raw.evidence.length === n) throw new Refused("There is no fix to undo for that control.", 404);
      return done(`Fix for ${action.controlId} undone`);
    }
    case "decide": {
      const a = byId(action.approvalId);
      if (a.kind === "answer" && action.decision === "approved") stillTrue(raw, a.ref);
      decide(a, action.decision);
      if (a.kind === "crosswalk") raw.crosswalk = raw.crosswalk.map((x) => (x.id === a.ref ? { ...x, approved: action.decision === "approved" } : x));
      return done(`${a.title}: ${action.decision}. Reason: ${reason}`, {}, `${a.kind}_${action.decision}`);
    }
    case "downgrade": {
      const a = byId(action.approvalId), ans = a.kind === "answer" ? raw.answers.find((x) => x.questionId === a.ref) : undefined;
      if (!ans) throw new Refused("Only a questionnaire answer can be downgraded.");
      const rank = { Yes: 2, Partial: 1, No: 0, "Needs human answer": -1 };
      if (rank[action.to] >= rank[ans.value]) throw new Refused(`The answer is already "${ans.value}". A downgrade must lower it (R9).`);
      put(raw.answers, { ...ans, value: action.to, text: `${action.to === "No" ? "No." : "Partly."} Lowered by the owner: ${reason}` });
      decide(a, "approved");
      return done(`${a.title}: lowered from ${ans.value} to ${action.to}, then approved. Reason: ${reason}`, {}, "answer_downgraded");
    }
    case "send_answer": {
      const ans = raw.answers.find((x) => x.questionId === action.questionId), ok = raw.approvals.find((x) => x.kind === "answer" && x.ref === action.questionId);
      if (!ans) throw new Refused("Draft this answer first.", 404);
      if (ok?.status !== "approved") throw new Refused("Locked. The owner has not approved this answer.", 403);
      if (ans.value === "Needs human answer") throw new Refused("A person must write this answer before it can be sent.", 409);
      if (ans.sent) throw new Refused("This answer was already sent.", 409);
      stillTrue(raw, action.questionId);
      put(raw.answers, { ...ans, sent: true });
      return done(`Answer ${ans.id} marked as sent to the hospital (synthetic, nothing leaves this demo)`);
    }
    case "contest":
      put(raw.approvals, { id: `AP-C-${action.ref}`.slice(0, 60), kind: "override", ref: action.ref, title: `Contested result: ${action.ref}`, detail: reason, status: "pending", reason: null, decidedAt: null, by: null });
      return done(`Result ${action.ref} contested. Reason: ${reason}`);
    case "run_case": {
      const res = judgeCase(action.caseId, raw.corrections);
      addRun(raw, { kind: "case", engine: "Local engine", summary: `${action.caseId}: ${res.result}`, note: res.changedBy ? `Changed by correction ${res.changedBy.id}` : null, steps: [{ agent: "Validator", input: res.text, output: res.result, ruleIds: res.ruleIds, confidence: res.confidence, ms: 1, engine: "Code" }] });
      return done(`${action.caseId} judged ${res.result}. ${res.reason}`, { case: res });
    }
    case "override_case": {
      const before = judgeCase(action.caseId, []);
      if (action.to === before.baseResult) throw new Refused(`The result is already ${before.baseResult}. Choose the other one.`);
      const id = `C${1 + Math.max(0, ...raw.corrections.map((c) => Number(c.id.slice(1)) || 0))}`;
      raw.approvals.push({ id: `AP-O-${id}-${Date.now().toString(36)}`, kind: "override", ref: action.caseId, title: `Override ${action.caseId} to ${action.to}`, detail: before.text, status: "approved", reason, decidedAt: at, by: actor });
      raw.corrections.push({ id, caseId: action.caseId, features: CASES.find((c) => c.id === action.caseId)!.features, from: before.baseResult, to: action.to, reason, at });
      return done(`Correction ${id}: ${action.caseId} changed from ${before.baseResult} to ${action.to}. Reason: ${reason}`, { case: judgeCase(action.caseId, raw.corrections) });
    }
    case "delete_correction":
      if (!raw.corrections.some((c) => c.id === action.id)) throw new Refused("That correction does not exist.", 404);
      raw.corrections = raw.corrections.filter((c) => c.id !== action.id);
      return done(`Correction ${action.id} deleted`);
    case "update_settings": {
      const { type: _type, ...change } = action; void _type;
      raw.settings = [{ ...raw.settings[0], ...Object.fromEntries(Object.entries(change).filter(([, v]) => v !== undefined)) }];
      return done(`Settings changed: ${Object.entries(change).map(([k, v]) => `${k} = ${v}`).join(", ")}`);
    }
    case "change_scope": {
      const f = raw.frameworks.find((x) => x.id === action.frameworkId)!;
      if (action.inScope && !raw.controls.some((c) => c.framework === f.id)) throw new Refused(`This demo holds crosswalk rows for ${f.name}, but not its full control list, so it cannot be scored.`, 409);
      raw.approvals.push({ id: uid("AP-S"), kind: "scope", ref: f.id, title: `${action.inScope ? "Bring" : "Take"} ${f.name} ${action.inScope ? "into" : "out of"} scope`, detail: f.note, status: "approved", reason, decidedAt: at, by: actor });
      raw.frameworks = raw.frameworks.map((x) => (x.id === f.id ? { ...x, inScope: action.inScope } : x));
      return done(`${f.name} is now ${action.inScope ? "in" : "out of"} scope. Reason: ${reason}`);
    }
    case "set_deadline": {
      const d = raw.deadlines.find((x) => x.id === action.id);
      if (!d) throw new Refused("That deadline does not exist.", 404);
      if (!isDate(action.date) || daysBetween(AS_OF, action.date) < 0) throw new Refused(`Choose a real date on or after ${fmtDate(AS_OF)}, the demo date.`);
      put(raw.deadlines, { ...d, date: action.date });
      return done(`${d.name} moved to ${fmtDate(action.date)}. New order: ${rerank(raw, `Trigger: ${d.name} moved to ${fmtDate(action.date)}`)}`);
    }
    case "run_automation": {
      if (action.which === "rerank") return done(`Gaps re-ranked: ${rerank(raw, "Trigger: Run now")}`);
      const due = deriveState(raw).evidence.filter((e) => e.status === "expiring");
      raw.tasks = due.map((e) => ({ id: `T-${e.id}`, title: `Renew ${e.title}`, due: e.expires!, evidenceId: e.id, status: "open" as const }));
      const text = due.length ? `${due.length} renewal task${due.length > 1 ? "s" : ""}: ${due.map((e) => `${e.title}, due ${fmtDate(e.expires)}`).join("; ")}` : "No evidence expires in the next 30 days";
      addRun(raw, { kind: "automation", engine: "Code", summary: text, note: "Trigger: Run now", steps: [{ agent: "Validator", input: `${raw.evidence.length} evidence items`, output: text, ruleIds: ["R1", "R2", "R7"], confidence: null, ms: 1, engine: "Code" }] });
      return done(text);
    }
  }
}
