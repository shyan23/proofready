import type { RawState, Rule, Control, Crosswalk, Evidence, Question, FrameworkId, Level, EvidenceKind } from "./types";

/** The demo clock. Everything is measured from this fixed date so results never drift. */
export const AS_OF = "2026-12-26";
export const COMPANY = "Cedarleaf Clinic Software";

const r = (id: string, title: string, text: string, source: string, terms: string): Rule => ({ id, title, text, source, terms: terms.split(" ") });
export const RULES: Rule[] = [
  r("R1", "Policy validity", "A policy is valid 12 months from approval and needs an owner, version and approval date.", "House rule", "policy policies valid approval version owner twelve"),
  r("R2", "Access reviews and leavers", "Access reviews are valid for 90 days. A terminated person's access must be removed within 24 hours.", "House rule; SOC 2 CC6.2 and CC6.3", "access review reviews terminated leaver offboarding removed employee leaves"),
  r("R3", "MFA is critical", "MFA on all admin and remote access is critical; insurers commonly require it (assumption). One admin without MFA fails it.", "House rule; insurer practice (assumption)", "mfa multi-factor multifactor admin admins remote insurer insurance two-factor"),
  r("R4", "HIPAA essentials", "A documented risk analysis and a BAA with every ePHI vendor are critical.", "45 CFR 164.308(a)(1)(ii)(A) and 164.308(b)", "hipaa risk analysis baa ephi vendor associate"),
  r("R5", "Breach clocks", "GDPR Art. 33: notify the authority within 72 hours of awareness of a breach. HIPAA: notify affected people within 60 days of discovery.", "GDPR Art. 33; 45 CFR 164.404", "breach notify leaked gdpr 72 hours authority report"),
  r("R6", "CMMC levels", "CMMC Level 1: 15 FAR 52.204-21 requirements with a yearly self-assessment. Level 2: 110 NIST SP 800-171 requirements.", "FAR 52.204-21; NIST SP 800-171", "cmmc far nist level self-assessment defense"),
  r("R7", "Backups need a restore test", "Backups count only with a restore test in the last 180 days.", "House rule", "backup backups restore restored recovery"),
  r("R8", "Encryption must be named", "Encryption evidence must name AES-256 at rest and TLS 1.2 or higher in transit.", "House rule", "encryption encrypt encrypted aes aes-256 tls transit rest"),
  r("R9", "Never round up", "An answer may be Yes only when every mapped control has valid, unexpired evidence; otherwise Partial (some) or No (none).", "House rule", "questionnaire answer yes partial round prove"),
  r("R10", "Crosswalk needs approval", "One proof counts for several frameworks only via a crosswalk row a person approved.", "House rule", "crosswalk frameworks proof several reuse"),
  r("R11", "The export wins", "When a policy and a system export disagree, the export wins and the control fails until a person re-checks.", "House rule", "conflict export disagree policy wins"),
  r("R12", "No date, no evidence", "Evidence without a date is not accepted.", "House rule", "date undated dated evidence without"),
  r("R13", "The app never certifies", "SOC 2 reports come from a licensed CPA firm, ISO 27001 from an accredited body, CMMC Level 2 from a C3PAO.", "AICPA, ISO and CMMC program roles", "certify certified certification certificate cpa auditor iso c3pao"),
  r("R14", "Possible breach stops the flow", "Text describing a possible breach stops the flow: show the R5 clocks and route to the incident lead and legal counsel. No legal opinion.", "House rule", "breach leaked hacked stolen exposed incident counsel"),
];

const c = (id: string, framework: FrameworkId, level: Level, title: string, ...rules: string[]): Control => ({ id, framework, level, title, rules });
export const CONTROLS: Control[] = [
  c("CC6.1", "SOC2", "critical", "Admin MFA", "R3", "R11"),
  c("CC7.5", "SOC2", "critical", "Backup restore test", "R7"),
  c("CC6.6", "SOC2", "critical", "Network boundary protection", "R12"),
  c("CC6.7", "SOC2", "critical", "Encryption at rest and in transit", "R8"),
  c("CC7.2", "SOC2", "critical", "Security monitoring", "R12"),
  c("CC7.4", "SOC2", "critical", "Incident response plan", "R1", "R5"),
  c("CC6.2", "SOC2", "high", "Access review", "R2"),
  c("CC9.2", "SOC2", "high", "Vendor management", "R12"),
  c("CC6.3", "SOC2", "high", "Leaver access removal", "R2"),
  c("CC3.2", "SOC2", "high", "Risk assessment", "R1"),
  c("CC7.1", "SOC2", "high", "Vulnerability scanning", "R12"),
  c("CC8.1", "SOC2", "high", "Change management", "R12"),
  c("CC6.8", "SOC2", "high", "Malware protection", "R12"),
  c("CC5.3", "SOC2", "high", "Security policies", "R1"),
  c("CC2.2", "SOC2", "normal", "Security awareness training", "R12"),
  c("CC1.1", "SOC2", "normal", "Code of conduct", "R1"),
  c("CC1.4", "SOC2", "normal", "Hiring and background checks", "R12"),
  c("CC2.3", "SOC2", "normal", "Customer security communication", "R1"),
  c("CC4.1", "SOC2", "normal", "Internal control checks", "R1"),
  c("CC6.4", "SOC2", "normal", "Physical access", "R12"),
  c("164.312(d)", "HIPAA", "critical", "Person or entity authentication", "R3"),
  c("164.312(a)(2)(iv)", "HIPAA", "critical", "Encryption of stored ePHI", "R8"),
  c("164.312(e)(1)", "HIPAA", "critical", "Transmission security", "R8"),
  c("164.308(a)(1)(ii)(A)", "HIPAA", "critical", "Risk analysis", "R4"),
  c("164.308(b)", "HIPAA", "critical", "Business associate agreements", "R4"),
  c("164.308(a)(3)(ii)(C)", "HIPAA", "high", "Termination procedures", "R2"),
  c("164.308(a)(6)", "HIPAA", "high", "Security incident procedures", "R5"),
  c("164.308(a)(7)", "HIPAA", "high", "Contingency plan", "R7", "R10"),
  c("164.312(b)", "HIPAA", "high", "Audit controls", "R12"),
  c("164.308(a)(5)", "HIPAA", "normal", "Security awareness and training", "R12"),
  c("164.310(a)(1)", "HIPAA", "normal", "Facility access", "R12"),
  c("INS-MFA", "INS", "critical", "MFA on admin and remote access", "R3"),
  c("INS-BACKUP", "INS", "critical", "Tested backups", "R7"),
  c("INS-EDR", "INS", "high", "Endpoint protection", "R12"),
  c("INS-IR", "INS", "high", "Incident response plan", "R1"),
  c("INS-ENC", "INS", "high", "Encryption", "R8"),
  c("INS-PATCH", "INS", "normal", "Vulnerability and patch management", "R12"),
];

const xw: [string, string, FrameworkId][] = [
  ["CC6.1", "164.312(d)", "HIPAA"], ["CC6.7", "164.312(a)(2)(iv)", "HIPAA"], ["CC6.7", "164.312(e)(1)", "HIPAA"],
  ["CC6.3", "164.308(a)(3)(ii)(C)", "HIPAA"], ["CC2.2", "164.308(a)(5)", "HIPAA"], ["CC7.4", "164.308(a)(6)", "HIPAA"],
  ["CC7.5", "164.308(a)(7)", "HIPAA"], ["CC6.4", "164.310(a)(1)", "HIPAA"], ["CC7.2", "164.312(b)", "HIPAA"],
  ["CC6.1", "INS-MFA", "INS"], ["CC7.5", "INS-BACKUP", "INS"], ["CC6.8", "INS-EDR", "INS"], ["CC7.4", "INS-IR", "INS"],
  ["CC6.7", "INS-ENC", "INS"], ["CC7.1", "INS-PATCH", "INS"],
  ["CC6.2", "A.5.18", "ISO"], ["CC6.6", "A.8.20", "ISO"], ["CC6.7", "A.8.24", "ISO"], ["CC7.4", "A.5.24", "ISO"], ["CC7.1", "A.8.8", "ISO"],
  ["CC8.1", "A.8.32", "ISO"], ["CC6.8", "A.8.7", "ISO"], ["CC5.3", "A.5.1", "ISO"], ["CC6.4", "A.7.2", "ISO"], ["CC7.2", "A.8.16", "ISO"],
  ["CC9.2", "Art. 28", "GDPR"], ["CC6.7", "Art. 32", "GDPR"], ["CC7.4", "Art. 33", "GDPR"],
  ["CC6.6", "SC.L1-3.13.1", "CMMC1"], ["CC6.8", "SI.L1-3.14.2", "CMMC1"],
];
export const CROSSWALK: Crosswalk[] = xw.map(([from, to, toFramework], i) => ({
  id: `X${String(i + 1).padStart(2, "0")}`, from, to, toFramework, approved: to !== "164.308(a)(7)",
}));

const e = (id: string, title: string, source: string, kind: EvidenceKind, date: string | null, controls: string[], text: string, shows_failure = false): Evidence =>
  ({ id, title, source, kind, date, controls, text, synthetic: true, ...(shows_failure ? { shows_failure } : {}) });
/** E07 holds a FAKE password on purpose. It is masked by maskSecrets() before storage and before any model call. */
export const EVIDENCE: Evidence[] = [
  e("E01", "Identity policy v3", "Policy folder", "policy", "2026-09-01", ["CC6.1"], "Identity policy v3, owner CEO, approved 2026-09-01: MFA enforced for all users"),
  e("E02", "Identity provider MFA export", "System export", "export", "2026-12-18", ["CC6.1"], "MFA export 2026-12-18: 64 accounts, 3 admins without MFA", true),
  e("E03", "Q3 access review", "Spreadsheet", "access_review", "2026-08-15", ["CC6.2"], "Access review completed 2026-08-15: 64 accounts checked, 2 removed"),
  e("E04", "Backup restore test", "Ops ticket", "restore_test", "2026-05-20", ["CC7.5"], "Backup restore test on 2026-05-20: patient database restored in 42 minutes"),
  e("E05", "Security training report", "Training tool", "report", "2025-11-30", ["CC2.2"], "Security awareness training report 2025-11-30: 58 of 58 staff completed"),
  e("E06", "Vendor register", "Shared drive", "report", null, ["CC9.2"], "Vendor register: 14 suppliers reviewed for security, no date recorded"),
  e("E07", "Firewall configuration", "System export", "export", "2026-11-20", ["CC6.6"], "Firewall config export 2026-11-20: inbound traffic denied by default, password=FAKE-demo-Secret-0000"),
  e("E08", "Encryption standard", "Policy folder", "policy", "2026-06-12", ["CC6.7"], "Encryption standard v2, owner CTO, approved 2026-06-12: AES-256 at rest, TLS 1.2 or higher in transit"),
  e("E09", "Incident response plan v2", "Policy folder", "policy", "2026-05-04", ["CC7.4"], "Incident response plan v2, owner CTO, approved 2026-05-04: roles, contacts and breach clocks"),
  e("E10", "Security monitoring export", "System export", "export", "2026-12-14", ["CC7.2"], "Security monitoring export 2026-12-14: alerts on, logs kept 365 days"),
  e("E11", "Leaver log", "HR system", "report", "2026-12-05", ["CC6.3"], "Leaver log 2026-12-05: 4 leavers, access removed within 6 hours each"),
  e("E12", "Risk analysis 2026", "Policy folder", "report", "2026-07-10", ["CC3.2", "164.308(a)(1)(ii)(A)"], "HIPAA risk analysis 2026-07-10: 11 ePHI risks rated, owner named for each"),
  e("E13", "Vulnerability scan", "Scanner", "export", "2026-12-10", ["CC7.1"], "Vulnerability scan 2026-12-10: 0 critical findings open"),
  e("E14", "Change log", "Code host", "export", "2026-12-16", ["CC8.1"], "Change management export 2026-12-16: 118 of 118 changes reviewed before release"),
  e("E15", "Endpoint protection export", "System export", "export", "2026-12-17", ["CC6.8"], "Endpoint protection export 2026-12-17: 71 of 71 laptops covered"),
  e("E16", "Security policy pack v4", "Policy folder", "policy", "2026-08-03", ["CC5.3", "CC1.1", "CC2.3", "CC4.1"], "Security policy pack v4, owner CEO, approved 2026-08-03: conduct, communication and control checks"),
  e("E17", "BAA register", "Legal folder", "report", "2026-01-15", ["164.308(b)"], "BAA register 2026-01-15: signed BAA for 3 of 3 ePHI vendors"),
  e("E18", "HR and facilities checklist", "HR system", "report", "2026-10-02", ["CC1.4", "CC6.4"], "HR and facilities checklist 2026-10-02: background checks done, office badges reviewed"),
];
/** The six snippets used by "Load sample evidence" (F2). E06 is the undated one. */
export const SNIPPET_IDS = ["E01", "E03", "E04", "E06", "E07", "E08"];

const q = (n: number, text: string, ...controls: string[]): Question => ({ id: `Q${n}`, questionnaire: "QN1", n, text, controls });
export const QUESTIONS: Question[] = [
  q(1, "Is multi-factor authentication enforced for all administrators?", "CC6.1"),
  q(2, "Is our data encrypted at rest and in transit?", "CC6.7"),
  q(3, "Do you review user access regularly and remove leavers promptly?", "CC6.2", "CC6.3"),
  q(4, "Have you tested restoring from backup in the last six months?", "CC7.5"),
  q(5, "Do you have a documented incident response plan?", "CC7.4"),
  q(6, "Have you completed a HIPAA risk analysis?", "164.308(a)(1)(ii)(A)"),
  q(7, "Do you review all vendors and hold BAAs where they touch ePHI?", "164.308(b)", "CC9.2"),
  q(8, "Do you scan for vulnerabilities and protect endpoints from malware?", "CC7.1", "CC6.8"),
  q(9, "Have all staff completed security training in the last year?", "CC2.2"),
  q(10, "Do you monitor systems for security events?", "CC7.2"),
  q(11, "Are software changes reviewed before release?", "CC8.1"),
  q(12, "Do you carry at least US$10 million in professional liability cover?"),
];

/** F7 sample case and its near twin. */
export const CASES = [
  { id: "CASE-1", text: "VPN login list 2026-12-12: all 9 billing contractors sign in with MFA by SMS code", features: ["vpn", "contractor", "mfa", "sms"] },
  { id: "CASE-2", text: "VPN login list 2026-12-19: 4 support contractors sign in with MFA by SMS code", features: ["vpn", "contractor", "mfa", "sms"] },
];
export const SAMPLE_QUESTIONS = ["Can one admin skip MFA?", "How long is an access review valid?", "Can ProofReady certify us for SOC 2?"];
export const OFF_TOPIC_QUESTION = "What is the best pizza in Austin?";

export const SEED: RawState = {
  companies: [{ id: "cedarleaf", name: COMPANY, staff: 64, city: "Austin, Texas", synthetic: true }],
  frameworks: [
    { id: "SOC2", name: "SOC 2", inScope: true, note: "Type I audit in 60 days" },
    { id: "HIPAA", name: "HIPAA", inScope: true, note: "Handles ePHI for clinics" },
    { id: "INS", name: "Cyber insurance", inScope: true, note: "Renewal in 21 days" },
    { id: "ISO", name: "ISO 27001", inScope: false, note: "Not requested by a buyer yet" },
    { id: "GDPR", name: "GDPR", inScope: false, note: "No EU patients" },
    { id: "CMMC1", name: "CMMC Level 1", inScope: false, note: "No defense contracts" },
  ],
  deadlines: [
    { id: "D1", name: "Cyber insurance renewal", framework: "INS", date: "2027-01-16" },
    { id: "D2", name: "SOC 2 Type I audit", framework: "SOC2", date: "2027-02-24" },
  ],
  controls: CONTROLS, crosswalk: CROSSWALK, evidence: EVIDENCE, gaps: [],
  questionnaires: [{ id: "QN1", name: "Hospital security questionnaire", buyer: "A regional hospital (synthetic)" }],
  questions: QUESTIONS,
  answers: [{
    id: "Q3", questionId: "Q3", value: "Partial", evidenceIds: ["E11"], ruleIds: ["R9", "R2"], controls: ["CC6.2", "CC6.3"],
    text: "Leaver access is removed within 24 hours, shown by our log of 2026-12-05. Our last access review expired on 2026-11-13 and a new one is due.",
    engine: "Local engine", confidence: 0.9, sent: false,
  }],
  approvals: [
    { id: "AP-Q3", kind: "answer", ref: "Q3", title: "Send answer to question 3: access reviews and leavers", detail: "Draft says Partial. The leaver log is valid; the access review expired on 2026-11-13.", status: "pending", reason: null, decidedAt: null, by: null },
    { id: "AP-X07", kind: "crosswalk", ref: "X07", title: "Let the backup restore test count for HIPAA 164.308(a)(7)", detail: "Crosswalk row X07: CC7.5 to 164.308(a)(7). One proof counts twice only after approval (R10).", status: "pending", reason: null, decidedAt: null, by: null },
  ],
  rules: RULES, corrections: [], tasks: [],
  runs: [
    { id: "RUN-1", kind: "map", at: "2026-12-22T15:04:00Z", engine: "Local engine", summary: "Mapped 6 snippets, rejected 1 undated", note: null, steps: [
      { agent: "Reader", input: "6 masked snippets", output: "5 mapped, 1 without a date", ruleIds: ["R12"], confidence: 0.9, ms: 14, engine: "Local engine" },
      { agent: "Validator", input: "6 mapped snippets", output: "3 valid, 2 expired, 1 rejected", ruleIds: ["R1", "R2", "R7", "R12"], confidence: null, ms: 2, engine: "Code" }] },
    { id: "RUN-2", kind: "ask", at: "2026-12-22T15:20:00Z", engine: "Local engine", summary: "Answered: can one admin skip MFA?", note: null, steps: [
      { agent: "Reader", input: "1 question", output: "Matched R3", ruleIds: ["R3"], confidence: 0.9, ms: 3, engine: "Local engine" }] },
    { id: "RUN-3", kind: "draft", at: "2026-12-23T09:10:00Z", engine: "Local engine", summary: "Drafted question 3 as Partial", note: null, steps: [
      { agent: "Drafter", input: "Question 3, 1 valid evidence item", output: "Partial", ruleIds: ["R9"], confidence: 0.9, ms: 6, engine: "Local engine" },
      { agent: "Validator", input: "1 draft answer", output: "Partial confirmed: 1 of 2 controls proven", ruleIds: ["R9", "R2"], confidence: null, ms: 1, engine: "Code" }] },
  ],
  settings: [{ id: "settings", localOnly: false, confidenceThreshold: 0.7, accessReviewDays: 90, restoreTestDays: 180, readerLive: true, drafterLive: true }],
};
