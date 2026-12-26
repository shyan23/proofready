import type { Metadata } from "next";
import { AuditLog } from "@/components/ops/audit-log";
import { PageTitle, Pill, Section, TableBox } from "@/components/ui";
import { BIAS, CLAIMS, EVALS, ROUTES } from "@/lib/evidence";
import { FEATURES } from "@/lib/features";
import { fmtTime } from "@/lib/rules";
export const metadata: Metadata = { title: "Audit log" };
const Result = ({ pass }: { pass: boolean | undefined }) => pass === undefined ? <Pill>Not tested yet</Pill> : <Pill tone={pass ? "pass" : "fail"}>{pass ? "Pass" : "Fail"}</Pill>;
const Meta = ({ f }: { f: { at: string | null; commit: string | null; results: { pass: boolean }[] } }) => <p className="mb-3 text-soft">{f.at ? `${f.results.filter((r) => r.pass).length} of ${f.results.length} passed. Tested ${fmtTime(f.at)}${f.commit ? `, commit ${f.commit}` : ""}.` : "Not tested yet."}</p>;
const RISKS: [string, string, string, string, string][] = [
  ["An answer overstates MFA to an insurer", "Medium", "High", "R9 and R11 are applied by code, then the owner approves", "Owner"],
  ["The model maps evidence to the wrong control", "Medium", "Medium", "Quote shown beside each mapping; low confidence goes to a person", "Lead"],
  ["Pasted text tries to give the model orders", "Medium", "High", "Text is treated as data; code decides every status", "Lead"],
  ["A pasted password is stored or sent", "Medium", "High", "Known key and password patterns are masked first; unusual formats may be missed", "Lead"],
  ["Someone pastes real patient data", "Low", "High", "The input asks for none; pattern masking cannot catch everything", "Lead"],
  ["The AI provider is down or at its limit", "High", "Low", "Backup key, then the local engine with the same output shape", "Operator"],
  ["A visitor treats a score as a certificate", "Medium", "High", "R13 and a notice on every page say it is not one", "Owner"],
  ["The database operator rewrites the whole log", "Low", "High", "The chain shows single edits; copies kept elsewhere are planned", "Operator"],
];
export default function Page() {
  return <><PageTitle title="Check our work">Every change in your sandbox is logged and linked to the entry before it. Test results below include any failures.</PageTitle>
    <Section title="Live log" intro="Verify chain recalculates every hash. Simulate tampering changes one entry in a copy."><AuditLog /></Section>
    <Section title="Claim tests"><Meta f={CLAIMS} /><TableBox label="Claim tests"><table className="ledger min-w-[36rem]"><thead><tr><th>Claim</th><th>Result</th><th>Detail</th></tr></thead><tbody>{FEATURES.map((f) => { const r = CLAIMS.results.find((x) => x.id === f.id); return <tr key={f.id}><td><span className="num">{f.id}</span> {f.name}</td><td><Result pass={r?.pass} /></td><td>{r?.detail ?? "No result recorded"}</td></tr>; })}</tbody></table></TableBox></Section>
    <Section title="Page checks"><Meta f={ROUTES} />{ROUTES.results.length > 0 && <TableBox label="Page checks"><table className="ledger min-w-[36rem]"><thead><tr><th>Page</th><th>Status</th><th>Result</th><th>Detail</th></tr></thead><tbody>{ROUTES.results.map((r) => <tr key={r.route}><td className="num">{r.route}</td><td className="num">{r.status}</td><td><Result pass={r.pass} /></td><td>{r.detail}</td></tr>)}</tbody></table></TableBox>}</Section>
    <Section title="AI evaluation" intro="Cases with known answers: normal, edge, prompt injection and one that must be refused."><Meta f={EVALS} />{EVALS.results.length > 0 && <TableBox label="AI evaluation"><table className="ledger min-w-[56rem]"><thead><tr><th>Case</th><th>Type</th><th>Input</th><th>Expected</th><th>Actual</th><th>Result</th><th>Engine</th></tr></thead><tbody>{EVALS.results.map((r, i) => <tr key={`${r.id}-${i}`}><td className="num">{r.id}</td><td>{r.kind}</td><td>{r.input}</td><td>{r.expected}</td><td>{r.actual}</td><td><Result pass={r.pass} /></td><td>{r.engine}</td></tr>)}</tbody></table></TableBox>}</Section>
    <Section title="Bias check" intro="The same evidence in plain or technical words, or with another vendor name, must map to the same controls."><Meta f={BIAS} />{BIAS.results.length > 0 && <TableBox label="Bias check"><table className="ledger min-w-[48rem]"><thead><tr><th>Pair</th><th>First wording</th><th>Second wording</th><th>Controls</th><th>Result</th></tr></thead><tbody>{BIAS.results.map((r) => <tr key={r.id}><td className="num">{r.id}</td><td>{r.a}</td><td>{r.b}</td><td>{r.controlsA.join(", ") || "None"} / {r.controlsB.join(", ") || "None"}</td><td><Result pass={r.pass} /></td></tr>)}</tbody></table></TableBox>}</Section>
    <Section title="Risk register"><TableBox label="Risk register"><table className="ledger min-w-[48rem]"><thead><tr><th>Risk</th><th>Likelihood</th><th>Impact</th><th>What we do</th><th>Owner</th></tr></thead><tbody>{RISKS.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></TableBox></Section></>;
}
