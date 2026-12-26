import test from "node:test";
import assert from "node:assert/strict";
import { SEED, EVIDENCE, CROSSWALK, AS_OF } from "../lib/seed";
import { deriveState, readinessPct, gapPriority, urgency, addDays, addYear, maskSecrets, answerValue } from "../lib/rules";
import type { RawState } from "../lib/types";

const s = deriveState(SEED);
const fr = (st: typeof s, id: string) => st.readiness.find((r) => r.framework.id === id)!;
const withFix = (id: string): RawState => ({ ...SEED, evidence: [...SEED.evidence, { id: "FIX", title: "Re-check", source: "Person", kind: "export", text: "ok", date: AS_OF, controls: [id], recheck: true, synthetic: true }] });

test("Example A: SOC 2 is 29/40 = 72.5%", () => { assert.equal(fr(s, "SOC2").earned, 29); assert.equal(fr(s, "SOC2").weight, 40); assert.equal(fr(s, "SOC2").pct, 72.5); assert.equal(readinessPct(29, 40), 72.5); });
test("Example B: admin MFA is 18 and first", () => { assert.equal(gapPriority(3, 3, urgency(21)), 18); assert.equal(s.gaps[0].controlId, "CC6.1"); assert.equal(s.gaps[0].formula, "3 × 3 × 2.0 = 18"); assert.ok(s.gaps[0].conflict); assert.ok(s.gaps[0].ruleIds.includes("R3")); });
test("Example C: access review expired 13 Nov 2026, priority 6", () => { assert.equal(addDays("2026-08-15", 90), "2026-11-13"); assert.equal(s.gaps.find((g) => g.controlId === "CC6.2")!.priority, 6); });
test("Example D: fixing MFA gives 32/40 = 80.0%", () => { const f = deriveState(withFix("CC6.1")); assert.equal(fr(f, "SOC2").earned, 32); assert.equal(fr(f, "SOC2").pct, 80); assert.notEqual(f.gaps[0].controlId, "CC6.1"); });
test("sample counts", () => { assert.equal(EVIDENCE.length, 18); assert.equal(CROSSWALK.length, 30); assert.equal(s.evidence.filter((e) => e.status === "expired").length, 3); assert.equal(fr(s, "HIPAA").pct, 76); assert.equal(fr(s, "INS").pct, 53.8); });
test("R9 never rounds up", () => { const p = (id: string) => id === "a"; assert.equal(answerValue(["a"], p), "Yes"); assert.equal(answerValue(["a", "b"], p), "Partial"); assert.equal(answerValue(["b"], p), "No"); assert.equal(answerValue([], p), "Needs human answer"); });
test("policy expiry and masking", () => { assert.equal(addYear("2026-09-01"), "2027-09-01"); assert.ok(!maskSecrets(EVIDENCE[6].text).text.includes("FAKE")); });
