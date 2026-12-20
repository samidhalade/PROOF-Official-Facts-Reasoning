import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Load backend/.env first (does not overwrite variables already set in the shell).
dotenv.config();

const PLACEHOLDER_KEY_REGEX = /^(your_|replace|placeholder|changeme|<)/i;

function hasUsableGroqKey(env: NodeJS.ProcessEnv = process.env): boolean {
  const multi = env.GROQ_API_KEYS?.split(",")
    .map((key) => key.trim())
    .filter((key) => key.length > 0 && !PLACEHOLDER_KEY_REGEX.test(key));
  if (multi && multi.length > 0) return true;

  const single = env.GROQ_API_KEY?.trim();
  return Boolean(single && !PLACEHOLDER_KEY_REGEX.test(single));
}

// Also check the compiled or source backend root's .env and the sibling
// reasoning-engine/backend/.env without modifying or printing any secret files.
function getCandidateEnvPaths(): string[] {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return [
    path.resolve(currentDir, "../.env"), // backend/.env (from src/)
    path.resolve(currentDir, "../../.env"), // backend/.env (from dist/src/)
    path.resolve(currentDir, "../../reasoning-engine/backend/.env"), // from src/
    path.resolve(currentDir, "../../../reasoning-engine/backend/.env"), // from dist/src/
  ];
}

if (!hasUsableGroqKey()) {
  for (const candidatePath of new Set(getCandidateEnvPaths())) {
    if (!fs.existsSync(candidatePath)) continue;

    let parsed: Record<string, string>;
    try {
      parsed = dotenv.parse(fs.readFileSync(candidatePath, "utf8"));
    } catch {
      continue;
    }

    const candidateHasKey =
      Boolean(parsed.GROQ_API_KEY?.trim() && !PLACEHOLDER_KEY_REGEX.test(parsed.GROQ_API_KEY.trim())) ||
      Boolean(
        parsed.GROQ_API_KEYS?.split(",")
          .map((key) => key.trim())
          .some((key) => key.length > 0 && !PLACEHOLDER_KEY_REGEX.test(key)),
      );

    if (!candidateHasKey) continue;

    if (parsed.GROQ_API_KEYS?.trim()) {
      process.env.GROQ_API_KEYS = parsed.GROQ_API_KEYS.trim();
    }
    if (parsed.GROQ_API_KEY?.trim() && !PLACEHOLDER_KEY_REGEX.test(parsed.GROQ_API_KEY.trim())) {
      process.env.GROQ_API_KEY = parsed.GROQ_API_KEY.trim();
    }
    if (parsed.GROQ_MODEL?.trim() && !process.env.GROQ_MODEL?.trim()) {
      process.env.GROQ_MODEL = parsed.GROQ_MODEL.trim();
    }

    const envRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
    const displayPath = path.relative(envRoot, candidatePath).replace(/\\/g, "/");
    console.info(`[PROOF] Loaded Groq configuration from ${displayPath}`);
    break;
  }
}

export { hasUsableGroqKey };
