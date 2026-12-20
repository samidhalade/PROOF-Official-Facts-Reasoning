\# PROOF

\### Proven Reasoning \& Outcome through Official Facts



\*\*AI-powered evidence intelligence for explainable, evidence-backed eligibility decisions.\*\*



> Decisions backed by facts, not assumptions.



\## About PROOF



PROOF is an AI-powered eligibility decision system built to resolve conflicting information across multiple documents and determine whether a student qualifies for a placement opportunity.



It analyzes policies, student records, outdated information, and official corrections to generate reliable decisions supported by a maximum of five evidence records.



\## Problem Statement



Eligibility decisions often involve multiple documents with conflicting information. A draft policy may differ from the final policy, and an old student record may be replaced by an official correction.



Manually identifying the latest and most authoritative information can be time-consuming and error-prone.



PROOF addresses this challenge through intelligent document analysis, authority resolution, and evidence-based reasoning.



\## Key Features



\- \*\*Conflict Resolution:\*\* Identifies and resolves conflicting records.

\- \*\*Policy Prioritization:\*\* Gives final policies priority over draft policies.

\- \*\*Official Corrections:\*\* Recognizes corrections that supersede earlier records.

\- \*\*AI-Powered Reasoning:\*\* Evaluates documents to determine eligibility.

\- \*\*Evidence Optimization:\*\* Selects up to five relevant evidence records.

\- \*\*Explainable Decisions:\*\* Supports every decision with document IDs.

\- \*\*Counterfactual Testing:\*\* Tests how changes in records affect eligibility.



\## How It Works



1\. Receives an eligibility question and relevant documents.

2\. Extracts facts from the provided records.

3\. Identifies authoritative policies and official corrections.

4\. Resolves conflicts between outdated and updated information.

5\. Evaluates the final applicable eligibility criteria.

6\. Returns a decision with up to five supporting evidence records.



\## Technology Stack



| Component | Technology |

|---|---|

| Frontend | React, TypeScript, Vite |

| Backend | Node.js, Express, TypeScript |

| AI Integration | Groq API |

| Styling | CSS |



\## Decision Output



PROOF generates a structured response:



```json

{

&#x20; "decision": "eligible",

&#x20; "evidence": \["D1", "D3", "D5"]

}

```



Possible decisions:



\- `eligible`

\- `ineligible`

\- `insufficient\_info`



The evidence array contains no more than five distinct document IDs.



\## Demo Scenario



The demonstration evaluates a student's eligibility for a placement drive using five records:



\- D1: Final placement policy.

\- D2: Older draft policy.

\- D3: Official student CGPA record.

\- D4: Earlier backlog record.

\- D5: Official correction replacing the earlier backlog record.



The system prioritizes the final policy and official correction to produce an evidence-backed decision.



\## Application Screenshots



\### 1. Dashboard — Case Details and Records



!\[PROOF Dashboard](screenshots/dashboard-top.png)



\### 2. Eligibility Analysis — Decision and Evidence Output



!\[PROOF Eligibility Result](screenshots/dashboard-bottom.png)



\## Project Structure



```text

PROOF/

├── backend-system/

│   └── KLYMB-CONTEXT-WAR-MEMBER-2-COMPLETE/

│       ├── backend/

│       └── reasoning-engine/

├── frontend/

├── screenshots/

│   ├── dashboard-top.png

│   └── dashboard-bottom.png

└── README.md

```



\## Future Scope



\- Support for additional document formats.

\- Integration with institutional databases.

\- Advanced document verification.

\- Expansion to other eligibility and compliance use cases.



\---



\*\*PROOF — Proven Reasoning \& Outcome through Official Facts.\*\*

