import { describe, expect, it, vi } from "vitest";
import { createMember1EngineAdapter } from "../src/adapters/member1EngineAdapter.js";
import { sampleRequest, validDebugResponse } from "./helpers.js";

describe("Member 1 engine adapter", () => {
  it("forwards the original request and returns the engine result", async () => {
    const run = vi.fn().mockResolvedValue(validDebugResponse);
    const adapter = createMember1EngineAdapter(run);

    await expect(adapter.run(sampleRequest)).resolves.toEqual(validDebugResponse);
    expect(run).toHaveBeenCalledOnce();
    expect(run).toHaveBeenCalledWith(sampleRequest);
  });
});
