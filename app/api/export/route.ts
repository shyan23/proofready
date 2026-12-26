import { fail } from "@/lib/db/http";
import { getLog, getState, sandboxId } from "@/lib/db/store";
export async function GET() {
  try {
    await sandboxId();
    const [state, log] = await Promise.all([getState(), getLog()]);
    return new Response(JSON.stringify({ note: "Synthetic demo data from your private sandbox", state, log }, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="proofready-export.json"', "cache-control": "no-store" } });
  } catch (e) { return fail(e); }
}
