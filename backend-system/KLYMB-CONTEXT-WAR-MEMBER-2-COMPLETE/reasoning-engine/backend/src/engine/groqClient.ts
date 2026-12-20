// backend/src/engine/groqClient.ts
import Groq from "groq-sdk";
import "dotenv/config";

const PLACEHOLDER_KEY_REGEX = /^(your_|replace|placeholder|changeme|<)/i;

function getModels(): string[] {
  return Array.from(
    new Set([
      process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-20b",
    ])
  );
}

function getApiKeys(): string[] {
  const multi = process.env.GROQ_API_KEYS
    ?.split(",")
    .map((k: string) => k.trim())
    .filter((k: string) => Boolean(k) && !PLACEHOLDER_KEY_REGEX.test(k));
  if (multi && multi.length > 0) return multi;

  const single = process.env.GROQ_API_KEY?.trim();
  if (single && !PLACEHOLDER_KEY_REGEX.test(single)) return [single];

  throw new Error("Missing valid GROQ_API_KEY (or GROQ_API_KEYS) in environment.");
}

const clientsByKey = new Map<string, Groq>();
const cooldownUntil = new Map<string, number>();

function getClient(apiKey: string): Groq {
  let client = clientsByKey.get(apiKey);
  if (!client) {
    client = new Groq({ apiKey, maxRetries: 0, timeout: 15000 });
    clientsByKey.set(apiKey, client);
  }
  return client;
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error(`Failed to parse JSON from Groq: ${trimmed.slice(0, 180)}`);
  }
}

export interface GroqJsonResult {
  data: unknown;
  modelUsed: string;
}

export async function callGroqJson(
  systemPrompt: string,
  userPrompt: string
): Promise<GroqJsonResult> {
  const keys = getApiKeys();
  const models = getModels();
  const candidates: Array<{ key: string; model: string; slotId: string }> = [];

  for (const model of models) {
    for (let i = 0; i < keys.length; i++) {
      candidates.push({ key: keys[i], model, slotId: `${i}:${model}` });
    }
  }

  let lastError: unknown;
  const now = Date.now();
  const invalidKeys = new Set<string>();

  const ordered = [
    ...candidates.filter((c) => (cooldownUntil.get(c.slotId) ?? 0) <= now),
    ...candidates
      .filter((c) => (cooldownUntil.get(c.slotId) ?? 0) > now)
      .sort(
        (a, b) =>
          (cooldownUntil.get(a.slotId) ?? 0) - (cooldownUntil.get(b.slotId) ?? 0)
      ),
  ];

  for (const { key, model, slotId } of ordered) {
    if (invalidKeys.has(key)) continue;

    const waitMs = (cooldownUntil.get(slotId) ?? 0) - Date.now();
    if (waitMs > 0) {
      if (waitMs > 8000) continue;
      await new Promise((r) => setTimeout(r, waitMs));
    }

    const client = getClient(key);
    try {
      const requestBody: Record<string, unknown> = {
        model,
        temperature: 0,
        max_completion_tokens: 2048,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      };

      if (model === "openai/gpt-oss-120b") {
        requestBody.reasoning_effort = "low";
      } else if (
        model.startsWith("openai/gpt-oss") ||
        model.startsWith("qwen/qwen3.8")
      ) {
        requestBody.reasoning_effort = "medium";
      }

      const completion = await client.chat.completions.create(
        requestBody as unknown as Parameters<
          typeof client.chat.completions.create
        >[0]
      );

      if (!("choices" in completion)) {
        throw new Error(`Unexpected stream response from ${model}`);
      }

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error(`Empty response from ${model}`);
      }

      return {
        data: extractJsonObject(content),
        modelUsed: model,
      };
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const errMsg = err instanceof Error ? err.message : String(err);

      // Some reasoning models occasionally fail strict json_object validation;
      // retry once without response_format and parse JSON from the response text.
      if (status === 400 && errMsg.includes("json_validate_failed")) {
        try {
          const fallbackBody: Record<string, unknown> = {
            model,
            temperature: 0,
            max_completion_tokens: 2048,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          };
          if (model === "openai/gpt-oss-120b") {
            fallbackBody.reasoning_effort = "low";
          } else if (
            model.startsWith("openai/gpt-oss") ||
            model.startsWith("qwen/qwen3.8")
          ) {
            fallbackBody.reasoning_effort = "medium";
          }
          const retryCompletion = await client.chat.completions.create(
            fallbackBody as unknown as Parameters<
              typeof client.chat.completions.create
            >[0]
          );
          if ("choices" in retryCompletion) {
            const retryContent = retryCompletion.choices[0]?.message?.content;
            if (retryContent) {
              return {
                data: extractJsonObject(retryContent),
                modelUsed: model,
              };
            }
          }
        } catch (retryErr: unknown) {
          lastError = retryErr;
        }
      }

      if (status === 401 || status === 403) {
        invalidKeys.add(key);
      } else if (status === 429) {
        cooldownUntil.set(slotId, Date.now() + 20_000);
      } else if (status === 404 || status === 400) {
        cooldownUntil.set(slotId, Date.now() + 120_000);
      }
    }
  }

  throw new Error(
    `All Groq model slots failed. Last error: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}
