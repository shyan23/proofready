import type { Metadata } from "next";
import { PageTitle, Section } from "@/components/ui";
import { Flow, List, Steps, Table } from "@/components/pages/charts";
import { AGENTS, LIMITS } from "@/lib/agents";
export const metadata: Metadata = { title: "Architecture" };
function SystemDiagram() {
  const box = (x: number, y: number, w: number, a: string, b: string, f = "#fff") => <g transform={`translate(${x} ${y})`}><rect width={w} height="62" fill={f} stroke="#23282c" /><text x="12" y="26" fontWeight="600" fontSize="15">{a}</text><text x="12" y="46" fontSize="13" fill="#545d63">{b}</text></g>;
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="System diagram"><svg viewBox="0 0 760 270" className="min-w-[44rem]" role="img" aria-label="The browser calls the Next.js server in Dublin. The server runs code rules, stores records in Supabase in Ireland, and sends masked text to Groq in the United States. If Groq fails, the local engine answers." fontFamily="var(--font-plex-sans), sans-serif" fill="#23282c">
    {box(1, 100, 190, "Browser", "Pages and buttons")}{box(280, 100, 210, "Next.js server", "Vercel, Dublin")}{box(560, 1, 198, "Groq models", "United States, masked text", "#eef2f2")}{box(560, 100, 198, "Supabase Postgres", "Ireland, records and log")}{box(560, 200, 198, "Local engine", "Same server, no network")}
    <g stroke="#23282c" strokeWidth="1.5" fill="none"><path d="M191 131h85m-6-5 6 5-6 5M490 131h66m-6-5 6 5-6 5M490 115l66-78m-7 2 7-2v8" /><path d="M490 147l66 78m0-8v8l-7-2" strokeDasharray="5 4" /></g><text x="500" y="205" fontSize="13" fill="#545d63" textAnchor="end">On any model failure</text></svg></div>;
}
export default function Page() {
  return <><PageTitle title="The model reads. Code decides.">A language model maps text and drafts wording. Every score, date, rank and Yes comes from code that gives the same result each time.</PageTitle>
    <Section title="System"><SystemDiagram /></Section>
    <Section title="Agents" intro="The orchestrator calls them in order and shows each step on screen.">
      <Flow label="Agents" steps={[...AGENTS.map((a) => ({ name: `${a.name}: ${a.job.toLowerCase()}`, note: `${a.engine}. ${a.limit.split(";")[0]}.`, tone: a.model ? "model" as const : "code" as const })), { name: "Owner: approves", note: "A person. Nothing is sent before this.", tone: "person" as const }]} />
      <p className="mt-2 text-sm text-soft">Grey boxes use a model, white boxes are code, amber is a person.</p>
      <div className="mt-6"><Table label="Agent registry" head={["Agent", "Engine", "Input", "Tools", "Output", "Limit", "Hands over when"]} rows={AGENTS.map((a) => [a.name, a.model ? <span key="m">{a.engine}<br /><code className="text-sm">{a.model}</code></span> : a.engine, a.input, a.tools.join(", "), a.output, a.limit, a.escalate])} /></div>
      <p className="mt-4 max-w-3xl">Limits: {LIMITS.modelCallsPerRun} model calls per run, {LIMITS.timeoutSeconds} seconds each, {LIMITS.maxOutputTokens} output tokens, {LIMITS.liveRunsPerHour} live runs per visitor per hour.</p></Section>
    <Section title="One request, end to end" intro="Drafting the hospital questionnaire."><Steps items={["The browser posts the questionnaire ID. The server checks the request, the visitor's private ID and the limits.", "The server loads that visitor's records and works out which controls pass.", "Code sets Yes, Partial, No or Needs human answer for all 12 questions.", "The Drafter gets the questions and valid evidence, and writes the wording in one call.", "The output is checked: right shape, real evidence IDs, and no Yes that breaks R9.", "The answers, the approvals and the log entry are saved together.", "The screen shows each step, the engine used and the queue for the owner."]} /></Section>
    <Section title="Decisions and trade-offs"><Table label="Decisions" head={["Decision", "Why", "What it costs"]} rows={[
      ["The demo runs on a fixed date, 26 Dec 2026", "Deadlines and expiry never drift, so results can be checked.", "It does not follow today's date."],
      ["Marking a gap as fixed adds a synthetic re-check record", "The control passes because of evidence, not a switch (R11).", "A real company would attach the new export."],
      ["Frameworks out of scope still count in gap priority", "One fix helps later work too; the access review counts SOC 2 and ISO.", "Priority can look higher than today's scope needs."],
      ["Exports and reports are valid for 12 months", "The rules set no period for them, so we reuse the policy period.", "Some auditors will want fresher exports."],
      ["One log chain per visitor", "Your chain can be checked and deleted alone.", "There is no single chain across visitors."],
      ["Local engine as fallback", "The product works when the model does not.", "Keyword matching reads unusual wording less well."],
      ["The HIPAA backup crosswalk row starts unapproved", "It shows rule R10: one proof counts twice only after a person agrees.", "HIPAA readiness starts lower."],
      ["All 12 answers drafted in one call", "It saves the daily model allowance.", "If the call fails, all wording comes from the local engine."],
      ["No login in the demo", "Anyone can check the claims.", "Roles are chosen, not proven."]]} /></Section>
    <Section title="When something fails"><List items={["Model limit or key refused: one more try with a backup key, then the local engine.", "Model timeout or an answer that fails its check: the local engine.", "Database unreachable: sample data is shown, with a message that changes cannot be saved.", "Confidence below 0.7: the item goes to a person.", "Text describing a possible breach: the flow stops and shows the R5 clocks (R14)."]} /></Section></>;
}
