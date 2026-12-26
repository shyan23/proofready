export type FrameworkId = "SOC2" | "HIPAA" | "INS" | "ISO" | "GDPR" | "CMMC1";
export type Level = "critical" | "high" | "normal";
export type Engine = "Live model" | "Local engine" | "Code";
export type AnswerValue = "Yes" | "Partial" | "No" | "Needs human answer";
export type Role = "lead" | "owner" | "auditor" | "msp";
export type EvidenceKind = "policy" | "access_review" | "restore_test" | "export" | "report";

export type Rule = { id: string; title: string; text: string; source: string; terms: string[] };
export type Company = { id: string; name: string; staff: number; city: string; synthetic: true };
export type Framework = { id: FrameworkId; name: string; inScope: boolean; note: string };
export type Deadline = { id: string; name: string; framework: FrameworkId; date: string };
/** id is the control ID, e.g. "CC6.1", "164.312(d)", "INS-MFA" */
export type Control = { id: string; framework: FrameworkId; title: string; level: Level; rules: string[] };
export type Crosswalk = { id: string; from: string; to: string; toFramework: FrameworkId; approved: boolean };
export type Evidence = {
  id: string; title: string; source: string; kind: EvidenceKind; text: string;
  /** null = undated, rejected by R12 */
  date: string | null;
  controls: string[];
  /** true when this record shows the control is NOT working */
  shows_failure?: boolean;
  /** fresh record added when a person marks a gap as fixed; it settles an R11 conflict */
  recheck?: boolean;
  synthetic: boolean;
};
export type Questionnaire = { id: string; name: string; buyer: string };
export type Question = { id: string; questionnaire: string; n: number; text: string; controls: string[] };
export type Answer = {
  id: string; // = question id
  questionId: string; value: AnswerValue; text: string; evidenceIds: string[]; ruleIds: string[];
  controls: string[]; engine: Engine; confidence: number; sent: boolean;
};
export type Approval = {
  id: string; kind: "answer" | "crosswalk" | "scope" | "override"; ref: string; title: string; detail: string;
  status: "pending" | "approved" | "rejected"; reason: string | null; decidedAt: string | null; by: string | null;
};
export type Correction = {
  id: string; caseId: string; features: string[]; from: "Pass" | "Fail"; to: "Pass" | "Fail"; reason: string; at: string;
};
export type Step = { agent: string; input: string; output: string; ruleIds: string[]; confidence: number | null; ms: number; engine: Engine };
export type Run = { id: string; kind: "map" | "draft" | "ask" | "automation" | "case"; at: string; engine: Engine; summary: string; steps: Step[]; note: string | null };
export type Task = { id: string; title: string; due: string; evidenceId: string; status: "open" };
export type Settings = {
  id: "settings"; localOnly: boolean; confidenceThreshold: number;
  accessReviewDays: number; restoreTestDays: number; readerLive: boolean; drafterLive: boolean;
};

export type RawState = {
  companies: Company[]; frameworks: Framework[]; deadlines: Deadline[]; controls: Control[]; crosswalk: Crosswalk[];
  evidence: Evidence[]; gaps: Gap[]; questionnaires: Questionnaire[]; questions: Question[]; answers: Answer[];
  approvals: Approval[]; rules: Rule[]; corrections: Correction[]; runs: Run[]; tasks: Task[]; settings: Settings[];
};
export type Collection = keyof RawState;

export type EvidenceStatus = "valid" | "expiring" | "expired" | "rejected" | "shows failure";
export type EvidenceView = Evidence & { expires: string | null; status: EvidenceStatus; daysLeft: number | null; ruleIds: string[] };
export type ControlView = Control & { status: "pass" | "fail"; reason: string; ruleIds: string[]; evidenceIds: string[]; via: string | null };
export type Readiness = { framework: Framework; passing: number; total: number; earned: number; weight: number; pct: number };
export type Gap = {
  id: string; controlId: string; title: string; level: Level; weight: number; frameworks: FrameworkId[];
  urgency: number; days: number | null; deadline: string | null; priority: number; formula: string;
  ruleIds: string[]; reason: string; conflict: { policy: string; export: string; policyId: string; exportId: string } | null;
};
export type AppState = Omit<RawState, "controls" | "evidence" | "gaps"> & {
  controls: ControlView[]; evidence: EvidenceView[]; gaps: Gap[]; readiness: Readiness[]; fixed: string[];
  /** false when the database is unreachable: seed data is shown and changes are not saved */
  saved: boolean;
};

export type MapResult = {
  id: string; text: string; masked: boolean; controls: string[]; quote: string; date: string | null; expires: string | null;
  status: EvidenceStatus | "needs a person" | "not evidence" | "possible breach";
  ruleIds: string[]; confidence: number; engine: Engine; reason: string; changeIf: string;
};
export type AskResult = {
  type: "answer" | "unknown" | "possible breach" | "not evidence"; answer: string; ruleIds: string[];
  confidence: number; engine: Engine; reason: string; changeIf: string;
};
export type CaseResult = {
  caseId: string; text: string; result: "Pass" | "Fail"; baseResult: "Pass" | "Fail"; changedBy: Correction | null;
  ruleIds: string[]; reason: string; confidence: number;
};
export type AuditEntry = { seq: number; at: string; actor: string; action: string; payload: string; prev_hash: string; hash: string };
export type VerifyResult = { valid: boolean; count: number; brokenSeq: number | null; message: string };
export type ActionResponse = { ok: true; state: AppState; case?: CaseResult; message?: string } | { ok: false; error: string };
