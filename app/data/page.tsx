import type { Metadata } from "next";
import { PageTitle, Section } from "@/components/ui";
import { Flow, List, Table } from "@/components/pages/charts";
import { DataControls } from "@/components/pages/data-controls";
import { SEED, CONTROLS, CROSSWALK, EVIDENCE, QUESTIONS, RULES } from "@/lib/seed";
export const metadata: Metadata = { title: "Your data" };
export default function Page() {
  return <><PageTitle title="What we store, where, and how to remove it">Each visitor gets a private demo. The sample company and all its records are synthetic.</PageTitle>
    <Section title="Export or delete" intro="Both work at once and cover only your own private demo."><DataControls /></Section>
    <Section title="Data model" intro="Two tables in a private database schema. Row-level security is on and there are no public policies, so only our server can read them.">
      <Table label="Tables" head={["Table", "Fields", "Purpose"]} rows={[
        [<code key="a">records</code>, "sandbox, collection, id, data, updated_at", "All working records. The first three fields together identify one record."],
        [<code key="b">audit_log</code>, "seq, sandbox, at, actor, action, payload, prev_hash, hash", "The log. Entries can be added but not edited."]]} /></Section>
    <Section title="Dictionary"><Table label="Data dictionary" head={["Collection", "What one record is", "In the sample"]} rows={[
      ["Company", "The business being checked", SEED.companies.length], ["Frameworks", "A standard, and whether it is in scope", SEED.frameworks.length], ["Deadlines", "A date that makes gaps more urgent", SEED.deadlines.length],
      ["Controls", "A required safeguard with an ID and a weight", CONTROLS.length], ["Crosswalk rows", "Which control in another framework one proof also satisfies", CROSSWALK.length], ["Evidence", "A dated record proving a control works: text, source, date and expiry", EVIDENCE.length],
      ["Gaps", "A failing control with its priority, worked out by code", "Calculated"], ["Questionnaire questions", "A buyer's question and the controls it touches", QUESTIONS.length], ["Answers", "A drafted answer with its evidence IDs", SEED.answers.length],
      ["Approvals", "A decision a person must make, with the reason", SEED.approvals.length], ["Rules", "One rule the code applies", RULES.length], ["Corrections", "An owner's override and why", "Yours only"], ["Runs", "The steps each agent took", SEED.runs.length], ["Settings", "Engine, thresholds and validity periods", SEED.settings.length]]} /></Section>
    <Section title="Sources"><List items={["Sample records written for this demo and labelled Synthetic.", "Rules R1 to R14. Each names its source: a regulation, a framework or a house rule.", "Text you paste. Paste only what you may share, never patient data. It is used to map evidence to controls and for nothing else."]} /></Section>
    <Section title="From input to result"><Flow label="Data lineage" steps={[{ name: "You paste evidence", note: "Purpose is stated before you type", tone: "person" }, { name: "Secrets are masked", note: "Keys, passwords, emails, phone and ID numbers" }, { name: "Reader maps it to controls", note: "Live model or local engine, with a quoted line", tone: "model" }, { name: "Validator checks dates and rules", note: "Code sets status, expiry and rule IDs" }, { name: "Scores and gaps are worked out", note: "Same input, same result" }, { name: "A person approves", note: "Nothing is sent before this", tone: "person" }]} /></Section>
    <Section title="Location and retention"><Table label="Data location" head={["Service", "Where", "What it holds"]} rows={[["Supabase", "Ireland (eu-west-1)", "Your demo records and log"], ["Vercel", "Dublin (dub1)", "Runs the app"], ["Groq", "United States", "Masked text for one request, only when the live model is on"]]} />
      <p className="mt-4 max-w-3xl">Demo data is kept for 30 days. To keep all text in Europe, choose “Local engine only” in <a className="link" href="/admin">admin controls</a>. The server then makes no model calls.</p></Section>
    <Section title="What stays out"><List items={["Patient data (ePHI). Do not paste it here.", "Real personal data in samples.", "Web content and facts without a source.", "Whole tables in a model request."]} /></Section></>;
}
