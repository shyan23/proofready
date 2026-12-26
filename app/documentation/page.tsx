import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, Section } from "@/components/ui";
import { List, Steps, Table } from "@/components/pages/charts";
import { RULES } from "@/lib/seed";
export const metadata: Metadata = { title: "Documentation" };
const Code = ({ children, label }: { children: string; label: string }) => <pre tabIndex={0} role="region" aria-label={label} className="num mt-3 overflow-x-auto border border-rule bg-sheet p-4 text-sm">{children}</pre>;
export default function Page() {
  return <><PageTitle title="Documentation">Start in five minutes with the sample company, then paste your own evidence.</PageTitle>
    <Section title="Quick start"><Steps items={[<>Open the <Link className="link" href="/app">workspace</Link>. The sample company is already loaded.</>, "Read the three readiness scores, then open the first gap's score to see the sum.", "Mark Admin MFA as Fixed and watch SOC 2 move from 72.5% to 80.0%.", <>Open the <Link className="link" href="/app/questionnaire">questionnaire</Link> and choose Draft answers.</>, <>Approve an answer as the CEO in the <Link className="link" href="/demo-admin">admin demo</Link>.</>]} /></Section>
    <Section title="User guide"><List items={["Add evidence: paste text with a date and choose Map. Undated text is rejected (R12).", "Readiness: the weight of passing controls divided by the weight of all in-scope controls. Critical counts 3, high 2, normal 1.", "Gaps: weight × frameworks affected × urgency. Urgency is 2.0 within 30 days, 1.5 within 90, otherwise 1.0.", "Answers: Yes needs valid evidence for every mapped control. Partial means some, No means none.", "Questions: ask about a rule. If none matches, ProofReady says so and points you to a person.", "Every result has “Why this?”, and you can contest it."]} /></Section>
    <Section title="Admin guide"><List items={["Approve or reject each waiting item with a reason. You can also lower an answer, never raise it.", "Override a sample result with a reason. The next similar case uses your correction and names it.", "Delete a correction to stop it being used.", "Change validity periods, deadlines or scope. Scores and gaps update at once.", "“Local engine only” stops every model call.", <>Check the log for changes on the <Link className="link" href="/audit">audit page</Link>.</>]} /></Section>
    <Section title="API examples" intro="The site uses these addresses. They act only on the private demo tied to your cookie.">
      <h3 className="mt-2">Make a change</h3><Code label="Action example">{`POST /api/action
{"role":"lead","action":{"type":"fix_gap","controlId":"CC6.1"}}

{"ok":true,"state":{...}}`}</Code>
      <h3 className="mt-6">Decide an approval</h3><Code label="Approval example">{`POST /api/action
{"role":"owner","action":{"type":"decide","approvalId":"AP-Q3",
 "decision":"approved","reason":"Matches the evidence"}}`}</Code>
      <h3 className="mt-6">Ask a question</h3><Code label="Run example">{`POST /api/run
{"kind":"ask","question":"How long is an access review valid?"}

{"type":"step","step":{"agent":"Reader",...}}
{"type":"result","result":{"type":"answer","ruleIds":["R2"],...},"state":{...}}`}</Code>
      <p className="mt-3 text-soft">The reply arrives as one JSON object per line. Other addresses: <code>GET /api/audit</code> for the log and <code>GET /api/export</code> for all your data.</p></Section>
    <Section id="rules" title="Rules"><Table label="Rules" head={["ID", "Rule", "Source"]} rows={RULES.map((r) => [<code key="i" id={r.id}>{r.id}</code>, r.text, r.source])} /></Section>
    <Section title="Known limits"><List items={["Not an audit, a certification or legal advice.", "Weights and several validity periods are house rules.", "The demo holds a subset of each framework's controls.", "Evidence is pasted text. ProofReady does not connect to your systems or check that the text is true.", "Personal names are not masked. Remove them before you paste.", "There is no login, so do not enter real company secrets.", "The demo date is fixed at 26 Dec 2026."]} /></Section></>;
}
