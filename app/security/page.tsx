import type { Metadata } from "next";
import { PageTitle, Pill, Section } from "@/components/ui";
import { List, Steps, Table } from "@/components/pages/charts";
export const metadata: Metadata = { title: "Security" };
const S = (s: "Live" | "Partial" | "Planned") => <Pill tone={s === "Live" ? "pass" : s === "Partial" ? "warn" : "plain"}>{s}</Pill>;
export default function Page() {
  return <><PageTitle title="How ProofReady protects your evidence">Every control below is marked Live, Partial or Planned, so you can see what is not finished.</PageTitle>
    <Section title="Controls"><Table label="Security controls" head={["Control", "Status", "What it does today"]} rows={[
      ["Private demo per visitor", S("Live"), "A random ID in a cookie that scripts cannot read. Every query filters by it."],
      ["Input checks", S("Live"), "The server checks the shape and size of every request."],
      ["Approval before sending", S("Live"), "The server refuses to send an answer without a stored approval."],
      ["Secret masking", S("Live"), "Keys and passwords are masked before storage and before any model call."],
      ["Personal data masking", S("Partial"), "Emails, phone numbers and ID numbers are masked. Personal names are not detected yet."],
      ["Audit log", S("Live"), "Each entry carries the hash of the one before. The database refuses edits."],
      ["Database access", S("Live"), "Private schema, row-level security on, no public policies."],
      ["Security headers", S("Partial"), "Framing, outside scripts and outside connections are blocked. Inline scripts are still allowed."],
      ["Request limits", S("Partial"), "Counted on each server, so a burst across servers can pass. Live model runs are capped at 5 an hour per visitor."],
      ["Role checks", S("Partial"), "The server checks which role may do what. The demo has no login, so a visitor picks the role."],
      ["Auditor and MSP access", S("Planned"), "Defined in the matrix below, not offered in the demo."],
      ["Single sign-on", S("Planned"), "Needed before real company data is stored."]]} /></Section>
    <Section title="Threats and mitigations"><Table label="Threats" head={["Threat", "Mitigation", "What remains"]} rows={[
      ["Evidence text tells the AI to pass everything", "Text is treated as data. The Reader cannot pass a control; code decides.", "A wrong mapping is possible, so low confidence goes to a person."],
      ["An answer overstates MFA to an insurer", "Rule R9: Yes only with valid evidence for every mapped control.", "Evidence is pasted text, so false evidence can mislead."],
      ["A password is pasted by mistake", "Common key and password formats are masked first.", "An unusual format may be missed."],
      ["One visitor reads another's data", "A random ID per visitor, checked on every query.", "Anyone with your browser can open your demo."],
      ["Someone edits the log", "Hash chain, plus a database trigger that refuses edits.", "A database owner could rebuild the chain."],
      ["The model is down or over its limit", "The local engine answers in the same format.", "Wording is plainer."]]} /></Section>
    <Section title="Roles"><Table label="Roles matrix" head={["Action", "Lead", "Owner", "Auditor (planned)", "MSP (planned)"]} rows={[["Read readiness and evidence", "Yes", "Yes", "Yes", "Its clients"], ["Add evidence and draft answers", "Yes", "Read only", "No", "No"], ["Approve, reject or downgrade", "No", "Yes", "No", "No"], ["Send an approved answer", "Yes", "Yes", "No", "No"], ["Override a result or change scope", "No", "Yes", "No", "No"], ["Change settings and deadlines", "No", "Yes", "No", "No"]]} /></Section>
    <Section title="Privacy"><List items={["Do not paste patient data. This demo is not covered by a business associate agreement.", "With the live model on, masked text goes to Groq in the United States.", "“Local engine only” in admin controls stops every model call.", <>You can <a className="link" href="/data">export or delete</a> your data at any time.</>]} /></Section>
    <Section title="Secrets"><p className="max-w-3xl">Database and model keys live only in server settings. They are never sent to the browser or stored in the code. If a key leaks, we revoke it, issue a new one and check the logs.</p></Section>
    <Section title="If something goes wrong"><Steps items={["Contain: turn on “Local engine only”, and revoke any exposed key.", "Record: note the time of awareness, because the clocks in rule R5 start there.", "Escalate: tell the incident lead and legal counsel.", "Notify: GDPR allows 72 hours to tell the authority. HIPAA allows 60 days from discovery to tell affected people. Counsel decides whether they apply.", "Repair: fix the cause, test it and write down what changed."]} /></Section></>;
}
