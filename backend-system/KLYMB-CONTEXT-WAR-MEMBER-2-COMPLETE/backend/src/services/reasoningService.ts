
import type {
  ContextWarDebugResponse,
  ContextWarRequest,
} from "../../shared/types.js";
import { debugResponseSchema } from "../validators/schemas.js";

export interface ReasoningEngine {
  run(input: ContextWarRequest): Promise<ContextWarDebugResponse>;
}

export class EngineNotConfiguredError extends Error {
  constructor() {
    super("Reasoning engine is not configured.");
    this.name = "EngineNotConfiguredError";
  }
}

export class InvalidEngineResponseError extends Error {
  constructor() {
    super("Reasoning engine returned an invalid response.");
    this.name = "InvalidEngineResponseError";
  }
}

export class EngineExecutionError extends Error {
  constructor() {
    super("Reasoning engine execution failed.");
    this.name = "EngineExecutionError";
  }
}

let reasoningEngine: ReasoningEngine | null = null;

/** Registers the production adapter or an isolated test engine. */
export function configureReasoningEngine(
  engine: ReasoningEngine | null,
): void {
  reasoningEngine = engine;
}

function assertReferencesExist(
  result: ContextWarDebugResponse,
  input: ContextWarRequest,
): void {
  const inputIds = new Set(input.documents.map((document) => document.id));

  // Every evidence reference must exist in the submitted documents.
  for (const id of result.evidence) {
    if (!inputIds.has(id)) {
      throw new InvalidEngineResponseError();
    }
  }

  // Every submitted document must appear exactly once in the audit.
  const auditedIds = result.documentAudit.map((audit) => audit.id);

  if (
    new Set(auditedIds).size !== auditedIds.length ||
    auditedIds.length !== input.documents.length ||
    input.documents.some((document) => !auditedIds.includes(document.id))
  ) {
    throw new InvalidEngineResponseError();
  }

  // Superseded document references must also exist.
  for (const audit of result.documentAudit) {
    if (
      !inputIds.has(audit.id) ||
      audit.supersededBy.some((id) => !inputIds.has(id))
    ) {
      throw new InvalidEngineResponseError();
    }
  }

  // Evaluation references must point to submitted documents.
  for (const evaluation of result.evaluations) {
    const references = [
      ...evaluation.policyDocIds,
      ...evaluation.studentDocIds,
    ];

    if (references.some((id) => !inputIds.has(id))) {
      throw new InvalidEngineResponseError();
    }
  }
}

export async function runReasoning(
  input: ContextWarRequest,
): Promise<ContextWarDebugResponse> {
  if (!reasoningEngine) {
    throw new EngineNotConfiguredError();
  }

  let rawResult: ContextWarDebugResponse;

  try {
    rawResult = await reasoningEngine.run(input);
  } catch (error) {
    // Temporary diagnostic logging to identify the actual engine failure.
    console.error(
      "[PROOF] Reasoning engine failed:",
      error instanceof Error ? error.message : error,
    );

    throw new EngineExecutionError();
  }

  // Validate the response structure.
  const parsed = debugResponseSchema.safeParse(rawResult);

  if (!parsed.success) {
    console.error(
      "[PROOF] Invalid reasoning engine response:",
      parsed.error.flatten(),
    );

    throw new InvalidEngineResponseError();
  }

  const result = parsed.data;

  // Ensure the engine returned the correct case.
  if (result.case_id !== input.case_id) {
    console.error("[PROOF] Engine returned a mismatched case ID.");
    throw new InvalidEngineResponseError();
  }

  // Verify all document references.
  assertReferencesExist(result, input);

  return result;
}
