"use client";
import { useState } from "react";
import { Button, EngineTag, Notice, Pill, Section, Why, toneOf } from "@/components/ui";
import { RuleTags } from "@/components/rule-tag";
import { CASES } from "@/lib/seed";
import { fmtDate, fmtTime } from "@/lib/rules";
import type { Approval, AppState, CaseResult } from "@/lib/types";
import { RunList } from "./run-list";
import { useAct } from "./use-act";

const REASONS = ["Evidence supports this", "Evidence is out of date", "Wording claims too much", "Needs a person to check first"];
const CASE_REASONS = ["Our insurer does not accept SMS codes as MFA", "Contractors must use an authenticator app", "The export does not show who was checked"];
const field = "mt-1 block min-h-11 w-full rounded-sm border border-ink bg-sheet px-3";
type Ctx = ReturnType<typeof useAct>;

function Item({ a, ctx }: { a: Approval; ctx: Ctx }) {
  const { state, busy, go } = ctx;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [to, setTo] = useState<"Partial" | "No">("Partial");
  const answer = a.kind === "answer" ? state.answers.find((x) => x.questionId === a.ref) : undefined;
  const question = answer && state.questions.find((q) => q.id === answer.questionId);
  const row = a.kind === "crosswalk" ? state.crosswalk.find((x) => x.id === a.ref) : undefined;
  const ids = answer?.controls ?? (row ? [row.from] : []);
  const proof = state.evidence.filter((e) => e.controls.some((c) => ids.includes(c)));
  const decided = a.status !== "pending", locked = !reason || decided;
  return <li data-testid="approval-item" className="border-b border-rule py-4">
    <div className="flex flex-wrap items-center gap-3"><h3 className="mr-auto text-base">{a.title}</h3>
      <span data-testid="approval-status"><Pill tone={toneOf(a.status)}>{a.status}</Pill></span>
      <Button aria-expanded={open} aria-label={`${open ? "Close" : "Review"}: ${a.title}`} onClick={() => setOpen(!open)}>{open ? "Close" : "Review"}</Button></div>
    {decided && <p className="mt-1 text-soft">{a.by ?? "Owner"}: {a.reason}. {fmtTime(a.decidedAt)}</p>}
    {open && <div className="mt-4">
      <div className="grid gap-6 md:grid-cols-2">
        <div><h4 className="font-semibold">Draft</h4>{question && <p className="mt-2 text-soft">{question.text}</p>}
          {answer ? <><p className="mt-2"><Pill tone={toneOf(answer.value)}>{answer.value}</Pill></p><p className="mt-2">{answer.text}</p><EngineTag engine={answer.engine} />
            <Why reason={`${ids.length ? `Mapped to ${ids.join(", ")}. ` : ""}${a.detail}`} rules={<RuleTags ids={answer.ruleIds} />} confidence={answer.confidence} changeIf="New valid evidence, or an owner's decision." /></> : <p className="mt-2">{a.detail}</p>}</div>
        <div><h4 className="font-semibold">Evidence on file</h4>
          {proof.length ? <ul className="mt-2 space-y-3">{proof.map((e) => <li key={e.id}><span className="num">{e.id}</span> <Pill tone={toneOf(e.status)}>{e.status}</Pill><q className="mt-1 block">{e.text}</q><span className="text-sm text-soft">Expires: {fmtDate(e.expires)}</span></li>)}</ul> : <p className="mt-2 text-soft">No evidence matches this item.</p>}</div>
      </div>
      {!decided && <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="w-full sm:w-72">Reason<select className={field} value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Pick a reason</option>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
        <Button look="primary" disabled={locked} busy={busy === a.id} onClick={() => go(a.id, { type: "decide", approvalId: a.id, decision: "approved", reason })}>Approve</Button>
        <Button look="danger" disabled={locked} busy={busy === a.id} onClick={() => go(a.id, { type: "decide", approvalId: a.id, decision: "rejected", reason })}>Reject</Button>
        {answer && (answer.value === "Yes" || answer.value === "Partial") && <>
          {answer.value === "Yes" && <label>Lower to<select className={field} value={to} onChange={(e) => setTo(e.target.value as "Partial" | "No")}><option>Partial</option><option>No</option></select></label>}
          <Button disabled={locked} busy={busy === a.id} onClick={() => go(a.id, { type: "downgrade", approvalId: a.id, to: answer.value === "Yes" ? to : "No", reason })}>Downgrade</Button></>}
      </div>}
    </div>}
    {answer && <div className="mt-3 flex flex-wrap items-center gap-3">
      <Button disabled={a.status !== "approved" || answer.sent} busy={busy === `send-${a.id}`} onClick={() => go(`send-${a.id}`, { type: "send_answer", questionId: answer.questionId })}>{answer.sent ? "Marked as sent" : "Send to the hospital"}</Button>
      <span className="text-sm text-soft">{answer.sent ? "Demo only: nothing leaves this sandbox." : a.status === "approved" ? "Unlocked by your approval." : a.status === "rejected" ? "Locked: this answer was rejected." : "Locked until you approve."}</span></div>}
  </li>;
}

function CaseView({ r }: { r: CaseResult }) {
  return <div><p>{r.text}</p>
    <p className="mt-2 flex flex-wrap items-center gap-2">Result <Pill tone={toneOf(r.result)}>{r.result}</Pill> <span className="text-soft">Without corrections: {r.baseResult}</span></p>
    {r.changedBy && <p className="mt-2 border-l-2 border-ink pl-3">Changed by your correction <span className="num">{r.changedBy.id}</span>: {r.changedBy.reason}</p>}
    <Why reason={r.reason} rules={<RuleTags ids={r.ruleIds} />} confidence={r.confidence} changeIf="A new correction, or deleting the one that applied." /></div>;
}

export function DemoAdmin({ initial }: { initial: AppState }) {
  const ctx = useAct(initial, "owner"), { state, busy, error, message, go } = ctx;
  const [reason, setReason] = useState(CASE_REASONS[0]);
  const [to, setTo] = useState<"Pass" | "Fail">("Fail");
  const [similar, setSimilar] = useState<CaseResult | null>(null);
  const [first, setFirst] = useState<CaseResult | null>(null);
  const correction = state.corrections.find((c) => c.caseId === "CASE-1");
  const waiting = state.approvals.filter((a) => a.status === "pending").length;
  return <>
    <div aria-live="polite" className="mb-6 space-y-2">{error && <Notice tone="fail">{error}</Notice>}{message && <Notice>{message}</Notice>}{!state.saved && <Notice tone="warn">The database cannot be reached. You see sample data, and changes cannot be saved.</Notice>}</div>
    <Section title="Waiting for your decision" intro={`${waiting} of ${state.approvals.length} items are pending. Nothing is sent until you approve it.`}>
      {state.approvals.length ? <ul className="border-t border-ink">{state.approvals.map((a) => <Item key={a.id} a={a} ctx={ctx} />)}</ul> : <p className="text-soft">Nothing is waiting. Draft the questionnaire to fill this queue.</p>}
    </Section>
    <Section title="Teach it your judgement" intro="Override one result, then run a similar case. The stored reason changes the next result.">
      <div className="grid gap-8 md:grid-cols-2">
        <div><h3 className="text-lg">Sample case</h3><div className="mt-2">{first ? <CaseView r={first} /> : <><p>{CASES[0].text}</p><p className="mt-2">Result <Pill tone={correction ? toneOf(correction.to) : "pass"}>{correction?.to ?? "Pass"}</Pill></p></>}</div>
          <label className="mt-4 block">Correct result<select className={field} value={to} onChange={(e) => setTo(e.target.value as "Pass" | "Fail")}><option>Fail</option><option>Pass</option></select></label>
          <label className="mt-3 block">Why<select className={field} value={reason} onChange={(e) => setReason(e.target.value)}>{CASE_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
          <Button look="primary" className="mt-4" busy={busy === "override"} onClick={async () => { const r = await go("override", { type: "override_case", caseId: "CASE-1", to, reason }); if (r.ok) { setFirst(r.case ?? null); setSimilar(null); } }}>Override</Button>
          {correction && <p className="mt-3 text-soft">Stored as <span className="num">{correction.id}</span>. You can delete it in Admin controls.</p>}</div>
        <div><h3 className="text-lg">Similar case</h3><p className="mt-2">{!similar && CASES[1].text}</p>
          {similar && <div data-testid="similar-result" aria-live="polite"><CaseView r={similar} /></div>}
          <Button className="mt-4" busy={busy === "similar"} onClick={async () => { const r = await go("similar", { type: "run_case", caseId: "CASE-2" }); if (r.ok) setSimilar(r.case ?? null); }}>Run similar case</Button></div>
      </div>
    </Section>
    <Section title="What the agents did" intro="Open a run to see each step, its rules and the engine used."><RunList runs={state.runs} empty="No runs yet." /></Section>
  </>;
}
