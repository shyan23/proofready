import { z } from "zod";
import { ACTION_ROLES, ActionSchema } from "@/lib/actions";
import { applyAction } from "@/lib/db/actions";
import { fail, readBody } from "@/lib/db/http";
import { mutate, Refused, resetSandbox, sandboxId } from "@/lib/db/store";
const Body = z.object({ role: z.enum(["lead", "owner", "auditor", "msp"]), action: ActionSchema });
export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readBody(req, await sandboxId()));
    if (!parsed.success) throw new Refused(`Check the input: ${parsed.error.issues[0].path.join(".") || "request"} is not valid.`);
    const { role, action } = parsed.data;
    if (!ACTION_ROLES[action.type].includes(role)) throw new Refused("Your role cannot do this. Ask the owner or the lead.", 403);
    if (action.type === "reset") return Response.json({ ok: true, state: await resetSandbox(), message: "Your demo data was erased" });
    const { state, out } = await mutate((raw) => applyAction(raw, action, role));
    return Response.json({ ok: true, state, ...out });
  } catch (e) { return fail(e); }
}
