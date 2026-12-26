import { z } from "zod";
import { verify } from "@/lib/db/chain";
import { fail, readBody } from "@/lib/db/http";
import { getLog, Refused, sandboxId } from "@/lib/db/store";
export async function GET() {
  try { return Response.json({ entries: await getLog() }, { headers: { "cache-control": "no-store" } }); } catch (e) { return fail(e); }
}
export async function POST(req: Request) {
  try {
    const parsed = z.object({ op: z.enum(["verify", "tamper"]) }).safeParse(await readBody(req, await sandboxId()));
    if (!parsed.success) throw new Refused("Choose verify or tamper.");
    const entries = await getLog(true);
    if (parsed.data.op === "tamper") { // changes this copy only; the stored log refuses edits
      const i = Math.floor(entries.length / 2);
      entries[i] = { ...entries[i], payload: `${entries[i].payload} (changed after the fact)` };
    }
    return Response.json({ result: verify(entries), entries });
  } catch (e) { return fail(e); }
}
