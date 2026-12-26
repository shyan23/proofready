"use client";
import { useState } from "react";
import { act, run } from "@/lib/api";
import type { AppState, Step } from "@/lib/types";
import { Button, ButtonLink, EngineTag, Notice, Pill, toneOf } from "@/components/ui";
import { RuleTags } from "@/components/rule-tag";
import { SaveNotice, Steps, WhyBox } from "./shared";

export function Questionnaire({ initial }: { initial: AppState }) {
  const [state, setState] = useState(initial), [steps, setSteps] = useState<Step[]>([]), [busy, setBusy] = useState<string | null>(null), [error, setError] = useState(""), [note, setNote] = useState("");
  async function draft() {
    setBusy("draft"); setError(""); setNote(""); setSteps([]);
    const r = await run<"draft">({ kind: "draft", questionnaireId: "QN1" }, (s) => setSteps((p) => [...p, s]));
    if (r.ok) { setState(r.state); setNote(`${r.result.length} answers drafted. All of them wait for the owner's approval.`); } else setError(r.error);
    setBusy(null);
  }
  async function send(id: string) {
    setBusy(id); setError(""); setNote("");
    const r = await act("lead", { type: "send_answer", questionId: id });
    if (r.ok) { setState(r.state); setNote(r.message ?? "Answer sent (simulated)."); } else setError(r.error);
    setBusy(null);
  }
  const answers = new Map(state.answers.map((a) => [a.questionId, a]));
  const count = (v: string) => state.answers.filter((a) => a.value === v).length;
  return <>
    <SaveNotice saved={state.saved} />
    <div className="flex flex-wrap gap-3"><Button look="primary" busy={busy === "draft"} disabled={!!busy} onClick={draft}>Draft answers</Button><ButtonLink href="/demo-admin">Go to approvals</ButtonLink></div>
    <Steps steps={steps} busy={busy === "draft"} />
    <div aria-live="polite" className="my-4 grid gap-3">{error && <Notice tone="fail">{error}</Notice>}{note && <Notice tone="pass">{note}</Notice>}</div>
    <p className="total my-4 py-2">{state.answers.length} of {state.questions.length} drafted: <span className="num">{count("Yes")}</span> Yes, <span className="num">{count("Partial")}</span> Partial, <span className="num">{count("No")}</span> No, <span className="num">{count("Needs human answer")}</span> needing a person</p>
    <ol>{state.questions.map((q) => {
      const a = answers.get(q.id), ap = state.approvals.find((p) => p.kind === "answer" && p.ref === q.id);
      if (!a) return <li key={q.id} className="border-b border-rule py-4"><h2 className="text-base">{q.n}. {q.text}</h2><p className="mt-1 text-soft">Not drafted yet.</p></li>;
      const ok = ap?.status === "approved";
      return <li key={q.id} data-testid="answer-row" className="border-b border-rule py-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:gap-6"><div className="min-w-0">
          <h2 className="text-base">{q.n}. {q.text}</h2>
          <p className="mt-2"><Pill tone={toneOf(a.value)}>{a.value}</Pill></p><p className="mt-2 max-w-2xl">{a.text}</p>
          <p className="mt-2 text-[0.9375rem] text-soft">Evidence: <span className="num text-ink">{a.evidenceIds.length ? a.evidenceIds.join(", ") : "none valid"}</span>. Rules: <RuleTags ids={a.ruleIds} /></p>
          <span data-testid="engine"><EngineTag engine={a.engine} /></span>
          <WhyBox id={a.id} ruleIds={a.ruleIds} confidence={a.confidence} reason={a.controls.length ? `This question maps to ${a.controls.join(", ")}. Valid evidence decides the answer.` : "No control in the library matches this question, so a person must answer."} changeIf={a.value === "Yes" ? "Evidence expiring, or an export that disagrees." : a.controls.length ? "Fresh evidence for every mapped control." : "A person writing the answer."} />
        </div><div className="sm:w-44"><p className="mb-2 text-[0.9375rem]">Approval: <Pill tone={toneOf(ap?.status ?? "pending")}>{ap?.status ?? "pending"}</Pill></p>
          <Button className="w-full" aria-label={`Send answer ${q.n}`} disabled={!ok || a.sent || !!busy} onClick={() => send(q.id)}>{a.sent ? "Sent" : ok ? "Send answer" : "Send (locked)"}</Button>
          {!ok && <p className="mt-1 text-sm text-soft">{ap?.status === "rejected" ? "The owner rejected this answer." : "Unlocks when the owner approves."}</p>}</div></div></li>;
    })}</ol>
    <p className="mt-4 text-sm text-soft">Sending is simulated. Nothing leaves this demo.</p>
  </>;
}
