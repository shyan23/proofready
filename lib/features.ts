export type Feature = { id: string; name: string; where: string; doText: string; see: string };
export const FEATURES: Feature[] = [
  { id: "F1", name: "Readiness per framework", where: "/app", doText: "click Load sample company", see: "SOC 2 72.5%, plus HIPAA and cyber insurance scores, each with passing and in-scope control counts" },
  { id: "F2", name: "Evidence to controls", where: "/app", doText: "click Load sample evidence, then Map", see: "6 snippets each mapped to control IDs with the quoted line and expiry date; the undated one rejected (R12)" },
  { id: "F3", name: "Ranked gaps with the math", where: "/app", doText: "click the first gap's score", see: "admin MFA 3 × 3 × 2.0 = 18 with rule R3 and the policy-versus-export conflict side by side" },
  { id: "F4", name: "Fix and watch it move", where: "/app", doText: "mark Admin MFA as Fixed", see: "SOC 2 readiness changes from 72.5% to 80.0% and the gap list re-ranks at once" },
  { id: "F5", name: "Honest questionnaire answers", where: "/app/questionnaire", doText: "click Draft answers on the hospital questionnaire", see: "12 answers as Yes, Partial, No or Needs human answer, each with evidence IDs; no Yes without valid evidence (R9); all queued for approval" },
  { id: "F6", name: "Human approval", where: "/demo-admin", doText: "open the waiting item, choose Approve or Reject and pick a reason", see: "the status changes here and at /demo-user, and the action was locked until then" },
  { id: "F7", name: "Learning from a correction", where: "/demo-admin", doText: "click Override on the sample case, then Run similar case", see: "the new result differs and names your correction" },
  { id: "F8", name: "Answer with its source", where: "/app", doText: "click a sample question, then the off-topic question", see: "an answer with a rule ID that opens the rule, then \"I don't know, ask a person\"" },
  { id: "F9", name: "Tamper check", where: "/audit", doText: "click Verify chain, then Simulate tampering", see: "\"Chain valid\", then the changed entry is pointed out" },
];
