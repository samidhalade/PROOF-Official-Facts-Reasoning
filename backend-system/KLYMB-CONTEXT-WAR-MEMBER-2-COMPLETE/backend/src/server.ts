import { hasUsableGroqKey } from "./loadEnv.js";
import app from "./app.js";
import { configureReasoningEngine } from "./services/reasoningService.js";
import { member1EngineAdapter } from "./adapters/member1EngineAdapter.js";

const port = Number(process.env.PORT ?? 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

if (!hasUsableGroqKey()) {
  console.warn(
    "[PROOF] Warning: No valid GROQ_API_KEY or GROQ_API_KEYS found in environment or .env files. Live reasoning requests will fail until a valid key is configured.",
  );
}

configureReasoningEngine(member1EngineAdapter);

const server = app.listen(port, () => {
  console.log(`Klymb Context War backend running at http://localhost:${port}`);
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `[PROOF] Port ${port} is already in use. Stop the existing process on port ${port} or start with a different PORT (e.g. PORT=5001).`,
    );
    process.exit(1);
  }
  console.error("[PROOF] Backend server failed to start:", error.message);
  process.exit(1);
});

const shutdown = (signal: string) => {
  console.log(`[PROOF] Received ${signal}, shutting down server...`);
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
