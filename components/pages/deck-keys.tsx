"use client";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui";
export function DeckKeys({ count }: { count: number }) {
  const [at, setAt] = useState(1);
  const go = useCallback((n: number) => {
    const to = Math.min(count, Math.max(1, n)), el = document.getElementById(`slide-${to}`);
    setAt(to); el?.scrollIntoView({ block: "start" }); el?.focus({ preventScroll: true });
  }, [count]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest?.("input,textarea,select,[role=region]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
    };
    document.addEventListener("keydown", key); return () => document.removeEventListener("keydown", key);
  }, [at, go]);
  return <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-rule bg-paper py-2">
    <Button onClick={() => go(at - 1)} disabled={at === 1}>Previous slide</Button><Button onClick={() => go(at + 1)} disabled={at === count}>Next slide</Button>
    <span className="text-sm text-soft">Slide {at} of {count}. The left and right arrow keys work too.</span></div>;
}
