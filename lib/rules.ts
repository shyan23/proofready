import type { AnswerValue, AppState, ControlView, Deadline, Evidence, EvidenceView, FrameworkId, Gap, Level, RawState, Readiness, Settings } from "./types";
import { AS_OF } from "./seed";

export const WEIGHT: Record<Level, number> = { critical: 3, high: 2, normal: 1 };
const DAY = 86_400_000;
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(ms(d)) && new Date(ms(d)).toISOString().slice(0, 10) === d;
export const addDays = (d: string, n: number) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
export const addYear = (d: string) => { const t = new Date(ms(d)); t.setUTCFullYear(t.getUTCFullYear() + 1); return t.toISOString().slice(0, 10); };
export const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / DAY);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 2026-11-13 -> 13 Nov 2026. Fixed format, never the visitor's locale. */
export const fmtDate = (d: string | null) => d ? `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : "No date";
export const fmtTime = (iso: string | null) => iso ? `${fmtDate(iso.slice(0, 10))}, ${iso.slice(11, 16)} UTC` : "Not yet";
export const pct = (n: number) => `${n.toFixed(1)}%`;

/** Masks keys and passwords, then emails, phone numbers and ID numbers. Runs before storage and before any model call. */
export function maskSecrets(text: string): { text: string; masked: boolean } {
  const out = text
    .replace(/\b(password|passwd|pwd|secret|api[_-]?key|access[_-]?key|token)\b(\s*[=:]\s*)(?!\[)\S+/gi, "$1$2[masked secret]")
    .replace(/\b(AKIA[0-9A-Z]{12,}|gsk_[A-Za-z0-9]{12,}|sk-[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{12,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/g, "[masked secret]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[masked email]")
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[masked ID]")
    .replace(/(?:\+?1[ .-]?)?\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/g, "[masked phone]");
  return { text: out, masked: out !== text };
}

export function expiryOf(e: Pick<Evidence, "kind" | "date">, s?: Pick<Settings, "accessReviewDays" | "restoreTestDays">): string | null {
  if (!e.date) return null;
  if (e.kind === "access_review") return addDays(e.date, s?.accessReviewDays ?? 90);
  if (e.kind === "restore_test") return addDays(e.date, s?.restoreTestDays ?? 180);
  return addYear(e.date);
}
const KIND_RULE = { policy: "R1", access_review: "R2", restore_test: "R7", export: "R12", report: "R12" } as const;

export function viewEvidence(e: Evidence, s?: Settings): EvidenceView {
  const expires = expiryOf(e, s);
  const daysLeft = expires ? daysBetween(AS_OF, expires) : null;
  const status = !e.date ? "rejected" : daysLeft! < 0 ? "expired" : e.shows_failure ? "shows failure" : daysLeft! <= 30 ? "expiring" : "valid";
  return { ...e, expires, daysLeft, status, ruleIds: [!e.date ? "R12" : KIND_RULE[e.kind]] };
}
export const isUsable = (e: EvidenceView) => e.status === "valid" || e.status === "expiring";

export function urgency(days: number | null): number {
  return days === null ? 1 : days <= 30 ? 2 : days <= 90 ? 1.5 : 1;
}
export const gapPriority = (weight: number, frameworks: number, urg: number) => weight * frameworks * urg;
export function readinessPct(earned: number, total: number) { return total === 0 ? 0 : Math.round((earned / total) * 1000) / 10; }

/** R9. Yes only when every mapped control is proven. */
export function answerValue(controls: string[], passing: (id: string) => boolean): AnswerValue {
  if (controls.length === 0) return "Needs human answer";
  const n = controls.filter(passing).length;
  return n === controls.length ? "Yes" : n > 0 ? "Partial" : "No";
}

/** Turns stored records into scores, statuses and ranked gaps. Pure: the same input always gives the same result. */
export function deriveState(raw: RawState, saved = true): AppState {
  const settings = raw.settings[0];
  const evidence = raw.evidence.map((e) => viewEvidence(e, settings));
  const own = (id: string) => evidence.filter((e) => e.controls.includes(id));

  const judge = (id: string): Pick<ControlView, "status" | "reason" | "ruleIds" | "evidenceIds"> => {
    const items = own(id);
    const evidenceIds = items.map((e) => e.id);
    const recheck = items.find((e) => e.recheck && isUsable(e));
    if (recheck) return { status: "pass", reason: `Re-checked by a person on ${fmtDate(recheck.date)}.`, ruleIds: ["R11"], evidenceIds: [recheck.id] };
    const bad = items.find((e) => e.status === "shows failure");
    const good = items.find(isUsable);
    if (bad) return { status: "fail", reason: good ? `The policy and the export disagree, so the export wins: ${bad.text}.` : bad.text, ruleIds: id === "CC6.1" ? (good ? ["R3", "R11"] : ["R3"]) : ["R11"], evidenceIds };
    if (good) return { status: "pass", reason: `Proven by ${good.id}, valid until ${fmtDate(good.expires)}.`, ruleIds: good.ruleIds, evidenceIds: items.filter(isUsable).map((e) => e.id) };
    const expired = items.find((e) => e.status === "expired");
    if (expired) return { status: "fail", reason: `${expired.title} expired on ${fmtDate(expired.expires)}.`, ruleIds: expired.ruleIds, evidenceIds };
    if (items.length) return { status: "fail", reason: `${items[0].title} has no date, so it was rejected.`, ruleIds: ["R12"], evidenceIds };
    return { status: "fail", reason: "No evidence yet.", ruleIds: ["R12"], evidenceIds };
  };

  const controls: ControlView[] = raw.controls.map((ctl) => {
    if (own(ctl.id).length) return { ...ctl, ...judge(ctl.id), via: null };
    const rows = raw.crosswalk.filter((x) => x.to === ctl.id);
    const row = rows.find((x) => x.approved);
    if (row) { const j = judge(row.from); return { ...ctl, ...j, ruleIds: [...new Set([...j.ruleIds, "R10"])], via: row.from }; }
    if (rows[0]) return { ...ctl, status: "fail", reason: `Crosswalk row ${rows[0].id} from ${rows[0].from} waits for approval.`, ruleIds: ["R10"], evidenceIds: [], via: rows[0].from };
    return { ...ctl, ...judge(ctl.id), via: null };
  });

  const readiness: Readiness[] = raw.frameworks.filter((f) => f.inScope).map((framework) => {
    const mine = controls.filter((x) => x.framework === framework.id);
    const pass = mine.filter((x) => x.status === "pass");
    const sum = (a: ControlView[]) => a.reduce((n, x) => n + WEIGHT[x.level], 0);
    return { framework, passing: pass.length, total: mine.length, earned: sum(pass), weight: sum(mine), pct: readinessPct(sum(pass), sum(mine)) };
  });

  const gaps: Gap[] = controls
    // a control proven through a crosswalk is counted once, under the control that holds the evidence
    .filter((x) => x.status === "fail" && x.via === null && raw.frameworks.some((f) => f.id === x.framework && f.inScope))
    .map((x) => {
      const frameworks = [...new Set<FrameworkId>([x.framework, ...raw.crosswalk.filter((r) => r.from === x.id && r.approved).map((r) => r.toFramework)])];
      const near = raw.deadlines.filter((d: Deadline) => frameworks.includes(d.framework)).map((d) => ({ d, days: daysBetween(AS_OF, d.date) })).sort((a, b) => a.days - b.days)[0];
      const weight = WEIGHT[x.level], days = near?.days ?? null, urg = urgency(days), priority = gapPriority(weight, frameworks.length, urg);
      const items = own(x.id), policy = items.find((i) => i.kind === "policy" && isUsable(i)), exp = items.find((i) => i.status === "shows failure");
      return {
        id: `GAP-${x.id}`, controlId: x.id, title: x.title, level: x.level, weight, frameworks, urgency: urg, days, deadline: near?.d.name ?? null, priority,
        formula: `${weight} × ${frameworks.length} × ${urg.toFixed(1)} = ${priority}`, ruleIds: x.ruleIds, reason: x.reason,
        conflict: policy && exp ? { policy: policy.text, export: exp.text, policyId: policy.id, exportId: exp.id } : null,
      };
    })
    .sort((a, b) => b.priority - a.priority || b.weight - a.weight || raw.controls.findIndex((x) => x.id === a.controlId) - raw.controls.findIndex((x) => x.id === b.controlId));

  const fixed = raw.evidence.filter((e) => e.recheck).flatMap((e) => e.controls);
  return { ...raw, evidence, controls, gaps, readiness, fixed, saved };
}
