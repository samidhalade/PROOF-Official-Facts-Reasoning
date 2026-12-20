import type { ErrorRequestHandler } from "express";
import {
  EngineExecutionError,
  EngineNotConfiguredError,
  InvalidEngineResponseError,
} from "../services/reasoningService.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof EngineNotConfiguredError) {
    res.status(503).json({
      error: "Reasoning engine is not configured.",
    });
    return;
  }

  if (
    error instanceof InvalidEngineResponseError ||
    error instanceof EngineExecutionError
  ) {
    res.status(502).json({
      error: error.message,
    });
    return;
  }

  // express.json() reports malformed JSON as a SyntaxError with status 400.
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as SyntaxError & { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: "Invalid JSON request body.",
    });
    return;
  }

  console.error("Unhandled backend error:", error);
  res.status(500).json({
    error: "Internal server error.",
  });
};
