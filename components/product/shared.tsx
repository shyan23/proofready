"use client";
import { useState } from "react";
import { act } from "@/lib/api";
import type { AppState, Readiness, Step } from "@/lib/types";
import { fmtDate, pct } from "@/lib/rules";
import { Button, Notice, Pill, ScoreBar, Why } from "@/components/ui";
import { RuleTags } from "@/components/rule-tag";

export const SaveNotice = ({ saved }: { saved: boolean }) => saved ? null : <div className="mb-6"><Notice tone="warn">The database cannot be reached. You are seeing the sample data, and changes cannot be saved.</Notice></div>;

export function ReadinessLedger({ rows }: { rows: Readiness[] }) {
  return <div className="border-t border-ink">{rows.map((r) => <div key={r.framework.id} data-testid={`readiness-${r.framework.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-rule py-4 sm:grid-cols-[11rem_1fr_7rem]">
    <div><h3 className="text-base">{r.framework.name}</h3><p className="text-sm text-soft">{r.passing} of {r.total} controls pass</p></div>
    <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto"><ScoreBar pct={r.pct} label={`${r.framework.name} readiness ${pct(r.pct)}`} /><p className="num mt-1 text-sm text-soft">{r.earned} of {r.weight} weighted points</p></div>
    <p className="num total justify-self-end py-1 text-2xl font-semibold" aria-live="polite">{pct(r.pct)}</p>
  </div>)}</div>;
}

export function Steps({ steps, busy }: { steps: Step[]; busy: boolean }) {
  if (!steps.length && !busy) return null;
  return <ol aria-live="polite" className="my-4 border-l-2 border-ink pl-4 text-[0.9375rem]">
    {steps.map((s, i) => <li key={i} className="py-1"><strong className="font-medium">{s.agent}</strong> read {s.input}: {s.output}. <span className="text-soft">{s.engine}, <span className="num">{s.ms}</span> ms</span></li>)}
    {busy && <li className="py-1 text-soft">Working on the next step…</li>}</ol>;
}

/** Lets a person dispute any result. The note goes to the log. */
export function Contest({ id }: { id: string }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  if (msg && !failed) return <p role="status" className="py-2 text-[0.9375rem] text-pass">{msg}</p>;
  if (!open) return <button type="button" className="link py-2 text-[0.9375rem]" onClick={() => setOpen(true)}>This looks wrong</button>;
  return <form className="mt-2 max-w-lg" onSubmit={async (e) => {
    e.preventDefault(); setBusy(true);
    const r = await act("lead", { type: "contest", ref: id.slice(0, 60), reason });
    setBusy(false); setFailed(!r.ok); setMsg(r.ok ? "Reported. A person will check it, and your note is in the audit log." : r.error);
  }}>
    <label className="block text-[0.9375rem]">What is wrong?<input required minLength={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block min-h-11 w-full border border-ink bg-sheet px-3" /></label>
    <div className="mt-2 flex gap-2"><Button type="submit" busy={busy}>Report it</Button><Button onClick={() => setOpen(false)}>Cancel</Button></div>
    {failed && <p role="alert" className="mt-2 text-fail">{msg}</p>}</form>;
}

export function WhyBox({ id, reason, ruleIds, confidence, changeIf }: { id: string; reason: string; ruleIds: string[]; confidence: number | null; changeIf: string }) {
  return <><Why reason={reason} rules={<RuleTags ids={ruleIds} />} confidence={confidence} changeIf={changeIf} /><Contest id={id} /></>;
}

export function Conflict({ policy, exportText, ids }: { policy: string; exportText: string; ids: string[] }) {
  return <div className="grid gap-px border border-ink bg-ink sm:grid-cols-2">
    <figure className="bg-sheet p-4"><figcaption className="font-medium">What the policy says ({ids[0]})</figcaption><blockquote className="mt-2">{policy}</blockquote></figure>
    <figure className="bg-fail-wash p-4"><figcaption className="font-medium text-fail">What the system shows ({ids[1]})</figcaption><blockquote className="mt-2">{exportText}</blockquote></figure></div>;
}

export function DeadlineLine({ state }: { state: AppState }) {
  return <p className="text-soft">{state.deadlines.map((d) => `${d.name}: ${fmtDate(d.date)}`).join(". ")}. <Pill>Synthetic</Pill></p>;
}
