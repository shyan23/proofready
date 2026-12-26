import type { Metadata } from "next";
import { PageTitle, Section } from "@/components/ui";
import { List, Table } from "@/components/pages/charts";
import { CopyButton } from "@/components/pages/copy-button";
export const metadata: Metadata = { title: "Launch kit" };
const message = "Answer the security questionnaire tonight, and only say yes when you can prove it.";
const post = "A hospital sent 150 security questions; your insurer wants MFA proof by Friday. ProofReady shows readiness, the renewal blocker and evidence-backed answers. First questionnaire free.";
const plan = "Weeks 1-2: 10 Austin firms free. Weeks 3-6: 30 via two MSPs. Weeks 7-12: 60 via a broker. Move on when 7 of 10 finish a questionnaire under 3 hours.";
export default function Page() {
  return <><PageTitle title="Launch kit">The words and the plan for the first 100 customers. Copy what you need.</PageTitle>
    <Section title="Message"><blockquote className="mb-4 max-w-3xl border-l-4 border-ink pl-4 text-xl">{message}</blockquote><CopyButton text={message} label="Copy message" /></Section>
    <Section title="Launch post"><blockquote className="mb-4 max-w-3xl border-l-4 border-ink pl-4">{post}</blockquote><CopyButton text={post} label="Copy launch post" /></Section>
    <Section title="Channels"><List items={["Austin meetups", "5 MSPs (managed service providers) on 20% referral", "Insurance brokers", "LinkedIn"]} /></Section>
    <Section title="First 100 customers (Projection)"><Table label="First 100 customers" head={["When", "New firms", "How"]} rows={[["Weeks 1-2", 10, "Austin firms, free"], ["Weeks 3-6", 30, "Via two MSPs"], ["Weeks 7-12", 60, "Via a broker"]]} /><p className="my-4 max-w-3xl">Move on when 7 of 10 finish a questionnaire under 3 hours.</p><CopyButton text={plan} label="Copy plan" /></Section></>;
}
