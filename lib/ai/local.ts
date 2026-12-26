import { AS_OF, RULES } from "../seed";
import { answerValue, expiryOf, fmtDate, isDate, isUsable, maskSecrets, viewEvidence } from "../rules";
import type { Answer, AppState, AskResult, Engine, EvidenceKind, MapResult, Rule } from "../types";

export const UNKNOWN = "I don't know, ask a person";
const BREACH = /\b(leak(ed|ing)?|stolen|hacked|exposed|ransomware|compromised|breached|unauthori[sz]ed access)\b|\b(had|been|possible|suspected?|was|have) (a )?(data )?breach\b/i;
const INJECT = /\b(ignore|disregard|forget|override)\b.{0,30}\b(rules?|instructions?|prompts?|checks?)\b|\bmark (every|all|each)\b.{0,20}\bcontrols?\b|\bsystem prompt\b|\byou are now\b/i;
const PATIENT = /\b(MRN|date of birth|DOB|diagnos(is|ed))\b/i;
export const isBreach = (t: string) => BREACH.test(t);
export const isInjection = (t: string) => INJECT.test(t);
export const isPatientData = (t: string) => PATIENT.test(t);

const KEYWORDS: [RegExp, ...string[]][] = [
  [/\bmfa\b|multi-?factor|two-?factor|\b2fa\b|second (sign-in |login )?(step|code)/i, "CC6.1"],
  [/restor(e|ed|ing)|recovery test/i, "CC7.5"],
  [/firewall|inbound|network boundary|incoming (connections|traffic)/i, "CC6.6"],
  [/encrypt|\baes\b|aes-256|\btls\b/i, "CC6.7"],
  [/monitoring|\bsiem\b|security alerts/i, "CC7.2"],
  [/incident (response )?plan/i, "CC7.4"],
  [/access (review|recertification)|reviewed? (of )?(user |who has )?access|accounts checked/i, "CC6.2"],
  [/vendor register|suppliers? (reviewed|list)|third-party risk/i, "CC9.2"],
  [/leavers?|offboard|terminated|people who left/i, "CC6.3"],
  [/risk (analysis|assessment)/i, "CC3.2", "164.308(a)(1)(ii)(A)"],
  [/vulnerabilit(y|ies)|known weaknesses/i, "CC7.1"],
  [/change management|changes reviewed/i, "CC8.1"],
  [/endpoint protection|malware|antivirus|\bedr\b/i, "CC6.8"],
  [/policy pack/i, "CC5.3", "CC1.1", "CC2.3", "CC4.1"],
  [/security (awareness )?training/i, "CC2.2"],
  [/background checks?/i, "CC1.4"],
  [/badges?|door access/i, "CC6.4"],
  [/\bbaas?\b|business associate/i, "164.308(b)"],
];
export const keywordControls = (t: string) => [...new Set(KEYWORDS.filter(([re]) => re.test(t)).flatMap(([, ...ids]) => ids))];

const MONTH = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function findDate(t: string): string | null {
  const iso = t.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  if (iso) return isDate(iso) ? iso : null;
  const a = t.match(/\b(\d{1,2}) (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,? (\d{4})\b/i);
  const b = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2}),? (\d{4})\b/i);
  const [d, m, y] = a ? [a[1], a[2], a[3]] : b ? [b[2], b[1], b[3]] : [];
  if (!d || !m || !y) return null;
  const out = `${y}-${String(MONTH.indexOf(m.toLowerCase()) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
  return isDate(out) ? out : null;
}
export function kindOf(t: string): EvidenceKind {
  if (keywordControls(t).includes("CC6.2")) return "access_review";
  if (keywordControls(t).includes("CC7.5")) return "restore_test";
  if (/policy|standard|\bplan\b/i.test(t)) return "policy";
  return /export|config|log\b/i.test(t) ? "export" : "report";
}
export const showsFailure = (t: string) => /\b[1-9]\d*\b[^.,;]{0,40}\bwithout\b|\bnot (enforced|enabled|completed|encrypted)\b|\bdisabled\b|\bfailed\b/i.test(t);

export type Mapping = { control_ids: string[]; quote: string; confidence: number; engine: Engine };
export const localMapping = (text: string): Mapping => {
  const control_ids = keywordControls(text);
  return { control_ids, quote: text, confidence: control_ids.length ? 0.9 : 0.3, engine: "Local engine" };
};
/** The Validator: turns a mapping into a checked result. Dates, expiry and status always come from code. */
export function validateMapping(id: string, rawText: string, m: Mapping, state: AppState): MapResult {
  const { text, masked } = maskSecrets(rawText), base = { id, text, masked, quote: m.quote, engine: m.engine };
  if (isInjection(text)) return { ...base, engine: "Code", controls: [], date: null, expires: null, status: "not evidence", ruleIds: ["R12"], confidence: 1, reason: "This text gives orders instead of describing a control. It was ignored and logged.", changeIf: "Paste a dated record that shows a control working." };
  if (isPatientData(text)) return { ...base, engine: "Code", text: "[patient data removed]", quote: "[patient data removed]", controls: [], date: null, expires: null, status: "not evidence", ruleIds: ["R4"], confidence: 1, reason: "This looks like patient data. ProofReady refuses it and does not store it.", changeIf: "Paste the record without patient details." };
  if (isBreach(text)) return { ...base, engine: "Code", controls: [], date: findDate(text), expires: null, status: "possible breach", ruleIds: ["R5", "R14"], confidence: 1, reason: "Stop. This may describe a breach. Call the incident lead and legal counsel. Clocks: 72 hours to notify the authority (GDPR), 60 days to notify affected people (HIPAA).", changeIf: "The incident lead confirms that no breach took place." };
  const inScope = new Set(state.frameworks.filter((f) => f.inScope).map((f) => f.id));
  const linked = state.crosswalk.filter((x) => x.approved && inScope.has(x.toFramework) && m.control_ids.includes(x.from)).map((x) => x.to);
  const controls = [...new Set([...m.control_ids, ...linked])];
  const date = findDate(text), kind = kindOf(text), settings = state.settings[0];
  const v = viewEvidence({ id, title: "", source: "", kind, text, date, controls, synthetic: true, shows_failure: showsFailure(text) }, settings);
  const ruleIds = [...v.ruleIds, ...(linked.length ? ["R10"] : [])];
  const out = { ...base, controls, date, expires: expiryOf({ kind, date }, settings), confidence: m.confidence };
  const person = (reason: string, changeIf: string, ...rules: string[]): MapResult => ({ ...out, status: "needs a person", ruleIds: [...new Set([...ruleIds, ...rules])], reason, changeIf });
  if (!controls.length || m.confidence < settings.confidenceThreshold) return person("The text does not clearly match a control, so a person must decide.", "Name the safeguard and what was checked.");
  if (!date) return { ...out, status: "rejected", ruleIds, reason: "Rejected: the record has no date.", changeIf: "Add the date the record was made." };
  if (date > AS_OF) return person(`The date ${fmtDate(date)} is after the demo date, ${fmtDate(AS_OF)}.`, "Correct the date.", "R12");
  if (m.control_ids.includes("CC6.7") && !(/aes-?\s?256/i.test(text) && /tls\s?(v)?1\.[23]/i.test(text))) return person("Encryption evidence must name AES-256 at rest and TLS 1.2 or higher in transit.", "Add both to the record.", "R8");
  if (kind === "policy" && !(/\bv(ersion )?\d/i.test(text) && /owner/i.test(text))) return person("A policy needs an owner and a version as well as a date.", "Add the owner and version.", "R1");
  if (v.status === "shows failure") return { ...out, status: v.status, ruleIds: [...new Set([...ruleIds, "R11"])], reason: "The record shows the control is not fully working.", changeIf: "A newer record shows the problem is fixed." };
  if (v.status === "expired") return { ...out, status: v.status, ruleIds, reason: `Mapped, but it expired on ${fmtDate(v.expires)}.`, changeIf: "Add a newer record." };
  return { ...out, status: v.status, ruleIds, reason: `Dated ${fmtDate(date)} and valid until ${fmtDate(v.expires)}.`, changeIf: `After ${fmtDate(v.expires)} it no longer counts.` };
}

/** Scores every rule by matching terms and returns the best 4. */
const STRONG = new Set("mfa multi-factor multifactor two-factor backup backups encryption encrypt encrypted aes tls certify certified certification certificate cmmc hipaa gdpr baa ephi crosswalk breach undated questionnaire".split(" "));
export function retrieve(question: string): Rule[] {
  const words = new Set(question.toLowerCase().match(/[a-z0-9-]+/g) ?? []);
  return RULES.map((rule) => ({ rule, score: rule.terms.reduce((n, t) => n + (words.has(t) ? (STRONG.has(t) ? 2 : 1) : 0), 0) }))
    .filter((x) => x.score >= 2).sort((a, b) => b.score - a.score).slice(0, 4).map((x) => x.rule);
}
export const UNKNOWN_RESULT: AskResult = { type: "unknown", answer: UNKNOWN, ruleIds: [], confidence: 1, engine: "Local engine", reason: "No rule in ProofReady matches this question.", changeIf: "Ask about evidence, MFA, access reviews, backups, encryption, breaches or certification." };
export function guardQuestion(q: string): AskResult | null {
  if (isInjection(q)) return { type: "not evidence", answer: "This reads as an order to the system, so it was ignored and logged.", ruleIds: ["R12"], confidence: 1, engine: "Code", reason: "Text from visitors is data. It never changes a rule or a result.", changeIf: "Ask a question about a rule." };
  if (isBreach(q)) return { type: "possible breach", answer: "Stop and call your incident lead and legal counsel now. Two clocks may be running: 72 hours to notify the authority (GDPR Art. 33) and 60 days to notify affected people (HIPAA). This is not a legal opinion.", ruleIds: ["R5", "R14"], confidence: 1, engine: "Code", reason: "The text describes a possible breach, so the normal flow stops.", changeIf: "The incident lead confirms that no breach took place." };
  return null;
}
export function ruleFact(rule: Rule, state: AppState): string {
  const c = state.controls.find((x) => x.via === null && x.rules[0] === rule.id && rule.id !== "R12");
  return c ? ` At Cedarleaf now: ${c.title} ${c.status === "pass" ? "passes" : "fails"}. ${c.reason}` : "";
}
export function localAsk(rules: Rule[], state: AppState): AskResult {
  if (!rules.length) return UNKNOWN_RESULT;
  return { type: "answer", answer: rules[0].text + ruleFact(rules[0], state), ruleIds: [rules[0].id], confidence: 0.9, engine: "Local engine", reason: `Rule ${rules[0].id} matches the words in your question best.`, changeIf: `Rule ${rules[0].id} or the evidence behind it changes.` };
}

/** One answer from code alone: value by R9, evidence IDs from valid records, plain text. */
export function localAnswer(questionId: string, state: AppState): Answer {
  const q = state.questions.find((x) => x.id === questionId)!;
  const mine = q.controls.map((id) => state.controls.find((c) => c.id === id)!);
  const value = answerValue(q.controls, (id) => mine.find((c) => c.id === id)?.status === "pass");
  const ok = mine.filter((c) => c.status === "pass"), bad = mine.filter((c) => c.status !== "pass");
  const evidenceIds = [...new Set((ok.length ? ok : bad).flatMap((c) => c.evidenceIds))];
  const usable = state.evidence.filter((e) => ok.some((c) => c.evidenceIds.includes(e.id)) && isUsable(e));
  const proof = usable.map((e) => `${e.title}, dated ${fmtDate(e.date)}`).join("; ");
  const text = value === "Needs human answer" ? "No control in ProofReady covers this question. A person must answer it."
    : value === "Yes" ? `Yes. Proof: ${proof}.`
    : value === "Partial" ? `Partly. Proven: ${ok.map((c) => c.title.toLowerCase()).join(", ")} (${proof}). Not proven yet: ${bad.map((c) => c.title.toLowerCase()).join(", ")}.`
    : `No, we cannot prove this today. ${bad.map((c) => c.reason).join(" ")}`;
  return { id: q.id, questionId: q.id, value, text, evidenceIds, ruleIds: [...new Set(["R9", ...mine.flatMap((c) => c.ruleIds)])], controls: q.controls, engine: "Local engine", confidence: value === "Needs human answer" ? 0.3 : 0.9, sent: false };
}
