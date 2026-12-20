import { z } from "zod";

export const documentSchema = z.object({
  id: z.string().trim().min(1),
  text: z.string().trim().min(1),
  type: z.string().optional(),
  title: z.string().optional(),
  date: z.string().optional(),
  source: z.string().optional(),
}).strict();

export const requestSchema = z.object({
  case_id: z.string().trim().min(1),
  question: z.string().trim().min(1),
  documents: z.array(documentSchema).min(1).max(30),
}).strict().superRefine((request, context) => {
  const ids = request.documents.map((document) => document.id);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["documents"],
      message: "Document IDs must be unique.",
    });
  }
});

export const decisionSchema = z.enum([
  "eligible",
  "ineligible",
  "insufficient_info",
]);

export const responseSchema = z.object({
  decision: decisionSchema,
  evidence: z.array(z.string().trim().min(1)).min(1).max(5),
}).strict().superRefine((response, context) => {
  if (new Set(response.evidence).size !== response.evidence.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["evidence"],
      message: "Evidence IDs must be distinct.",
    });
  }
});

export const docCategorySchema = z.enum([
  "final_policy",
  "policy_addendum",
  "draft_policy",
  "official_record",
  "official_correction",
  "official_waiver",
  "informal_message",
  "irrelevant",
]);

export const documentAuditSchema = z.object({
  id: z.string().min(1),
  category: docCategorySchema,
  authorityRank: z.number().finite(),
  status: z.enum([
    "selected_evidence",
    "active_unused",
    "superseded",
    "ignored_low_authority",
    "irrelevant",
  ]),
  supersededBy: z.array(z.string().min(1)),
  summary: z.string(),
}).strict();

export const evaluationSchema = z.object({
  attribute: z.string(),
  ruleDescription: z.string(),
  policyDocIds: z.array(z.string()),
  outcome: z.enum([
    "satisfied",
    "violated",
    "missing",
    "conflicting",
  ]),
  studentDocIds: z.array(z.string()),
  detail: z.string(),
}).strict();

export const debugResponseSchema = z.object({
  decision: decisionSchema,
  evidence: z.array(z.string().trim().min(1)).min(1).max(5),
  case_id: z.string().min(1),
  targetStudent: z.string(),
  targetCompany: z.string(),
  reasoningSummary: z.string(),
  evaluations: z.array(evaluationSchema),
  documentAudit: z.array(documentAuditSchema),
  latencyMs: z.number().finite().nonnegative(),
  modelUsed: z.string().trim().min(1),
}).strict().superRefine((response, context) => {
  if (new Set(response.evidence).size !== response.evidence.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["evidence"],
      message: "Evidence IDs must be distinct.",
    });
  }
});
