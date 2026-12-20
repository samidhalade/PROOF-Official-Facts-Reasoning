import { useMemo, useState } from "react";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clipboard,
  FileText,
  FolderOpen,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import "./index.css";

type DocumentRecord = {
  id: string;
  text: string;
};

type Decision = "eligible" | "ineligible" | "insufficient_info";

type ApiResult = {
  decision: Decision;
  evidence: string[];
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const demoDocuments: DocumentRecord[] = [
  {
    id: "D1",
    text: "FINAL POLICY: Nexa Technologies placement drive requires a minimum CGPA of 7.0 and zero active backlogs.",
  },
  {
    id: "D2",
    text: "DRAFT POLICY: Nexa Technologies placement drive requires a minimum CGPA of 7.5.",
  },
  {
    id: "D3",
    text: "OFFICIAL STUDENT RECORD: Asha Sharma has a CGPA of 7.2.",
  },
  {
    id: "D4",
    text: "OFFICIAL STUDENT RECORD: Asha Sharma has one active backlog.",
  },
  {
    id: "D5",
    text: "OFFICIAL CORRECTION: Asha Sharma has zero active backlogs. This correction replaces the earlier backlog record.",
  },
];

function App() {
  const [caseId, setCaseId] = useState("CASE-001");
  const [question, setQuestion] = useState(
    "Is Asha Sharma eligible for the Nexa Technologies placement drive?",
  );
  const [documents, setDocuments] = useState<DocumentRecord[]>(demoDocuments);
  const [newId, setNewId] = useState("");
  const [newText, setNewText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [result, setResult] = useState<ApiResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"live" | "preview">("live");
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false);

  const evidenceSet = useMemo(() => new Set(result?.evidence ?? []), [result]);

  const loadDemo = () => {
    setCaseId("CASE-001");
    setQuestion(
      "Is Asha Sharma eligible for the Nexa Technologies placement drive?",
    );
    setDocuments(demoDocuments);
    setEditingId(null);
    setEditingText("");
    setShowAll(false);
    setResult(null);
    setError("");
    setMode("live");
  };

  const addDocument = () => {
    const id = newId.trim().toUpperCase();
    const text = newText.trim();

    if (!id || !text) {
      setError("Enter both a document ID and its record text.");
      return;
    }

    if (documents.some((doc) => doc.id.toLowerCase() === id.toLowerCase())) {
      setError("That document ID already exists. Use a unique ID.");
      return;
    }

    if (documents.length >= 30) {
      setError("A case can contain a maximum of 30 records.");
      return;
    }

    setDocuments((current) => [...current, { id, text }]);
    setNewId("");
    setNewText("");
    setError("");
    setResult(null);
  };

  const deleteDocument = (id: string) => {
    setDocuments((current) => current.filter((doc) => doc.id !== id));
    setResult(null);
  };

  const saveEdit = (id: string) => {
    if (!editingText.trim()) {
      setError("Document text cannot be empty.");
      return;
    }

    setDocuments((current) =>
      current.map((doc) =>
        doc.id === id ? { ...doc, text: editingText.trim() } : doc,
      ),
    );
    setEditingId(null);
    setEditingText("");
    setError("");
    setResult(null);
  };

  const validateResult = (data: unknown): ApiResult => {
    if (!data || typeof data !== "object") {
      throw new Error("The backend returned an invalid response.");
    }

    const response = data as Record<string, unknown>;
    const validDecisions: Decision[] = [
      "eligible",
      "ineligible",
      "insufficient_info",
    ];

    if (
      typeof response.decision !== "string" ||
      !validDecisions.includes(response.decision as Decision)
    ) {
      throw new Error("The backend returned an invalid decision.");
    }

    if (!Array.isArray(response.evidence)) {
      throw new Error("The backend response must contain an evidence array.");
    }

    if (
      response.evidence.length < 1 ||
      response.evidence.length > 5 ||
      !response.evidence.every((id) => typeof id === "string")
    ) {
      throw new Error("Evidence must contain between 1 and 5 document IDs.");
    }

    const evidence = response.evidence as string[];
    if (new Set(evidence).size !== evidence.length) {
      throw new Error("The backend returned duplicate evidence IDs.");
    }

    const knownIds = new Set(documents.map((doc) => doc.id));
    if (!evidence.every((id) => knownIds.has(id))) {
      throw new Error("The backend returned an unknown document ID.");
    }

    return {
      decision: response.decision as Decision,
      evidence,
    };
  };

  const runAgent = async () => {
    setError("");
    setResult(null);

    if (!caseId.trim() || !question.trim()) {
      setError("Please enter a case ID and an eligibility question.");
      return;
    }

    if (documents.length === 0) {
      setError("Add at least one document before running the agent.");
      return;
    }

    setLoading(true);
    setMode("live");

    try {
      const response = await axios.post(
        `${API_URL}/api/context-war`,
        {
          case_id: caseId.trim(),
          question: question.trim(),
          documents,
        },
        {
          timeout: 120000,
        },
      );

      setResult(validateResult(response.data));
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const serverError =
            err.response.data?.error ||
            err.response.data?.message ||
            "Please check the backend.";
          setError(`Backend error (${err.response.status}): ${serverError}`);
        } else {
          setError(
            `Could not connect to the backend at ${API_URL}. Make sure your backend server is running.`,
          );
        }
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  };

  const previewResult = () => {
    setError("");
    setMode("preview");
    setResult({
      decision: "eligible",
      evidence: ["D1", "D3", "D5"],
    });
  };

  const copyResult = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the result. Please copy it manually.");
    }
  };

  const decisionLabel = result?.decision
    ? result.decision === "eligible"
      ? "Eligible"
      : result.decision === "ineligible"
        ? "Ineligible"
        : "Insufficient information"
    : "";

  const visibleDocuments = showAll ? documents : documents.slice(0, 8);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={23} />
          </div>
          <div>
            <div className="brand-name">PROOF</div>
            <div className="brand-caption">Evidence Intelligence</div>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>
        <button className="nav-item active">
          <Activity size={17} />
          <span>Context War</span>
        </button>
        <button className="nav-item" onClick={loadDemo}>
          <FolderOpen size={17} />
          <span>Demo case</span>
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot" />
            <span>Agent workspace ready</span>
          </div>
          <div className="sidebar-footer">
            <div className="mini-logo">P</div>
            <div>
              <div className="footer-name">PROOF Agent</div>
              <div className="footer-caption">Decision support system</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Context War</strong>
          </div>
          <div className="topbar-right">
            <span className="system-status">
              <span className="status-dot" />
              System ready
            </span>
            <div className="top-avatar">P</div>
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} /> INTELLIGENT ELIGIBILITY ANALYSIS
              </div>
              <h1>Context War</h1>
              <p className="page-subtitle">
                Resolve conflicting records. Find the truth. Prove every
                decision.
              </p>
            </div>
            <button className="secondary-button" onClick={loadDemo}>
              <RefreshCw size={15} /> Reset demo
            </button>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>CASE RECORDS</span>
                <FileText size={17} />
              </div>
              <div className="stat-number">
                {documents.length}
                <span> / 30</span>
              </div>
              <div className="stat-note">Documents available for analysis</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span>EVIDENCE LIMIT</span>
                <Scale size={17} />
              </div>
              <div className="stat-number">05</div>
              <div className="stat-note">Maximum evidence records allowed</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span>DECISION ENGINE</span>
                <Zap size={17} />
              </div>
              <div className="stat-number stat-live">Ready</div>
              <div className="stat-note">Waiting for case analysis</div>
            </div>
          </div>

          <div className="workspace-grid">
            <section className="panel case-panel">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">01 / CASE DETAILS</div>
                  <h2>Define your case</h2>
                  <p>Tell the agent what it needs to determine.</p>
                </div>
                <div className="panel-icon">
                  <CircleHelp size={19} />
                </div>
              </div>

              <label className="field-label" htmlFor="case-id">
                CASE ID
              </label>
              <input
                id="case-id"
                className="text-input"
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
                placeholder="e.g. CASE-001"
              />

              <label className="field-label question-label" htmlFor="question">
                ELIGIBILITY QUESTION
              </label>
              <textarea
                id="question"
                className="text-area"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={3}
                placeholder="Ask a question about the student's eligibility..."
              />

              <div className="case-tip">
                <Sparkles size={16} />
                <span>
                  Be specific. Include the student, placement drive, or policy
                  you want the agent to evaluate.
                </span>
              </div>

              <div className="run-actions">
                <button
                  className="primary-button"
                  onClick={runAgent}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner" /> Analysing case...
                    </>
                  ) : (
                    <>
                      Run eligibility analysis <ArrowRight size={17} />
                    </>
                  )}
                </button>
                <button className="preview-button" onClick={previewResult}>
                  Preview UI
                </button>
              </div>
            </section>

            <section className="panel records-panel">
              <div className="panel-heading records-heading">
                <div>
                  <div className="section-kicker">02 / SOURCE MATERIAL</div>
                  <h2>Evidence records</h2>
                  <p>Review the records the agent will evaluate.</p>
                </div>
                <div className="record-count">{documents.length} records</div>
              </div>

              <div className="records-list">
                {visibleDocuments.map((doc) => (
                  <div
                    className={`document-card ${
                      evidenceSet.has(doc.id) ? "document-evidence" : ""
                    }`}
                    key={doc.id}
                  >
                    <div className="document-id">{doc.id}</div>
                    <div className="document-body">
                      {editingId === doc.id ? (
                        <>
                          <textarea
                            className="edit-area"
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                          />
                          <div className="edit-actions">
                            <button onClick={() => saveEdit(doc.id)}>
                              <Check size={14} /> Save
                            </button>
                            <button
                              className="cancel-edit"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <p>{doc.text}</p>
                      )}
                      {evidenceSet.has(doc.id) && (
                        <span className="evidence-tag">
                          <CheckCircle2 size={12} /> Selected evidence
                        </span>
                      )}
                    </div>
                    {editingId !== doc.id && (
                      <div className="document-actions">
                        <button
                          title="Edit record"
                          onClick={() => {
                            setEditingId(doc.id);
                            setEditingText(doc.text);
                          }}
                        >
                          <Clipboard size={14} />
                        </button>
                        <button
                          title="Delete record"
                          onClick={() => deleteDocument(doc.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {documents.length === 0 && (
                  <div className="empty-records">
                    <FileText size={25} />
                    <p>No records added yet.</p>
                    <span>Add a document below to get started.</span>
                  </div>
                )}
              </div>

              {documents.length > 8 && (
                <button
                  className="show-more"
                  onClick={() => setShowAll((value) => !value)}
                >
                  {showAll
                    ? "Show less"
                    : `Show all ${documents.length} records`}
                  <ChevronDown
                    size={15}
                    className={showAll ? "rotate-chevron" : ""}
                  />
                </button>
              )}

              <div className="add-record">
                <div className="add-record-title">
                  <Plus size={16} /> Add a record
                </div>
                <div className="add-record-fields">
                  <input
                    className="text-input id-input"
                    value={newId}
                    onChange={(e) => setNewId(e.target.value)}
                    placeholder="ID (e.g. D6)"
                    aria-label="New document ID"
                  />
                  <input
                    className="text-input"
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder="Enter the record text..."
                    aria-label="New document text"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addDocument();
                    }}
                  />
                  <button className="add-button" onClick={addDocument}>
                    <Plus size={16} /> Add
                  </button>
                </div>
              </div>
            </section>
          </div>

          {error && (
            <div className="error-banner">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={16} />
              </button>
            </div>
          )}

          <section className="result-panel">
            <div className="result-heading">
              <div>
                <div className="section-kicker">03 / AGENT OUTPUT</div>
                <h2>Decision & evidence</h2>
                <p>
                  The final decision must be supported by no more than five
                  records.
                </p>
              </div>
              <div className="output-label">
                <Activity size={14} /> OUTPUT
              </div>
            </div>

            {!result ? (
              <div className="result-empty">
                <div className="empty-icon">
                  <Scale size={27} />
                </div>
                <h3>Your result will appear here</h3>
                <p>
                  Run the eligibility analysis to see the decision and its
                  supporting evidence.
                </p>
                <div className="empty-rule">
                  <span>DECISION</span>
                  <i />
                  <span>EVIDENCE</span>
                  <i />
                  <span>VERIFICATION</span>
                </div>
              </div>
            ) : (
              <div className="result-content">
                <div className={`decision-card ${result.decision}`}>
                  <div className="decision-symbol">
                    {result.decision === "eligible" ? (
                      <CheckCircle2 size={26} />
                    ) : result.decision === "ineligible" ? (
                      <XCircle size={26} />
                    ) : (
                      <AlertCircle size={26} />
                    )}
                  </div>
                  <div>
                    <div className="decision-overline">FINAL DECISION</div>
                    <h3>{decisionLabel}</h3>
                    <p>
                      {result.decision === "eligible"
                        ? "The available records support the student's eligibility."
                        : result.decision === "ineligible"
                          ? "The available records establish that the student does not qualify."
                          : "The available records do not establish a reliable final decision."}
                    </p>
                  </div>
                  <span className="decision-pill">
                    {result.decision.replace("_", " ")}
                  </span>
                </div>

                <div className="evidence-output">
                  <div className="evidence-output-heading">
                    <div>
                      <h3>Supporting evidence</h3>
                      <p>Only the records selected to support this decision.</p>
                    </div>
                    <span className="evidence-count">
                      {result.evidence.length} / 5 records
                    </span>
                  </div>
                  <div className="evidence-chips">
                    {result.evidence.map((id) => (
                      <span className="evidence-chip" key={id}>
                        <CheckCircle2 size={14} /> {id}
                      </span>
                    ))}
                  </div>
                  <div className="evidence-details">
                    {result.evidence.map((id) => {
                      const doc = documents.find((item) => item.id === id);
                      return (
                        <div className="evidence-detail" key={id}>
                          <span>{id}</span>
                          <p>{doc?.text ?? "Record text unavailable."}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="json-output">
                  <div className="json-heading">
                    <span>RESPONSE JSON</span>
                    <button onClick={copyResult}>
                      {copied ? <Check size={14} /> : <Clipboard size={14} />}
                      {copied ? "Copied" : "Copy JSON"}
                    </button>
                  </div>
                  <pre>{JSON.stringify(result, null, 2)}</pre>
                </div>

                {mode === "preview" && (
                  <div className="preview-note">
                    <Sparkles size={15} />
                    This is a sample preview, not a response from your backend.
                  </div>
                )}
              </div>
            )}
          </section>

          <footer className="page-footer">
            <span>PROOF — Evidence-based eligibility decisions</span>
            <span>Built for Context War</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;
