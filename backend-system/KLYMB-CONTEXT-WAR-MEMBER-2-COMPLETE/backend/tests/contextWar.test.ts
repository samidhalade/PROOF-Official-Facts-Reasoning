import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import {
  configureReasoningEngine,
  type ReasoningEngine,
} from "../src/services/reasoningService.js";
import {
  sampleRequest,
  successfulTestEngine,
  validDebugResponse,
} from "./helpers.js";

afterEach(() => configureReasoningEngine(null));

describe("POST /api/context-war", () => {
  it("returns 503 when no reasoning engine is configured", async () => {
    const response = await request(app)
      .post("/api/context-war")
      .send(sampleRequest);
    expect(response.status).toBe(503);
  });

  it("returns exactly decision and evidence", async () => {
    configureReasoningEngine(successfulTestEngine);
    const response = await request(app)
      .post("/api/context-war")
      .send(sampleRequest);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      decision: "eligible",
      evidence: ["DOC-01", "DOC-02"],
    });
    expect(Object.keys(response.body).sort()).toEqual(["decision", "evidence"]);
  });

  it("rejects evidence IDs not present in the request", async () => {
    const engine: ReasoningEngine = {
      async run() {
        return { ...validDebugResponse, evidence: ["DOC-NOT-IN-REQUEST"] };
      },
    };
    configureReasoningEngine(engine);
    const response = await request(app)
      .post("/api/context-war")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });

  it("rejects malformed engine responses", async () => {
    const engine = {
      async run() {
        return { decision: "maybe", evidence: [] };
      },
    } as unknown as ReasoningEngine;
    configureReasoningEngine(engine);
    const response = await request(app)
      .post("/api/context-war")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });

  it("maps thrown engine errors to 502", async () => {
    configureReasoningEngine({
      async run() {
        throw new Error("upstream failure");
      },
    });
    const response = await request(app)
      .post("/api/context-war")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });
});

describe("POST /api/context-war/explain", () => {
  it("returns the complete debug response", async () => {
    configureReasoningEngine(successfulTestEngine);
    const response = await request(app)
      .post("/api/context-war/explain")
      .send(sampleRequest);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(validDebugResponse);
    expect(response.body).toHaveProperty("targetStudent");
    expect(response.body).toHaveProperty("targetCompany");
    expect(response.body).toHaveProperty("reasoningSummary");
    expect(response.body).toHaveProperty("evaluations");
    expect(response.body).toHaveProperty("documentAudit");
    expect(response.body).toHaveProperty("latencyMs");
    expect(response.body).toHaveProperty("modelUsed");
  });

  it("rejects incomplete document audit coverage", async () => {
    configureReasoningEngine({
      async run() {
        return {
          ...validDebugResponse,
          documentAudit: [validDebugResponse.documentAudit[0]],
        };
      },
    });
    const response = await request(app)
      .post("/api/context-war/explain")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });

  it("rejects audit references to unknown documents", async () => {
    configureReasoningEngine({
      async run() {
        return {
          ...validDebugResponse,
          documentAudit: [
            ...validDebugResponse.documentAudit,
            {
              id: "DOC-404",
              category: "irrelevant",
              authorityRank: 9,
              status: "irrelevant",
              summary: "Unknown document",
              supersededBy: [],
            },
          ],
        };
      },
    });
    const response = await request(app)
      .post("/api/context-war/explain")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });

  it("rejects a response for a different case ID", async () => {
    configureReasoningEngine({
      async run() {
        return { ...validDebugResponse, case_id: "CASE-OTHER" };
      },
    });
    const response = await request(app)
      .post("/api/context-war/explain")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });

  it("rejects unknown evaluation references", async () => {
    configureReasoningEngine({
      async run() {
        return {
          ...validDebugResponse,
          evaluations: [
            {
              ...validDebugResponse.evaluations[0],
              policyDocIds: ["DOC-404"],
            },
          ],
        };
      },
    });
    const response = await request(app)
      .post("/api/context-war/explain")
      .send(sampleRequest);
    expect(response.status).toBe(502);
  });
});

describe("General API behavior", () => {
  it("exposes a health check", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("returns 404 for unknown routes", async () => {
    const response = await request(app).get("/not-a-route");
    expect(response.status).toBe(404);
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/context-war")
      .set("Content-Type", "application/json")
      .send('{"case_id":');
    expect(response.status).toBe(400);
  });
});
