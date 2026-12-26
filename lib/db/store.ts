import "server-only";
import type postgres from "postgres";
import { cookies } from "next/headers";
import { SEED } from "../seed";
import { deriveState, maskSecrets } from "../rules";
import type { AppState, AuditEntry, Collection, RawState } from "../types";
import { append, genesisEntries } from "./chain";
import { db } from "./client";

export class Refused extends Error { constructor(message: string, public status = 400) { super(message); } }
export const NOT_SAVED = "The database cannot be reached, so changes cannot be saved right now. The sample data is still shown.";

const KEYS = Object.keys(SEED) as Collection[];
type Item = { id: string };
const items = (raw: RawState, c: Collection) => raw[c] as unknown as Item[];
/** The seed with the fake password already masked. The unmasked text never leaves this function. */
export function freshSeed(): RawState {
  const s = structuredClone(SEED);
  s.evidence = s.evidence.map((e) => ({ ...e, text: maskSecrets(e.text).text }));
  s.gaps = deriveState(s).gaps;
  return s;
}
const view = (raw: RawState, saved: boolean): AppState => {
  const s = deriveState(raw, saved), n = (id: string) => Number(id.replace(/\D/g, ""));
  return { ...s, runs: [...s.runs].sort((a, b) => b.at.localeCompare(a.at)), answers: [...s.answers].sort((a, b) => n(a.id) - n(b.id)) };
};

type Row = { collection: Collection; id: string; data: Item };
function toRaw(rows: Row[]): RawState {
  const raw = Object.fromEntries(KEYS.map((k) => [k, []])) as unknown as RawState;
  for (const r of rows) if (raw[r.collection]) items(raw, r.collection).push(r.data);
  for (const k of KEYS) {
    const order = new Map(items(SEED, k).map((x, i) => [x.id, i]));
    items(raw, k).sort((a, b) => (order.get(a.id) ?? 1e6) - (order.get(b.id) ?? 1e6)); // stable: new rows keep time order
  }
  return raw;
}
type Q = postgres.Sql | postgres.TransactionSql;
const load = (q: Q, sandbox: string) => q<Row[]>`select collection, id, data from proofready.records where sandbox = ${sandbox} order by updated_at, id`;

export async function sandboxId(): Promise<string> {
  const v = (await cookies()).get("pr_sandbox")?.value;
  if (!v || !/^[0-9a-f-]{36}$/.test(v)) throw new Refused("No sandbox found. Allow cookies for this site and reload the page.", 401);
  return v;
}

let downUntil = 0;
/** Reads give up after 12 seconds and the page falls back to the sample data. */
const inTime = <T>(p: Promise<T>): Promise<T> => { let t: NodeJS.Timeout; return Promise.race([p, new Promise<T>((_, no) => { t = setTimeout(() => no(Object.assign(new Error("slow"), { code: "READ_TIMEOUT" })), 12_000); })]).finally(() => clearTimeout(t)); };
async function guard<T>(fn: () => Promise<T>): Promise<T> {
  if (Date.now() < downUntil) throw new Refused(NOT_SAVED, 503);
  try { return await fn(); } catch (e) {
    if (e instanceof Refused) throw e;
    const code = String((e as { code?: string }).code ?? "");
    if (/CONNECT|ENOTFOUND|ECONN|ETIMEDOUT/.test(code)) downUntil = Date.now() + 15_000;
    console.error("database error", code || (e as Error).name);
    throw new Refused(NOT_SAVED, 503);
  }
}

export async function loadRaw(sandbox: string): Promise<{ raw: RawState; saved: boolean }> {
  for (const _try of [1, 2]) try {
    void _try;
    const rows = await guard(() => inTime(db().begin((q) => load(q, sandbox)) as unknown as Promise<Row[]>));
    return { raw: rows.length ? toRaw(rows) : freshSeed(), saved: true };
  } catch { /* one more try, then the sample data */ }
  return { raw: freshSeed(), saved: false };
}
/** The visitor's records, or the seed when the sandbox is new. */
export async function getState(): Promise<AppState> {
  let id: string;
  try { id = await sandboxId(); } catch { return view(freshSeed(), true); }
  const { raw, saved } = await loadRaw(id);
  return view(raw, saved);
}

async function insertLog(q: Q, sandbox: string, entries: AuditEntry[]) {
  await q`insert into proofready.audit_log ${q(entries.map((e) => ({ ...e, sandbox })), "seq", "sandbox", "at", "actor", "action", "payload", "prev_hash", "hash")}`;
}
async function upsert(q: Q, sandbox: string, rows: Row[]) {
  if (!rows.length) return;
  await q`insert into proofready.records (sandbox, collection, id, data)
    select ${sandbox}, x->>'collection', x->>'id', x->'data' from jsonb_array_elements(${q.json(rows as unknown as postgres.JSONValue)}) x
    on conflict (sandbox, collection, id) do update set data = excluded.data, updated_at = clock_timestamp()`;
}
const allRows = (raw: RawState): Row[] => KEYS.flatMap((collection) => items(raw, collection).map((data) => ({ collection, id: data.id, data })));

async function ensure(q: Q, sandbox: string): Promise<RawState> {
  const rows = await load(q, sandbox);
  if (rows.length) return toRaw(rows);
  // retention: sandboxes untouched for 30 days are erased when a new one opens
  const old = await q<{ sandbox: string }[]>`select sandbox from proofready.records group by sandbox having max(updated_at) < now() - interval '30 days' limit 20`;
  if (old.length) await erase(q, old.map((o) => o.sandbox));
  const raw = freshSeed();
  await upsert(q, sandbox, allRows(raw));
  const has = await q`select 1 from proofready.audit_log where sandbox = ${sandbox} limit 1`;
  if (!has.length) await insertLog(q, sandbox, genesisEntries());
  return raw;
}
async function erase(q: Q, ids: string[]) {
  await q`select set_config('proofready.purge', 'on', true)`;
  await q`delete from proofready.audit_log where sandbox = any(${ids})`;
  await q`delete from proofready.records where sandbox = any(${ids})`;
  await q`select set_config('proofready.purge', 'off', true)`;
}
export async function resetSandbox(): Promise<AppState> {
  const id = await sandboxId();
  await guard(() => db().begin(async (q) => { await q`select pg_advisory_xact_lock(hashtext(${id}))`; await erase(q, [id]); }));
  return view(freshSeed(), true);
}

export type Log = { actor: string; action: string; payload: string };
/** Runs a pure change, then saves the changed records and the log entries in one transaction. */
export async function mutate<T>(change: (raw: RawState) => { logs: Log[]; out: T }): Promise<{ state: AppState; out: T }> {
  const id = await sandboxId();
  return guard(() => db().begin(async (q) => {
    await q`select pg_advisory_xact_lock(hashtext(${id}))`;
    const raw = await ensure(q, id);
    const before = new Map(allRows(raw).map((r) => [`${r.collection}\n${r.id}`, JSON.stringify(r.data)]));
    const { logs, out } = change(raw);
    raw.gaps = deriveState(raw).gaps;
    const after = allRows(raw), keep = new Set(after.map((r) => `${r.collection}\n${r.id}`));
    await upsert(q, id, after.filter((r) => before.get(`${r.collection}\n${r.id}`) !== JSON.stringify(r.data)));
    for (const k of before.keys()) if (!keep.has(k)) {
      const [c, rid] = k.split("\n");
      await q`delete from proofready.records where sandbox = ${id} and collection = ${c} and id = ${rid}`;
    }
    const last = (await readLog(q, id, 1))[0] ?? null;
    const entries: AuditEntry[] = [], at = new Date().toISOString();
    for (const l of logs) entries.push(append(entries.at(-1) ?? last, l.actor, l.action, l.payload.slice(0, 1500), at));
    if (entries.length) await insertLog(q, id, entries);
    return { state: view(raw, true), out };
  }) as Promise<{ state: AppState; out: T }>);
}
async function readLog(q: Q, sandbox: string, limit: number): Promise<AuditEntry[]> {
  const rows = await q<(Omit<AuditEntry, "at"> & { at: Date })[]>`select seq, at, actor, action, payload, prev_hash, hash from proofready.audit_log where sandbox = ${sandbox} order by seq desc limit ${limit}`;
  return rows.map((r) => ({ ...r, at: new Date(r.at).toISOString() })).reverse();
}
/** The visitor's log, oldest first. A new sandbox is opened first when seed is true, so there is always a chain to check. */
export async function getLog(seed = false): Promise<AuditEntry[]> {
  const id = await sandboxId();
  try {
    if (seed) await mutate(() => ({ logs: [], out: null }));
    return await guard(() => inTime(db().begin((q) => readLog(q, id, 5000)) as unknown as Promise<AuditEntry[]>));
  } catch { return genesisEntries(); }
}
export { view as viewState };
