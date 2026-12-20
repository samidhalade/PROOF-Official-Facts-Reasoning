import type {
  ContextWarDebugResponse,
  ContextWarRequest,
} from "../shared/types.js";
import type { ReasoningEngine } from "../src/services/reasoningService.js";

export const sampleRequest: ContextWarRequest = {
  case_id: "CASE-001",
  question: "Is the student eligible for placement?",
  documents: [
    {
      id: "DOC-01",
      text: "Final policy: minimum CGPA required is 7.5.",
      type: "policy",
      title: "Final Placement Policy",
      date: "2026-01-10",
      source: "Placement Office",
    },
    {
      id: "DOC-02",
      text: "Student CGPA is 8.2.",
      type: "record",
      title: "Academic Record",
      source: "University",
    },
  ],
};

export const validDebugResponse: ContextWarDebugResponse = {
  decision: "eligible",
  evidence: ["DOC-01", "DOC-02"],
  case_id: "CASE-001",
  targetStudent: "Student A",
  targetCompany: "Company A",
  reasoningSummary: "The official academic record satisfies the final policy requirement.",
  evaluations: [
    {
      attribute: "CGPA",
      ruleDescription: "Minimum CGPA must be 7.5.",
      policyDocIds: ["DOC-01"],
      outcome: "satisfied",
      studentDocIds: ["DOC-02"],
      detail: "Student CGPA is 8.2.",
    },
  ],
  documentAudit: [
    {
      id: "DOC-01",
      category: "final_policy",
      authorityRank: 1,
      status: "selected_evidence",
      supersededBy: [],
      summary: "Final placement policy.",
    },
    {
      id: "DOC-02",
      category: "official_record",
      authorityRank: 2,
      status: "selected_evidence",
      supersededBy: [],
      summary: "Official academic record.",
    },
  ],
  latencyMs: 12,
  modelUsed: "test-engine",
};

export const successfulTestEngine: ReasoningEngine = {
  async run() {
    return validDebugResponse;
  },
};
