import "server-only";
import { Refused } from "./store";
const hits = new Map<string, number[]>();
/** Best effort, per server instance. Returns false when over the limit. */
export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now(), mine = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
  if (mine.length >= max) { hits.set(key, mine); return false; }
  mine.push(now); hits.set(key, mine);
  if (hits.size > 5000) for (const [k, v] of hits) if ((v.at(-1) ?? 0) < now - 3_600_000) hits.delete(k);
  return true;
}
export const ipOf = (req: Request) => req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
export async function readBody(req: Request, sandbox: string): Promise<unknown> {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) throw new Refused("This request came from another site.", 403);
  if (!allow(`req:${sandbox}`, 90, 60_000) || !allow(`ip:${ipOf(req)}`, 300, 60_000)) throw new Refused("Too many requests. Wait one minute and try again.", 429);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) throw new Refused("The request is too large. The limit is 20 KB.", 413);
  const text = await req.text();
  if (Buffer.byteLength(text) > 20_000) throw new Refused("The request is too large. The limit is 20 KB.", 413);
  try { return JSON.parse(text); } catch { throw new Refused("The request is not valid JSON."); }
}
export function fail(e: unknown): Response {
  if (e instanceof Refused) return Response.json({ ok: false, error: e.message }, { status: e.status });
  console.error("request failed", (e as Error)?.name);
  return Response.json({ ok: false, error: "Something went wrong on the server. Try again." }, { status: 500 });
}
