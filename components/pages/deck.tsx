import type { ReactNode } from "react";
import { DeckKeys } from "./deck-keys";
export type Slide = { title: string; text: string; visual?: ReactNode; caption?: string };
/** Every slide is in the page HTML. Arrow keys and the two buttons only move between them. */
export function Deck({ slides, label }: { slides: Slide[]; label: string }) {
  return <div>
    <DeckKeys count={slides.length} />
    <ol aria-label={label} className="mt-4 space-y-6">{slides.map((s, i) => <li key={s.title} id={`slide-${i + 1}`} tabIndex={-1} className="scroll-mt-20 border border-ink bg-sheet">
      <div className="grid items-center gap-6 p-6 sm:p-10 md:min-h-[26rem] md:grid-cols-2">
        <div><h2 className="text-2xl sm:text-3xl">{s.title}</h2><p className="mt-4 text-lg">{s.text}</p></div>
        {s.visual && <figure className="min-w-0">{s.visual}{s.caption && <figcaption className="mt-3 text-sm text-soft">{s.caption}</figcaption>}</figure>}
      </div><p className="border-t border-rule px-6 py-2 text-sm text-soft">Slide {i + 1} of {slides.length}</p></li>)}</ol>
  </div>;
}
