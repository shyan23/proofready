"use client";
import { useState } from "react";
import { Button } from "@/components/ui";
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, set] = useState<"idle" | "done" | "failed">("idle");
  return <span className="inline-flex flex-wrap items-center gap-3">
    <Button onClick={async () => { try { await navigator.clipboard.writeText(text); set("done"); } catch { set("failed"); } }}>{label}</Button>
    <span role="status" className="text-sm text-soft">{state === "done" ? "Copied" : state === "failed" ? "Your browser blocked copying. Select the text instead." : ""}</span></span>;
}
