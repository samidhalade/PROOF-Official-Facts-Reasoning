import { describe, expect, it } from "vitest";
import { runContextWar, toStrictResponse } from "klymb-reasoning-engine";
import type { ContextWarDebugResponse as EngineDebugResponse } from "klymb-reasoning-engine/types";
import type { ContextWarDebugResponse as BackendDebugResponse } from "../shared/types.js";

type ContractsMatch =
  BackendDebugResponse extends EngineDebugResponse
    ? EngineDebugResponse extends BackendDebugResponse
      ? true
      : never
    : never;

const contractsMatch: ContractsMatch = true;

describe("Member 1 / Member 2 contract", () => {
  it("exposes engine functions and matching shared types", () => {
    expect(typeof runContextWar).toBe("function");
    expect(typeof toStrictResponse).toBe("function");
    expect(contractsMatch).toBe(true);
  });
});
