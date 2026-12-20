# Klymb Context War — Member 2 Backend (Integrated)

This deliverable completes the Member 2 API contribution and connects it to Member 1's reasoning engine as a **separate local workspace dependency**. The original uploaded ZIP archives are not modified.

## Architecture

```text
KLYMB-CONTEXT-WAR-MEMBER-2-COMPLETE/
├── backend/                         # Member 2 API package
│   ├── shared/types.ts              # Contract aligned with Member 1
│   ├── src/
│   │   ├── adapters/member1EngineAdapter.ts
│   │   ├── routes/contextWar.ts
│   │   ├── services/reasoningService.ts
│   │   ├── validators/schemas.ts
│   │   ├── middleware/errorHandler.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   └── package.json
├── reasoning-engine/                # Separate Member 1 package
│   ├── shared/types.ts
│   └── backend/
│       ├── src/engine/              # Member 1 source retained
│       ├── tests/                   # Member 1 tests retained
│       ├── package.json
│       └── tsconfig.json
├── package.json                     # npm workspace orchestration
└── README.md
```

Member 1's source files under `reasoning-engine/backend/src/engine/` and tests are copied from the supplied ZIP without changes. Its package metadata is adapted only to expose a buildable local package named `klymb-reasoning-engine`. Member 2's Express API remains its own package.

The two package-local `shared/types.ts` files are byte-for-byte identical and aligned with Member 1's uploaded contract. A compile-time contract test checks their type compatibility.

## Requirements

- Node.js 20 or newer
- npm 10 or newer recommended
- A valid Groq API key for live reasoning requests

## Installation

From this project root:

```bash
npm install
```

Copy `backend/.env.example` to `backend/.env` and set your real Groq key:

```env
PORT=5000
GROQ_API_KEY=your_real_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
FRONTEND_ORIGIN=http://localhost:5173
```

Do not commit `.env` or share your API key. The engine loads `backend/.env` when the backend workspace is started with `npm run dev` or `npm start`. The engine package's own live tests run from `reasoning-engine/backend`; if you want those live tests to call Groq, export `GROQ_API_KEY` / `GROQ_API_KEYS` in your shell for that test command. Without a key, those live suites skip while deterministic tests still run.

## Build, test and run

Build both packages in dependency order:

```bash
npm run build
```

Build Member 1's package, then run its tests followed by Member 2's API tests:

```bash
npm test
```

Build Member 1's package and start the API in development mode:

```bash
npm run dev
```

Build both packages and start the compiled backend:

```bash
npm start
```

The server listens on `http://localhost:5000` by default.

Member 1's test suite includes deterministic tests that do not require Groq and live counterfactual tests that skip when `GROQ_API_KEY` / `GROQ_API_KEYS` is not set. Live tests make real API calls and may incur provider usage charges.

## API

Both endpoints accept:

```json
{
  "case_id": "CASE-001",
  "question": "Is the student eligible?",
  "documents": [
    {
      "id": "DOC-01",
      "text": "Final placement policy requires CGPA >= 7.5.",
      "type": "policy",
      "title": "Final placement policy",
      "date": "2026-01-10",
      "source": "Placement Office"
    },
    {
      "id": "DOC-02",
      "text": "Official transcript: student CGPA is 8.2."
    }
  ]
}
```

Request constraints: non-empty case ID and question, 1–30 documents, unique non-empty document IDs, non-empty document text, and only the declared optional metadata fields.

### Grader endpoint

`POST /api/context-war`

Successful response contains exactly:

```json
{
  "decision": "eligible",
  "evidence": ["DOC-01", "DOC-02"]
}
```

### Explanation endpoint

`POST /api/context-war/explain`

Returns the full debug response, including `case_id`, `targetStudent`, `targetCompany`, `reasoningSummary`, `evaluations`, `documentAudit`, `latencyMs`, and `modelUsed`.

The API validates the complete engine response, case ID, 1–5 distinct evidence IDs, evidence references, complete and unique document audit coverage, supersession references, and evaluation policy/student document references.

### Health check

`GET /health`

Returns service status without invoking the reasoning engine.

## Error responses

| HTTP | Meaning |
|---|---|
| 400 | Invalid request or malformed JSON |
| 404 | Unknown route |
| 502 | Reasoning engine failed or returned invalid data |
| 503 | Engine is not configured |
| 500 | Unexpected server error |

A missing or invalid Groq key causes the real engine call to fail; the API reports an engine failure rather than fabricating a decision.

## Frontend integration

```javascript
const response = await fetch("http://localhost:5000/api/context-war", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload)
});
const result = await response.json();
if (!response.ok) throw new Error(result.error ?? "Request failed");
```

For the full explanation, use `/api/context-war/explain`. Set `FRONTEND_ORIGIN` to the frontend's actual origin.

## Responsibility boundaries

- **Member 1:** Groq client, extraction, authority resolution, decision engine, evidence optimizer, reasoning pipeline.
- **Member 2:** Express server, HTTP routes, request/response validation, engine adapter, API error handling and API integration tests.
- **Member 3:** Frontend UI and presentation.

The reasoning engine is not reimplemented in the API package. The adapter calls Member 1's exported `runContextWar()` function directly.

## Important engine-review note

The supplied Member 1 `reasoningPipeline.ts` contains a fallback that selects the first submitted document if the engine returns no valid evidence. This integration preserves Member 1's source unchanged, as agreed. A syntactically valid document ID is not automatically relevant evidence, so this behavior should be reviewed with the team. The supplied evidence optimizer also uses a greedy fallback when a complete proof exceeds the five-document cap; its coverage limitations should be considered during evaluation.

## File preservation and verification

- Both uploaded ZIP archives remain unchanged.
- Member 1 engine source and tests are retained in a separate package.
- Member 2 API source is retained except for the integration and contract updates listed below.
- The generated output is a new project directory.
- Build and test outcomes are reported separately; live Groq tests require a valid key.
