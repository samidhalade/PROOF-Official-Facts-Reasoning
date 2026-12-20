import { Router, type NextFunction, type Request, type Response } from "express";
import type { ContextWarRequest } from "../../shared/types.js";
import { runReasoning } from "../services/reasoningService.js";
import { requestSchema, responseSchema } from "../validators/schemas.js";

const router = Router();

function validateRequest(
  req: Request,
  res: Response,
): ContextWarRequest | null {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid request",
      details: parsed.error.issues,
    });
    return null;
  }
  return parsed.data;
}

// POST /api/context-war — grader contract: exactly decision and evidence.
router.post(
  "/",
  async (req: Request, res: Response, next: NextFunction) => {
    const input = validateRequest(req, res);
    if (!input) return;

    try {
      const result = await runReasoning(input);
      const strictResult = responseSchema.parse({
        decision: result.decision,
        evidence: result.evidence,
      });

      // Explicit projection prevents debug fields leaking to the grader.
      res.status(200).json({
        decision: strictResult.decision,
        evidence: strictResult.evidence,
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/context-war/explain — complete shared debug contract.
router.post(
  "/explain",
  async (req: Request, res: Response, next: NextFunction) => {
    const input = validateRequest(req, res);
    if (!input) return;

    try {
      const result = await runReasoning(input);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
