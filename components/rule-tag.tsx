"use client";
import { useRef } from "react";
import { RULES } from "@/lib/seed";
/** A rule ID that opens the rule's text. */
export function RuleTag({ id }: { id: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const rule = RULES.find((r) => r.id === id);
  if (!rule) return <span className="num">{id}</span>;
  return <>
    <button type="button" className="num link mr-2 px-0.5 py-0.5" aria-label={`Open rule ${id}: ${rule.title}`} onClick={() => ref.current?.showModal()}>{id}</button>
    <dialog ref={ref} aria-label={`Rule ${id}`} className="m-auto w-[min(34rem,92vw)] rounded-sm border border-ink bg-sheet p-6 text-left font-sans text-base text-ink backdrop:bg-black/40">
      <h2 className="text-xl">{rule.id}: {rule.title}</h2><p className="mt-3">{rule.text}</p><p className="mt-3 text-soft">Source: {rule.source}</p>
      <form method="dialog" className="mt-5"><button className="min-h-11 rounded-sm border border-ink bg-ink px-4 font-medium text-white">Close rule</button></form>
    </dialog>
  </>;
}
export const RuleTags = ({ ids }: { ids: string[] }) => <>{ids.map((i) => <RuleTag key={i} id={i} />)}</>;
