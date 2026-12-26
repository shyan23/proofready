"use client";
import { useState } from "react";
import { act } from "@/lib/api";
import type { AppState } from "@/lib/types";
import { pct } from "@/lib/rules";
import { Button, ButtonLink, Notice, Pill, Section, toneOf } from "@/components/ui";
import { Conflict, ReadinessLedger, SaveNotice } from "./shared";

export function Tour({ initial }: { initial: AppState }) {
  const [state, setState] = useState(initial), [step, setStep] = useState(0), [skipped, setSkipped] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function go(action: Parameters<typeof act>[1], text: string) {
    setBusy(true); setMsg(null);
    const r = await act("lead", action);
    if (r.ok) setState(r.state);
    setMsg({ ok: r.ok, text: r.ok ? text : r.error }); setBusy(false);
  }
  const soc2 = state.readiness.find((r) => r.framework.id === "SOC2")!, top = state.gaps[0], mfaFixed = state.fixed.includes("CC6.1");
  const ap = state.approvals.find((a) => a.id === "AP-Q3"), answer = state.answers.find((a) => a.id === "Q3");
  const steps = [
    { t: "See where you stand", b: <p>SOC 2 readiness is {pct(soc2.pct)}: {soc2.passing} of {soc2.total} controls pass. The insurance renewal is 21 days away.</p>, a: <ButtonLink href="/app">Open the workspace</ButtonLink> },
    { t: "Find the renewal blocker", b: top ? <div className="grid gap-3"><p>{top.title} ranks first with a priority of <span className="num">{top.formula}</span>.</p>{top.conflict && <Conflict policy={top.conflict.policy} exportText={top.conflict.export} ids={[top.conflict.policyId, top.conflict.exportId]} />}</div> : <p>No gaps are left.</p>, a: null },
    { t: "Fix it and watch the score", b: <p>{mfaFixed ? `Admin MFA is fixed. SOC 2 readiness is now ${pct(soc2.pct)}.` : "Maya turned on MFA for the last three admins. Record the fix to update every score."}</p>, a: mfaFixed ? null : <Button busy={busy} onClick={() => go({ type: "fix_gap", controlId: "CC6.1" }, "Admin MFA marked as fixed.")}>Mark Admin MFA as Fixed</Button> },
    { t: "Draft the hospital's answers", b: <p>Twelve questions are waiting. ProofReady drafts each one from valid evidence, then the CEO approves.</p>, a: <ButtonLink href="/app/questionnaire">Open the questionnaire</ButtonLink> },
  ];
  const now = steps[step];
  return <>
    <SaveNotice saved={state.saved} />
    {skipped ? <Button onClick={() => { setSkipped(false); setStep(0); }}>Restart tour</Button> :
      <section aria-label="Guided tour" className="border border-ink bg-sheet p-5 sm:p-7">
        <p className="text-soft">Step {step + 1} of {steps.length}</p><h2 className="mt-1 text-2xl">{now.t}</h2><div className="mt-3 max-w-3xl">{now.b}</div>{now.a && <div className="mt-4">{now.a}</div>}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-rule pt-4"><Button disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>{step < steps.length - 1 ? <Button look="primary" onClick={() => setStep(step + 1)}>Next step</Button> : <Button look="primary" onClick={() => setSkipped(true)}>Finish tour</Button>}<Button onClick={() => setSkipped(true)}>Skip tour</Button></div>
      </section>}
    <div aria-live="polite">{msg && <div className="mt-4"><Notice tone={msg.ok ? "pass" : "fail"}>{msg.text}</Notice></div>}</div>
    <Section title="Waiting for the CEO" intro="Maya cannot send an answer until the owner approves it.">
      {ap && answer ? <div className="grid gap-4 border-y border-ink py-4 sm:grid-cols-[1fr_auto]"><div><h3 className="text-base">{ap.title}</h3><p className="mt-2"><Pill tone={toneOf(answer.value)}>{answer.value}</Pill> {answer.text}</p>
        <p className="mt-3">Approval status: <span data-testid="approval-status"><Pill tone={toneOf(ap.status)}>{ap.status}</Pill></span>{ap.reason && <span className="ml-2 text-soft">Reason: {ap.reason}</span>}</p></div>
        <div className="sm:w-44"><Button className="w-full" aria-label="Send answer" disabled={ap.status !== "approved" || answer.sent || busy} onClick={() => go({ type: "send_answer", questionId: "Q3" }, "Answer sent (simulated).")}>{answer.sent ? "Sent" : ap.status === "approved" ? "Send answer" : "Send (locked)"}</Button></div></div> : <p>No draft is waiting.</p>}
      <div className="mt-4"><ButtonLink href="/demo-admin">Switch to the CEO</ButtonLink></div>
    </Section>
    <Section title="Readiness today"><ReadinessLedger rows={state.readiness} /></Section>
  </>;
}
