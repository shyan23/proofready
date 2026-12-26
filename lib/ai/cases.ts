import { CASES } from "../seed";
import type { CaseResult, Correction } from "../types";
/** Judges a sample case, then applies the newest matching correction (up to 3 are retrieved). */
export function judgeCase(caseId: string, corrections: Correction[]): CaseResult {
  const c = CASES.find((x) => x.id === caseId)!;
  const hits = corrections.filter((k) => k.features.filter((f) => c.features.includes(f)).length >= 2).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3);
  const base = /\bmfa\b/i.test(c.text) ? "Pass" : "Fail", hit = hits[0], result = hit?.to ?? base;
  const changedBy = hit && result !== base ? hit : null;
  return {
    caseId, text: c.text, result, baseResult: base, changedBy, ruleIds: ["R3"], confidence: changedBy ? 0.85 : 0.75,
    reason: changedBy ? `Changed from ${base} to ${result} by your correction ${changedBy.id}: "${changedBy.reason}"` : "Every contractor signs in with MFA, so R3 is met. The rule does not say which kind of MFA.",
  };
}
