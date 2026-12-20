import { runContextWar } from "klymb-reasoning-engine";
import type { ContextWarRequest, ContextWarDebugResponse } from "../../shared/types.js";
import type { ReasoningEngine } from "../services/reasoningService.js";

/**
 * Adapter around Member 1's existing public engine function.
 * Production uses runContextWar directly; the optional parameter exists
 * solely to test this boundary without external API calls.
 */
export function createMember1EngineAdapter(
  run: (input: ContextWarRequest) => Promise<ContextWarDebugResponse> = runContextWar,
): ReasoningEngine {
  return {
    run(input) {
      return run(input);
    },
  };
}

export const member1EngineAdapter = createMember1EngineAdapter();
