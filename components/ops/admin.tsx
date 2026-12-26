"use client";
import { useState } from "react";
import { Button, Notice, Pill, Section, TableBox } from "@/components/ui";
import { RuleTag } from "@/components/rule-tag";
import { AGENTS, LIMITS } from "@/lib/agents";
import { fmtDate } from "@/lib/rules";
import type { AppState, Deadline, Framework, Settings } from "@/lib/types";
import { RunList } from "./run-list";
import { useAct } from "./use-act";
const field = "mt-1 block min-h-11 rounded-sm border border-ink bg-sheet px-3";
type Ctx = ReturnType<typeof useAct>;

function NumberSetting({ ctx, name, label, min, max, step = 1 }: { ctx: Ctx; name: "accessReviewDays" | "restoreTestDays" | "confidenceThreshold"; label: string; min: number; max: number; step?: number }) {
  const saved = ctx.state.settings[0][name];
  const [v, setV] = useState(String(saved));
  const n = Number(v), bad = !v || Number.isNaN(n) || n < min || n > max;
  return <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (!bad) void ctx.go(name, { type: "update_settings", [name]: n }); }}>
    <label>{label}<input className={`${field} num w-32`} type="number" min={min} max={max} step={step} value={v} onChange={(e) => setV(e.target.value)} /></label>
    <Button type="submit" aria-label={`Save: ${label}`} disabled={bad || n === saved} busy={ctx.busy === name}>Save</Button><span className="pb-2 text-sm text-soft">Allowed: {min} to {max}</span></form>;
}
function Switch({ ctx, name, label }: { ctx: Ctx; name: "localOnly" | "readerLive" | "drafterLive"; label: string }) {
  const on = ctx.state.settings[0][name];
  return <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={ctx.busy === name} onClick={() => ctx.go(name, { type: "update_settings", [name]: !on } as { type: "update_settings" } & Partial<Settings>)} className="inline-flex min-h-11 items-center gap-3">
    <span className={`flex h-6 w-11 items-center border border-ink p-0.5 ${on ? "justify-end bg-ink" : "bg-sheet"}`}><span className={`h-full w-4 ${on ? "bg-white" : "bg-ink"}`} /></span><span>{on ? "On" : "Off"}</span></button>;
}
function Scope({ ctx, f }: { ctx: Ctx; f: Framework }) {
  const [reason, setReason] = useState("");
  return <tr><td className="font-medium">{f.name}</td><td>{f.inScope ? "In scope" : "Out of scope"}</td><td>{f.note}</td><td>{f.id === "SOC2" ? <span className="text-soft">Always in scope here</span> : <form className="flex flex-wrap items-center gap-2" onSubmit={async (e) => { e.preventDefault(); if (f.id === "SOC2") return; const r = await ctx.go(`scope-${f.id}`, { type: "change_scope", frameworkId: f.id, inScope: !f.inScope, reason: reason.trim() }); if (r.ok) setReason(""); }}>
    <input aria-label={`Reason for changing ${f.name}`} placeholder="Reason" maxLength={300} className="min-h-11 w-44 rounded-sm border border-ink bg-sheet px-3" value={reason} onChange={(e) => setReason(e.target.value)} />
    <Button type="submit" aria-label={`${f.inScope ? "Take out of scope" : "Put in scope"}: ${f.name}`} disabled={reason.trim().length < 3} busy={ctx.busy === `scope-${f.id}`}>{f.inScope ? "Take out of scope" : "Put in scope"}</Button></form>}</td></tr>;
}
function DeadlineRow({ ctx, d }: { ctx: Ctx; d: Deadline }) {
  const [v, setV] = useState(d.date);
  return <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void ctx.go(d.id, { type: "set_deadline", id: d.id, date: v }); }}><label>{d.name}<input className={field} type="date" required value={v} onChange={(e) => setV(e.target.value)} /></label><Button type="submit" aria-label={`Save date: ${d.name}`} disabled={!v || v === d.date} busy={ctx.busy === d.id}>Save date</Button></form>;
}
export function Admin({ initial, now }: { initial: AppState; now: number }) {
  const ctx = useAct(initial, "owner"), { state, busy, error, message, go } = ctx, s = state.settings[0];
  const live = state.runs.filter((r) => r.engine === "Live model");
  const lastHour = live.filter((r) => Date.parse(r.at) > now - 3_600_000).length;
  const autos = state.runs.filter((r) => r.kind === "automation");
  return <>
    <div aria-live="polite" className="mb-6 space-y-2">{error && <Notice tone="fail">{error}</Notice>}{message && <Notice>{message}</Notice>}{!state.saved && <Notice tone="warn">The database cannot be reached. You see sample data, and changes cannot be saved.</Notice>}</div>
    <Section title="Engine and data location" intro="With this on, the server makes no model call. Text stays in Ireland and Dublin, and local rules do the reading and drafting. With it off, redacted text may go to Groq in the United States."><div className="flex flex-wrap items-center gap-4"><span className="font-medium">Local engine only</span><Switch ctx={ctx} name="localOnly" label="Local engine only" /></div></Section>
    <Section title="Agents"><TableBox label="Agents"><table className="ledger min-w-[56rem]"><thead><tr><th>Agent</th><th>Job</th><th>Engine</th><th>Tools</th><th>Limit</th><th>Goes to a person when</th><th>Live model</th></tr></thead><tbody>{AGENTS.map((a) => <tr key={a.id}><td className="font-medium">{a.name}</td><td>{a.job}</td><td>{a.engine}</td><td>{a.tools.join(", ")}</td><td>{a.limit}</td><td>{a.escalate}</td><td>{a.id === "reader" ? <Switch ctx={ctx} name="readerLive" label="Live model for Reader" /> : a.id === "drafter" ? <Switch ctx={ctx} name="drafterLive" label="Live model for Drafter" /> : <span className="text-soft">Never uses one</span>}</td></tr>)}</tbody></table></TableBox>
      <div className="mt-5"><NumberSetting ctx={ctx} name="confidenceThreshold" label="Send to a person below this confidence" min={0.5} max={0.95} step={0.05} /></div></Section>
    <Section title="Usage"><p><span className="num text-lg font-semibold">{lastHour} of {LIMITS.liveRunsPerHour}</span> live runs used in the last hour. {live.length} live and {state.runs.length - live.length} other runs are stored in this sandbox.</p><p className="mt-1 text-soft">After {LIMITS.liveRunsPerHour} live runs in an hour, the local engine takes over.</p></Section>
    <Section title="Automations"><div className="grid gap-6 md:grid-cols-2">
      <div><h3 className="text-lg">Renewal tasks</h3><p className="mt-1">Trigger: evidence is 30 days or less from expiry.</p><Button className="mt-3" aria-label="Run now: renewal tasks" busy={busy === "renewals"} onClick={() => go("renewals", { type: "run_automation", which: "renewals" })}>Run now</Button>
        <ul className="mt-3 space-y-1">{state.tasks.map((t) => <li key={t.id}>{t.title}, due {fmtDate(t.due)} <Pill tone="warn">{t.status}</Pill></li>)}</ul>{!state.tasks.length && <p className="mt-3 text-soft">No renewal tasks yet.</p>}</div>
      <div><h3 className="text-lg">Gap re-ranking</h3><p className="mt-1">Trigger: a deadline changes.</p><Button className="mt-3" aria-label="Run now: gap re-ranking" busy={busy === "rerank"} onClick={() => go("rerank", { type: "run_automation", which: "rerank" })}>Run now</Button>
        <ol className="mt-3 list-decimal space-y-1 pl-5">{state.gaps.map((g) => <li key={g.id}>{g.title} <span className="num text-soft">{g.formula}</span></li>)}</ol></div></div>
      <h3 className="mb-2 mt-6 text-lg">Run history</h3><RunList runs={autos} empty="No automation has run yet. Choose Run now to start one." /></Section>
    <Section title="Deadlines" intro="A new date re-ranks the gaps."><div className="flex flex-wrap gap-6">{state.deadlines.map((d) => <DeadlineRow key={d.id} ctx={ctx} d={d} />)}</div></Section>
    <Section title="Frameworks in scope" intro="A scope change is an owner's decision. The reason is stored as an approval."><TableBox label="Frameworks in scope"><table className="ledger min-w-[44rem]"><thead><tr><th>Framework</th><th>Now</th><th>Note</th><th>Change</th></tr></thead><tbody>{state.frameworks.map((f) => <Scope key={f.id} ctx={ctx} f={f} />)}</tbody></table></TableBox></Section>
    <Section title="Rules" intro="Two house periods can be changed. Scores follow at once."><div className="mb-6 space-y-4"><NumberSetting ctx={ctx} name="accessReviewDays" label="R2: access review valid for (days)" min={30} max={365} /><NumberSetting ctx={ctx} name="restoreTestDays" label="R7: restore test valid for (days)" min={30} max={365} /></div>
      <TableBox label="Rules"><table className="ledger min-w-[40rem]"><thead><tr><th>ID</th><th>Rule</th><th>Source</th></tr></thead><tbody>{state.rules.map((r) => <tr key={r.id}><td><RuleTag id={r.id} /></td><td>{r.id === "R2" ? r.text.replace("90 days", `${s.accessReviewDays} days`) : r.id === "R7" ? r.text.replace("180 days", `${s.restoreTestDays} days`) : r.text}</td><td>{r.source}</td></tr>)}</tbody></table></TableBox></Section>
    <Section title="Corrections" intro="Kept for up to 30 days with your sandbox. Deleting one stops it from changing later results.">{state.corrections.length ? <ul className="border-t border-ink">{state.corrections.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-3 border-b border-rule py-3"><span className="mr-auto"><span className="num">{c.id}</span>: {c.from} to {c.to}. {c.reason}</span><Button look="danger" aria-label={`Delete correction ${c.id}`} busy={busy === c.id} onClick={() => go(c.id, { type: "delete_correction", id: c.id })}>Delete</Button></li>)}</ul> : <p className="text-soft">No corrections yet. Override the sample case in the CEO demo to add one.</p>}</Section>
  </>;
}
