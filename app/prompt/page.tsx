import type { Metadata } from "next";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PageTitle, Section } from "@/components/ui";
import { List } from "@/components/pages/charts";
import { CopyButton } from "@/components/pages/copy-button";
export const metadata: Metadata = { title: "Build prompt" };
export const dynamic = "force-static";
export default function Page() {
  const raw = readFileSync(join(process.cwd(), "public/master-prompt.md")), text = raw.toString("utf8"), sha = createHash("sha256").update(raw).digest("hex");
  const log = readFileSync(join(process.cwd(), "progress.md"), "utf8");
  return <><PageTitle title="The prompt that built this">ProofReady was built by an AI agent from one written prompt. It is shown here word for word.</PageTitle>
    <Section title="Fingerprint" intro="The SHA-256 of the file, so you can check that the text has not changed."><p className="num break-all">{sha}</p><p className="mt-3 flex flex-wrap items-center gap-4"><a className="link py-2" href="/master-prompt.md">Open the original file</a><CopyButton text={text} label="Copy prompt" /></p></Section>
    <Section title="Tools used"><List items={["Claude Code with Claude Opus 5.6, one lead agent and four builders", "Next.js, TypeScript, Tailwind CSS and Zod", "AI SDK with Groq: gpt-oss-120b and gpt-oss-20b", "Supabase Postgres, Vercel and GitHub", "Playwright for the claim tests"]} /></Section>
    <Section title="Build record" intro="Times are local to the builder, UTC+6."><pre className="num overflow-x-hidden whitespace-pre-wrap break-words border-l-4 border-ink pl-4 text-sm">{log}</pre></Section>
    <Section title="The prompt"><pre id="prompt-text" className="num overflow-x-hidden whitespace-pre-wrap break-words border border-rule bg-sheet p-4 text-sm">{text}</pre></Section></>;
}
