"use client";
import { useState } from "react";
import { act, run } from "@/lib/api";
import type { Action } from "@/lib/actions";
import type { AppState, AskResult, MapResult, Step } from "@/lib/types";
import { EVIDENCE, OFF_TOPIC_QUESTION, SAMPLE_QUESTIONS, SNIPPET_IDS } from "@/lib/seed";
import { fmtDate, maskSecrets, pct } from "@/lib/rules";
import { Button, ButtonLink, EngineTag, Notice, Pill, Section, toneOf } from "@/components/ui";
import { RuleTags } from "@/components/rule-tag";
import { Conflict, DeadlineLine, ReadinessLedger, SaveNotice, Steps, WhyBox } from "./shared";

const SNIPPETS = EVIDENCE.filter((e) => SNIPPET_IDS.includes(e.id)).map((e) => ({ id: e.id, text: maskSecrets(e.text).text }));
const field = "mt-1 block w-full border border-ink bg-sheet px-3 py-2";

export function Workspace({ initial }: { initial: AppState }) {
  const [state, setState] = useState(initial), [busy, setBusy] = useState<string | null>(null), [error, setError] = useState(""), [note, setNote] = useState("");
  const [openGap, setOpenGap] = useState<string | null>(null);
  const [snips, setSnips] = useState<typeof SNIPPETS>([]), [mapped, setMapped] = useState<MapResult[]>([]), [mapSteps, setMapSteps] = useState<Step[]>([]);
  const [own, setOwn] = useState(""), [save, setSave] = useState(false);
  const [question, setQuestion] = useState(""), [asked, setAsked] = useState(""), [answer, setAnswer] = useState<AskResult | null>(null), [askSteps, setAskSteps] = useState<Step[]>([]);

  async function change(action: Action, done: (s: AppState) => string) {
    setBusy(action.type); setError(""); setNote("");
    const r = await act("lead", action);
    if (r.ok) { setState(r.state); setNote(done(r.state)); } else setError(r.error);
    setBusy(null);
  }
  async function map(snippets: { id: string; text: string }[], keep: boolean) {
    setBusy("map"); setError(""); setNote(""); setMapSteps([]); setMapped([]);
    const r = await run<"map">({ kind: "map", snippets, save: keep }, (s) => setMapSteps((p) => [...p, s]));
    if (r.ok) { setMapped(r.result); setState(r.state); } else setError(r.error);
    setBusy(null);
  }
  async function ask(q: string) {
    setBusy("ask"); setError(""); setAskSteps([]); setAnswer(null); setAsked(q);
    const r = await run<"ask">({ kind: "ask", question: q }, (s) => setAskSteps((p) => [...p, s]));
    if (r.ok) { setAnswer(r.result); setState(r.state); } else setError(r.error);
    setBusy(null);
  }
  const soc2 = (s: AppState) => pct(s.readiness.find((r) => r.framework.id === "SOC2")!.pct);
  const locked = busy !== null, company = state.companies[0];

  return <>
    <SaveNotice saved={state.saved} />
    {error && <div className="mb-6"><Notice tone="fail">{error}</Notice></div>}
    <Section title={`Readiness for ${company.name}`} intro={<>{company.staff} staff, {company.city}. A score is the weight of passing controls divided by the weight of all controls in scope.</>}>
      <div className="mb-4 flex flex-wrap items-center gap-3"><Button look="primary" disabled={locked} busy={busy === "load_sample"} onClick={() => change({ type: "load_sample" }, (s) => `Sample company loaded. SOC 2 readiness is ${soc2(s)}.`)}>Load sample company</Button><ButtonLink href="/app/questionnaire">Open the questionnaire</ButtonLink></div>
      <div aria-live="polite">{note && <div className="mb-4"><Notice tone="pass">{note}</Notice></div>}</div>
      <ReadinessLedger rows={state.readiness} />
      <div className="mt-3"><DeadlineLine state={state} /></div>
    </Section>

    <Section title="Gaps, most urgent first" intro="Priority is weight × frameworks affected × urgency. Click a score to see how it was worked out.">
      {state.gaps.length === 0 && <p>No gaps left. Every control in scope has valid evidence.</p>}
      <ol className="border-t border-ink">{state.gaps.map((g) => <li key={g.id} data-testid="gap-row" className="border-b border-rule py-4">
        <div className="grid grid-cols-[4rem_1fr] items-start gap-x-4 gap-y-3 sm:grid-cols-[4rem_1fr_auto]">
          <button type="button" aria-expanded={openGap === g.id} aria-label={`Show the math for ${g.title}: ${g.priority}`} onClick={() => setOpenGap(openGap === g.id ? null : g.id)} className="num min-h-11 border border-ink bg-sheet text-xl font-semibold underline underline-offset-4 hover:bg-wash">{g.priority}</button>
          <div className="min-w-0"><h3 className="text-base">{g.title} <span className="num font-normal text-soft">{g.controlId}</span></h3><p className="text-[0.9375rem] text-soft">{g.reason}</p></div>
          <div className="col-start-2 sm:col-start-3"><Button aria-label={`Mark ${g.title} as Fixed`} disabled={locked} onClick={() => { const before = soc2(state); setOpenGap(null); change({ type: "fix_gap", controlId: g.controlId }, (s) => `${g.title} is fixed. SOC 2 readiness: ${before} before, ${soc2(s)} now.`); }}>Mark as fixed</Button></div>
        </div>
        {openGap === g.id && <div data-testid="gap-math" className="mt-4 bg-wash p-4">
          <p className="num text-xl font-semibold">{g.formula}</p>
          <p className="mt-1">Weight {g.weight} ({g.level}) × {g.frameworks.length} {g.frameworks.length === 1 ? "framework" : "frameworks"} ({g.frameworks.map((f) => state.frameworks.find((x) => x.id === f)?.name).join(", ")}) × urgency {g.urgency.toFixed(1)} ({g.deadline ? `${g.deadline} in ${g.days} days` : "no deadline"}).</p>
          <p className="mt-2">Rules: <RuleTags ids={g.ruleIds} /></p>
          {g.conflict && <div className="mt-3"><Conflict policy={g.conflict.policy} exportText={g.conflict.export} ids={[g.conflict.policyId, g.conflict.exportId]} /></div>}
          <WhyBox id={g.id} reason={g.reason} ruleIds={g.ruleIds} confidence={null} changeIf="Fresh, dated evidence that the control works." />
        </div>}
      </li>)}</ol>
      {state.fixed.length > 0 && <div className="mt-4"><h3 className="text-base">Marked as fixed</h3><ul>{state.fixed.map((id) => <li key={id} className="flex flex-wrap items-center gap-3 py-2"><span>{state.controls.find((c) => c.id === id)?.title ?? id} <span className="num text-soft">{id}</span></span><Button aria-label="Undo fix" title={`Undo fix for ${id}`} disabled={locked} onClick={() => change({ type: "undo_fix", controlId: id }, (s) => `Fix undone. SOC 2 readiness is ${soc2(s)}.`)}>Undo fix</Button></li>)}</ul></div>}
      <p className="mt-3 text-sm text-soft">In this demo, marking a gap as fixed adds a synthetic re-check record dated 26 Dec 2026.</p>
    </Section>

    <Section title="Map evidence to controls" intro="Load the six sample snippets, then map them. Each one gets control IDs, the line that proves it and an expiry date.">
      <div className="flex flex-wrap gap-3"><Button disabled={locked} onClick={() => { setSnips(SNIPPETS); setMapped([]); setMapSteps([]); }}>Load sample evidence</Button><Button look="primary" disabled={locked || !snips.length} busy={busy === "map"} onClick={() => map(snips, false)}>Map</Button></div>
      {!snips.length && !mapped.length && <p className="mt-3 text-soft">No snippets loaded yet.</p>}
      {snips.length > 0 && !mapped.length && <ul className="mt-4 border-t border-rule">{snips.map((s) => <li key={s.id} className="border-b border-rule py-2 break-words"><span className="num mr-3 text-soft">{s.id}</span>{s.text}</li>)}</ul>}
      <Steps steps={mapSteps} busy={busy === "map"} />
      {mapped.length > 0 && <ul className="mt-4 border-t border-ink">{mapped.map((m) => <li key={m.id} data-testid="map-result" className="border-b border-rule py-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="num text-soft">{m.id}</span><Pill tone={toneOf(m.status)}>{m.status}</Pill><span className="num min-w-0 font-medium break-words">{m.controls.length ? m.controls.join(", ") : "No control"}</span></div>
        <blockquote className="mt-2 border-l-2 border-ink pl-3 break-words">{m.quote || m.text}</blockquote>
        <p className="mt-2 text-[0.9375rem]">{m.expires ? <>Expires <span className="num">{fmtDate(m.expires)}</span>. </> : "No expiry date. "}{m.reason} {m.masked && "A secret was masked before storage. "}Rules: <RuleTags ids={m.ruleIds} /></p>
        <span data-testid="engine"><EngineTag engine={m.engine} /></span>
        <WhyBox id={m.id} reason={m.reason} ruleIds={m.ruleIds} confidence={m.confidence} changeIf={m.changeIf} /></li>)}</ul>}
      <form className="mt-8 max-w-2xl" onSubmit={(e) => { e.preventDefault(); map([{ id: "PASTED", text: own }], save); }}>
        <h3 className="text-lg">Try your own evidence</h3>
        <p id="consent" className="mt-1 text-soft">We use this text only to map it to controls. Do not paste patient data or real personal data. Passwords, emails and phone numbers are masked first. Masked text may go to Groq in the United States unless the admin turns on “Local engine only”. By clicking the button you agree to this.</p>
        <label className="mt-3 block font-medium">Evidence text<textarea aria-describedby="consent" required minLength={3} maxLength={1500} rows={3} value={own} onChange={(e) => setOwn(e.target.value)} className={`${field} font-normal`} /></label>
        <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={save} onChange={(e) => setSave(e.target.checked)} />Save it to my sandbox so it counts in the scores</label>
        <Button type="submit" disabled={locked}>Check my evidence</Button></form>
    </Section>

    <Section title="Ask about a rule" intro="Answers come only from the stored rules. If no rule matches, ProofReady says so.">
      <div className="flex flex-wrap gap-3">{[...SAMPLE_QUESTIONS, OFF_TOPIC_QUESTION].map((q) => <Button key={q} disabled={locked} onClick={() => ask(q)}>{q}</Button>)}</div>
      <form className="mt-5 max-w-2xl" onSubmit={(e) => { e.preventDefault(); ask(question); }}><label className="block font-medium">Your question<input required minLength={3} maxLength={500} value={question} onChange={(e) => setQuestion(e.target.value)} className={`${field} min-h-11 font-normal`} /></label><p className="mt-1 text-sm text-soft">Leave out personal data. The same masking and location terms apply.</p><Button type="submit" className="mt-3" disabled={locked}>Ask</Button></form>
      <Steps steps={askSteps} busy={busy === "ask"} />
      {answer && <div data-testid="ask-answer" aria-live="polite" className={`mt-4 max-w-2xl border-l-4 pl-4 ${answer.type === "possible breach" ? "border-fail" : "border-ink"}`}>
        <p className="text-soft">{asked}</p><p className="mt-1 text-lg">{answer.answer}</p>
        {answer.ruleIds.length > 0 && <p className="mt-2">Source: <RuleTags ids={answer.ruleIds} /></p>}
        <span data-testid="engine"><EngineTag engine={answer.engine} /></span>
        <WhyBox key={asked} id="ASK" reason={answer.reason} ruleIds={answer.ruleIds} confidence={answer.confidence} changeIf={answer.changeIf} /></div>}
    </Section>
  </>;
}
