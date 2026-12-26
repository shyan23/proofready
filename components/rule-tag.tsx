"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { RULES } from "@/lib/seed";
/** A rule ID that opens the rule's text. The dialog lives in <body>, so a tag is valid inside any paragraph. */
export function RuleTag({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const rule = RULES.find((r) => r.id === id);
  if (!rule) return <span className="num">{id}</span>;
  return <>
    <button type="button" className="num link mr-2 px-0.5 py-0.5" aria-haspopup="dialog" aria-label={`Open rule ${id}: ${rule.title}`} onClick={() => setOpen(true)}>{id}</button>
    {open && createPortal(<dialog ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={() => setOpen(false)} aria-label={`Rule ${id}`} className="m-auto w-[min(34rem,92vw)] rounded-sm border border-ink bg-sheet p-6 text-left font-sans text-base text-ink backdrop:bg-black/40">
      <h2 className="text-xl">{rule.id}: {rule.title}</h2><p className="mt-3">{rule.text}</p><p className="mt-3 text-soft">Source: {rule.source}</p>
      <form method="dialog" className="mt-5"><button className="min-h-11 rounded-sm border border-ink bg-ink px-4 font-medium text-white">Close rule</button></form>
    </dialog>, document.body)}
  </>;
}
export const RuleTags = ({ ids }: { ids: string[] }) => <>{ids.map((i) => <RuleTag key={i} id={i} />)}</>;
