import { z } from "zod";
import type { Role } from "./types";
const id = z.string().min(1).max(60), reason = z.string().trim().min(3).max(300), date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Every change a browser can ask for. POST /api/action {role, action}. */
export const ActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("load_sample") }),                 // restore the sample records, keep the log
  z.object({ type: z.literal("reset") }),                       // erase the sandbox completely
  z.object({ type: z.literal("fix_gap"), controlId: id }),      // adds a synthetic re-check record dated AS_OF
  z.object({ type: z.literal("undo_fix"), controlId: id }),
  z.object({ type: z.literal("decide"), approvalId: id, decision: z.enum(["approved", "rejected"]), reason }),
  z.object({ type: z.literal("downgrade"), approvalId: id, to: z.enum(["Partial", "No"]), reason }), // owner lowers an answer, then it is approved
  z.object({ type: z.literal("send_answer"), questionId: id }), // refused without a stored approval
  z.object({ type: z.literal("contest"), ref: id, reason }),
  z.object({ type: z.literal("run_case"), caseId: z.enum(["CASE-1", "CASE-2"]) }),
  z.object({ type: z.literal("override_case"), caseId: z.literal("CASE-1"), to: z.enum(["Pass", "Fail"]), reason }),
  z.object({ type: z.literal("delete_correction"), id }),
  z.object({ type: z.literal("update_settings"), localOnly: z.boolean().optional(), confidenceThreshold: z.number().min(0.5).max(0.95).optional(), accessReviewDays: z.number().int().min(30).max(365).optional(), restoreTestDays: z.number().int().min(30).max(365).optional(), readerLive: z.boolean().optional(), drafterLive: z.boolean().optional() }),
  z.object({ type: z.literal("change_scope"), frameworkId: z.enum(["HIPAA", "INS", "ISO", "GDPR", "CMMC1"]), inScope: z.boolean(), reason }),
  z.object({ type: z.literal("set_deadline"), id, date }),
  z.object({ type: z.literal("run_automation"), which: z.enum(["renewals", "rerank"]) }),
]);
export type Action = z.infer<typeof ActionSchema>;
const L: Role[] = ["lead"], O: Role[] = ["owner"], B: Role[] = ["lead", "owner"];
export const ACTION_ROLES: Record<Action["type"], Role[]> = {
  load_sample: B, reset: B, fix_gap: L, undo_fix: L, decide: O, downgrade: O, send_answer: B, contest: B, run_case: B,
  override_case: O, delete_correction: O, update_settings: O, change_scope: O, set_deadline: O, run_automation: B,
};
/** POST /api/run. Answers as NDJSON lines: {type:"step",step} ... {type:"result",result,state} or {type:"error",error} */
export const RunSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("map"), snippets: z.array(z.object({ id: z.string().max(20), text: z.string().trim().min(3).max(1500) })).min(1).max(8), save: z.boolean().default(false) }), // save: store pasted text as new evidence
  z.object({ kind: z.literal("draft"), questionnaireId: z.literal("QN1") }),
  z.object({ kind: z.literal("ask"), question: z.string().trim().min(3).max(500) }),
]);
export type RunInput = z.input<typeof RunSchema>;
