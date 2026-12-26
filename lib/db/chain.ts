import "server-only";
import { createHash } from "node:crypto";
import type { AuditEntry, VerifyResult } from "../types";
export const GENESIS = "0".repeat(64);
export function hashEntry(e: Omit<AuditEntry, "hash">): string {
  return createHash("sha256").update(JSON.stringify([e.prev_hash, e.seq, e.at, e.actor, e.action, e.payload])).digest("hex");
}
export function append(prev: AuditEntry | null, actor: string, action: string, payload: string, at: string): AuditEntry {
  const base = { seq: (prev?.seq ?? 0) + 1, at, actor, action, payload, prev_hash: prev?.hash ?? GENESIS };
  return { ...base, hash: hashEntry(base) };
}
export function verify(entries: AuditEntry[]): VerifyResult {
  let prev = GENESIS;
  for (const [i, e] of entries.entries()) {
    if (e.seq !== i + 1 || e.prev_hash !== prev || hashEntry(e) !== e.hash)
      return { valid: false, count: entries.length, brokenSeq: e.seq, message: `Chain broken at entry ${e.seq}: its content no longer matches its stored hash.` };
    prev = e.hash;
  }
  return { valid: true, count: entries.length, brokenSeq: null, message: `Chain valid. ${entries.length} entries checked.` };
}
export function genesisEntries(): AuditEntry[] {
  const at = new Date().toISOString(), out: AuditEntry[] = [];
  for (const [action, payload] of [
    ["sandbox_created", "Private sandbox opened with synthetic data"],
    ["sample_loaded", "Cedarleaf Clinic Software: 18 evidence items, 30 crosswalk rows, 12 questions"],
    ["secrets_masked", "Evidence E07: 1 fake password masked before storage"],
  ]) out.push(append(out.at(-1) ?? null, "System", action, payload, at));
  return out;
}
