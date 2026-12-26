import "server-only";
import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import type { z } from "zod";
import { LIMITS } from "../agents";
export const hasKey = () => Boolean(process.env.GROQ_API_KEY || process.env.GROQ_BACKUP_API_KEY);
/** One call, plus one try with the backup key on a 401 or 429. Never more than 2 calls. Throws on any failure. */
export async function callModel<T>(size: "large" | "small", schema: z.ZodType<T>, instructions: string, prompt: string): Promise<T> {
  const id = size === "large" ? process.env.AI_MODEL || "openai/gpt-oss-120b" : process.env.AI_MODEL_FAST || "openai/gpt-oss-20b";
  const keys = [process.env.GROQ_API_KEY, process.env.GROQ_BACKUP_API_KEY].filter((k): k is string => Boolean(k));
  let last: unknown = new Error("No model key");
  for (const apiKey of keys) {
    try {
      const { output } = await generateText({
        model: createGroq({ apiKey })(id), instructions, prompt, output: Output.object({ schema }),
        providerOptions: { groq: { reasoningEffort: "low" } }, maxOutputTokens: LIMITS.maxOutputTokens, maxRetries: 0,
        abortSignal: AbortSignal.timeout(LIMITS.timeoutSeconds * 1000),
      });
      return schema.parse(output);
    } catch (e) {
      last = e;
      const status = (e as { statusCode?: number }).statusCode;
      if (status !== 401 && status !== 429) break;
    }
  }
  throw last;
}
/** Names are removed from the text sent to the model only. */
export const redactNames = (t: string) => t.replace(/\b((?:Mr|Ms|Mrs|Mx|Dr)\.?|by|owner|employee|user|staff member|contact)(:? )[A-Z][a-z]+ [A-Z][a-z]+\b/g, "$1$2[name]");
