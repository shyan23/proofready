import { ButtonLink, Pill, Section, Synthetic } from "@/components/ui";
import { Conflict, ReadinessLedger } from "@/components/product/shared";
import { EVIDENCE } from "@/lib/seed";
import { answerValue } from "@/lib/rules";
import { getState } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export default async function Page() {
  const state = await getState(), q = state.questions[0];
  const value = answerValue(q.controls, (id) => state.controls.find((c) => c.id === id)?.status === "pass");
  const text = (id: string) => EVIDENCE.find((e) => e.id === id)!.text;
  return <>
    <section className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-start">
      <div><h1 className="text-4xl sm:text-5xl">Answer the security questionnaire tonight, and only say yes when you can prove it.</h1>
        <p className="mt-5 max-w-xl text-lg text-soft">ProofReady is for the one person handling SOC 2, HIPAA and cyber insurance at a small company. It turns scattered evidence into scores, ranked gaps and honest answers.</p>
        <div className="mt-7 flex flex-wrap gap-3"><ButtonLink href="/demo-user" look="primary">Try as user</ButtonLink><ButtonLink href="/demo-admin">Try as admin</ButtonLink></div>
        <p className="mt-3 text-sm text-soft">No account needed. You get a private sandbox with sample data.</p></div>
      <div className="border border-ink bg-sheet p-5 sm:p-6"><h2 className="text-lg">Cedarleaf Clinic Software <Synthetic /></h2><p className="mb-4 text-[0.9375rem] text-soft">Readiness on 26 Dec 2026, worked out from {state.evidence.length} evidence records.</p><ReadinessLedger rows={state.readiness} /></div>
    </section>
    <Section title="A policy is a promise. An export is proof." intro="A hospital asks a simple question. The policy suggests one answer and the system shows another.">
      <p className="mb-4 text-xl">“{q.text}”</p><Conflict policy={text("E01")} exportText={text("E02")} ids={["E01", "E02"]} />
      <p className="mt-4 text-lg">ProofReady answers <Pill tone={value === "Yes" ? "pass" : "fail"}>{value}</Pill> {value === "Yes" ? "because a person re-checked and recorded a fresh export." : "because the export wins until a person re-checks it."}</p>
    </Section>
    <Section title="How it works"><ol className="grid gap-x-10 gap-y-6 md:grid-cols-2">{[
      ["Map your evidence", "Paste a policy line or an export. The Reader finds the controls it proves and quotes the line."],
      ["See the blocker first", "Code checks dates and expiry, then ranks gaps by weight, frameworks affected and deadline."],
      ["Draft the answers", "Each answer cites valid evidence. Without full proof it says Partial or No."],
      ["Get the owner's approval", "Nothing is sent until the owner approves. Every decision goes into a log that shows tampering."],
    ].map(([t, b], i) => <li key={t} className="border-t border-ink pt-3"><h3 className="text-lg"><span className="num mr-3">{i + 1}</span>{t}</h3><p className="mt-1 text-soft">{b}</p></li>)}</ol></Section>
    <Section title="What it refuses to do"><ul className="ml-5 max-w-3xl list-disc space-y-2"><li>Say Yes when evidence is missing, undated or expired.</li><li>Certify you. SOC 2 reports come from a licensed CPA firm.</li><li>Give a legal opinion on a possible breach. It shows the clocks and sends you to counsel.</li><li>Send an answer that the owner has not approved.</li></ul>
      <div className="mt-6"><ButtonLink href="/features">Check all nine features</ButtonLink></div></Section>
  </>;
}
