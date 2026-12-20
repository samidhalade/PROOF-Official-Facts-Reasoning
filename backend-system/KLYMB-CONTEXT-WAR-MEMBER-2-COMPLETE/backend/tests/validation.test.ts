import { describe, expect, it } from "vitest";
import { requestSchema, responseSchema, debugResponseSchema } from "../src/validators/schemas.js";
import { sampleRequest, validDebugResponse } from "./helpers.js";

describe("requestSchema", () => {
  it("accepts valid documents and optional metadata", () => {
    expect(requestSchema.safeParse(sampleRequest).success).toBe(true);
  });

  it("rejects empty case_id and question", () => {
    expect(requestSchema.safeParse({
      ...sampleRequest,
      case_id: " ",
      question: "",
    }).success).toBe(false);
  });

  it("rejects an empty document list", () => {
    expect(requestSchema.safeParse({ ...sampleRequest, documents: [] }).success).toBe(false);
  });

  it("rejects more than 30 documents", () => {
    const documents = Array.from({ length: 31 }, (_, index) => ({
      id: `DOC-${index}`,
      text: `Document ${index}`,
    }));
    expect(requestSchema.safeParse({ ...sampleRequest, documents }).success).toBe(false);
  });

  it("rejects duplicate document IDs", () => {
    const documents = [
      sampleRequest.documents[0],
      { ...sampleRequest.documents[1], id: sampleRequest.documents[0].id },
    ];
    expect(requestSchema.safeParse({ ...sampleRequest, documents }).success).toBe(false);
  });

  it("rejects blank document IDs and text", () => {
    const documents = [{ id: " ", text: "text" }];
    expect(requestSchema.safeParse({ ...sampleRequest, documents }).success).toBe(false);
    expect(requestSchema.safeParse({
      ...sampleRequest,
      documents: [{ id: "DOC-X", text: " " }],
    }).success).toBe(false);
  });

  it("rejects unknown request and document properties", () => {
    expect(requestSchema.safeParse({ ...sampleRequest, extra: true }).success).toBe(false);
    expect(requestSchema.safeParse({
      ...sampleRequest,
      documents: [{ id: "DOC-X", text: "text", extra: true }],
    }).success).toBe(false);
  });
});

describe("engine response schemas", () => {
  it("accepts a valid strict response", () => {
    expect(responseSchema.safeParse({
      decision: "eligible",
      evidence: ["DOC-01"],
    }).success).toBe(true);
  });

  it("rejects invalid decisions, zero evidence, six evidence IDs and duplicates", () => {
    expect(responseSchema.safeParse({ decision: "maybe", evidence: ["DOC-01"] }).success).toBe(false);
    expect(responseSchema.safeParse({ decision: "eligible", evidence: [] }).success).toBe(false);
    expect(responseSchema.safeParse({
      decision: "eligible",
      evidence: ["1", "2", "3", "4", "5", "6"],
    }).success).toBe(false);
    expect(responseSchema.safeParse({
      decision: "eligible",
      evidence: ["DOC-01", "DOC-01"],
    }).success).toBe(false);
  });

  it("rejects extra properties in strict response", () => {
    expect(responseSchema.safeParse({
      decision: "eligible",
      evidence: ["DOC-01"],
      case_id: "CASE-001",
    }).success).toBe(false);
  });

  it("accepts the complete debug contract", () => {
    expect(debugResponseSchema.safeParse(validDebugResponse).success).toBe(true);
  });

  it("rejects extra debug properties", () => {
    expect(debugResponseSchema.safeParse({
      ...validDebugResponse,
      unexpected: true,
    }).success).toBe(false);
  });

  it("rejects negative or non-finite latency", () => {
    expect(debugResponseSchema.safeParse({
      ...validDebugResponse,
      latencyMs: -1,
    }).success).toBe(false);
    expect(debugResponseSchema.safeParse({
      ...validDebugResponse,
      latencyMs: Number.NaN,
    }).success).toBe(false);
  });
});
