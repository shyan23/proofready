"use client";
import { useState } from "react";
import { act } from "@/lib/api";
import { Button, Notice } from "@/components/ui";
export function DataControls() {
  const [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const erase = async () => {
    setBusy(true); const r = await act("lead", { type: "reset" }); setBusy(false); setAsk(false);
    setMsg(r.ok ? { ok: true, text: "Your demo data was deleted. The next page you open starts from the sample company." } : { ok: false, text: r.error });
  };
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-3">
      <a href="/api/export" download="proofready-export.json" className="inline-flex min-h-11 items-center rounded-sm border border-ink bg-ink px-4 py-2 text-[0.9375rem] font-medium text-white hover:bg-black">Export my data</a>
      {!ask && <Button look="danger" onClick={() => { setAsk(true); setMsg(null); }}>Delete my data</Button>}
    </div>
    {ask && <div role="group" aria-label="Confirm deletion" className="border-l-4 border-fail pl-4"><p>This erases every record and log entry in your private demo. It cannot be undone.</p>
      <div className="mt-3 flex flex-wrap gap-3"><Button look="danger" busy={busy} onClick={erase}>{busy ? "Deleting" : "Delete everything"}</Button><Button onClick={() => setAsk(false)}>Keep my data</Button></div></div>}
    {msg && <Notice tone={msg.ok ? "pass" : "fail"}>{msg.text}</Notice>}
  </div>;
}
