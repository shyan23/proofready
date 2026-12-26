"use client";
import { useEffect, useState } from "react";
import { Button, Notice, TableBox } from "@/components/ui";
import { checkAudit, getAudit } from "@/lib/api";
import { fmtTime } from "@/lib/rules";
import type { AuditEntry, VerifyResult } from "@/lib/types";
export function AuditLog() {
  const [log, setLog] = useState<AuditEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [copy, setCopy] = useState<AuditEntry[] | null>(null);
  const [res, setRes] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"verify" | "tamper" | null>(null);
  useEffect(() => { let on = true; getAudit().then((e) => { if (on) setLog(e); }, () => { if (on) { setLog([]); setFailed(true); } }); return () => { on = false; }; }, []);
  async function check(op: "verify" | "tamper") {
    setBusy(op); setError(null);
    const r = await checkAudit(op);
    if ("error" in r) setError(r.error);
    else {
      if (op === "tamper") { try { setLog(await getAudit()); } catch { /* keep the log already shown */ } setCopy(r.entries); } else { setLog(r.entries); setCopy(null); }
      setFailed(false); setRes(r.result);
    }
    setBusy(null);
  }
  const rows = copy ?? log ?? [];
  return <><div className="flex flex-wrap gap-3"><Button look="primary" busy={busy === "verify"} disabled={busy !== null} onClick={() => check("verify")}>Verify chain</Button><Button busy={busy === "tamper"} disabled={busy !== null} onClick={() => check("tamper")}>Simulate tampering</Button></div>
    <div className="mt-4 space-y-2" aria-live="polite">{error && <Notice tone="fail">{error}</Notice>}{res && <div data-testid="chain-result"><Notice tone={res.valid ? "pass" : "fail"}>{res.message} {res.count} entries checked.{copy && " This was a copy; your real log is unchanged."}</Notice></div>}</div>
    {log === null && !copy ? <p className="mt-4 text-soft">Loading the log.</p> : rows.length === 0 ? <p className="mt-4 text-soft">{failed ? "The log could not be loaded. Choose Verify chain to try again." : "No entries yet. Load the sample company in the workspace to write the first one."}</p> :
      <TableBox label="Audit log"><table className="ledger mt-4 min-w-[52rem]"><thead><tr><th>Entry</th><th>Time</th><th>Who</th><th>Action</th><th>Details</th><th>Hash</th></tr></thead><tbody>{[...rows].sort((a, b) => b.seq - a.seq).map((e) => { const hit = copy && res?.brokenSeq === e.seq, was = hit ? log?.find((x) => x.seq === e.seq) : null;
        return <tr key={e.seq} data-testid={hit ? "tampered-row" : undefined} className={hit ? "bg-fail-wash" : ""}><td className="num">{e.seq}</td><td className="whitespace-nowrap">{fmtTime(e.at)}</td><td>{e.actor}</td><td>{e.action}</td><td className="max-w-md break-words">{was ? <><span className="block">Was: {was.payload}</span><strong className="block text-fail">Now: {e.payload}</strong></> : e.payload}</td><td className="num" title={e.hash}>{e.hash.slice(0, 12)}</td></tr>; })}</tbody></table></TableBox>}</>;
}
