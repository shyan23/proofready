import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { fmtDate } from "@/lib/rules";

const base = "inline-flex min-h-11 items-center justify-center rounded-sm border px-4 py-2 text-[0.9375rem] font-medium disabled:opacity-55";
const look = { primary: "border-ink bg-ink text-white hover:bg-black", plain: "border-ink bg-sheet text-ink hover:bg-wash", danger: "border-fail bg-sheet text-fail hover:bg-fail-wash" };
export type Look = keyof typeof look;
export function Button({ look: l = "plain", busy, children, className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; busy?: boolean }) {
  return <button type="button" aria-busy={busy || undefined} {...p} disabled={p.disabled || busy} className={`${base} ${look[l]} ${className}`}>{children}</button>;
}
export function ButtonLink({ href, look: l = "plain", children }: { href: string; look?: Look; children: ReactNode }) {
  return <Link href={href} className={`${base} ${look[l]}`}>{children}</Link>;
}
/** One h1 per page. */
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="mb-8 max-w-3xl"><h1 className="text-3xl sm:text-4xl">{title}</h1>{children && <div className="mt-3 text-lg text-soft">{children}</div>}</header>;
}
export function Section({ id, title, intro, children }: { id?: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return <section id={id} className="mt-12 scroll-mt-20 first:mt-0"><h2 className="text-xl sm:text-2xl">{title}</h2>{intro && <p className="mt-2 max-w-3xl text-soft">{intro}</p>}<div className="mt-4">{children}</div></section>;
}
const tones = { pass: "bg-pass-wash text-pass", warn: "bg-warn-wash text-warn", fail: "bg-fail-wash text-fail", plain: "bg-wash text-ink" };
export type Tone = keyof typeof tones;
export function Pill({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-block rounded-sm px-2 py-0.5 text-sm font-medium ${tones[tone]}`}>{children}</span>;
}
/** The right colour for any status word used in the product. */
export function toneOf(s: string): Tone {
  if (["pass", "Pass", "valid", "Yes", "approved", "Live"].includes(s)) return "pass";
  if (["expiring", "Partial", "pending", "Needs human answer", "needs a person"].includes(s)) return "warn";
  if (["fail", "Fail", "expired", "rejected", "No", "shows failure", "possible breach"].includes(s)) return "fail";
  return "plain";
}
export const Synthetic = () => <Pill>Synthetic</Pill>;
export const EngineTag = ({ engine }: { engine: string }) => <span className="text-sm text-soft">Engine: <strong className="font-medium text-ink">{engine}</strong></span>;
/** Wide tables scroll inside this box, never the page. */
export const TableBox = ({ label, children }: { label: string; children: ReactNode }) => <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>{children}</div>;
export function Notice({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <div role={tone === "fail" ? "alert" : "status"} className={`rounded-sm px-4 py-3 ${tones[tone]}`}>{children}</div>;
}
/** "Why this?" is required on every result. */
export function Why({ reason, rules, confidence, changeIf }: { reason: string; rules: ReactNode; confidence: number | null; changeIf: string }) {
  return <details className="mt-2 text-[0.9375rem]"><summary className="link w-fit py-1">Why this?</summary>
    <dl className="mt-1 grid gap-x-4 gap-y-1 border-l-2 border-rule pl-3 sm:grid-cols-[9rem_1fr]"><dt className="text-soft">Reason</dt><dd>{reason}</dd><dt className="text-soft">Rules</dt><dd>{rules}</dd><dt className="text-soft">Confidence</dt><dd>{confidence === null ? "Exact, worked out by code" : `${Math.round(confidence * 100)}%`}</dd><dt className="text-soft">What would change it</dt><dd>{changeIf}</dd></dl></details>;
}
export const DateText = ({ d }: { d: string | null }) => <span className="num whitespace-nowrap">{fmtDate(d)}</span>;
/** The score bar. Its width transition is the one motion in the product. */
export function ScoreBar({ pct, label }: { pct: number; label: string }) {
  return <div role="img" aria-label={label} className="h-3 w-full border border-ink bg-sheet"><div className={`h-full transition-[width] duration-700 ease-out ${pct >= 80 ? "bg-pass" : pct >= 60 ? "bg-warn" : "bg-fail"}`} style={{ width: `${pct}%` }} /></div>;
}
