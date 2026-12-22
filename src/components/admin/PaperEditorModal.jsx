import { useState, useRef } from "react";
import {
  X, Upload, FileJson, Plus, Trash2, CheckCircle2, AlertTriangle,
  Download, ListChecks, Sparkles, Save,
} from "lucide-react";
import {
  parseAndConvertPaperJson,
  SAMPLE_PAPER_JSON,
  STANDARD_SUBJECTS,
} from "../../lib/papersStore.js";

const inputStyle = {
  width: "100%",
  padding: "9px 12px",
  borderRadius: 10,
  border: "1px solid #2b2b2b",
  fontSize: 13,
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  color: "#f4f4f4",
  outline: "none",
  background: "#0f0f0f",
  boxSizing: "border-box",
};
const labelStyle = {
  display: "block",
  fontSize: 10.5,
  fontWeight: 700,
  color: "#8c8c8c",
  marginBottom: 5,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
};

function blankQuestion(subject) {
  return {
    id: `${subject.slice(0, 1).toLowerCase()}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    q: "",
    options: ["", "", "", ""],
    ans: 0,
    topic: "General",
    difficulty: "Medium",
  };
}

export default function PaperEditorModal({ initialMeta, initialQuestions, onClose, onSave }) {
  const isEditing = Boolean(initialMeta?.id && initialMeta?.custom);
  const [mode, setMode] = useState(initialQuestions && Object.keys(initialQuestions).length ? "questions" : "json");
  const [meta, setMeta] = useState({
    id: initialMeta?.id || "",
    year: String(initialMeta?.year || new Date().getFullYear()),
    label: initialMeta?.label || "",
    shift: initialMeta?.shift || "Morning",
    date: initialMeta?.date || `${initialMeta?.year || new Date().getFullYear()}-05-10`,
    duration: Number(initialMeta?.duration) || 180,
    language: initialMeta?.language || "English",
    available: initialMeta?.available !== false,
  });

  const [questions, setQuestions] = useState(() => {
    if (initialQuestions && typeof initialQuestions === "object") {
      return JSON.parse(JSON.stringify(initialQuestions));
    }
    return { Physics: [], Chemistry: [], Mathematics: [] };
  });

  const [activeSubject, setActiveSubject] = useState(() => {
    const keys = Object.keys(questions);
    return keys[0] || "Physics";
  });

  const [rawJson, setRawJson] = useState("");
  const [parseResult, setParseResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  const subjectKeys = [...new Set([...STANDARD_SUBJECTS, ...Object.keys(questions)])];
  const currentList = questions[activeSubject] || [];
  const totalQs = Object.values(questions).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0);

  const handleConvertJson = (text) => {
    setRawJson(text);
    setError("");
    if (!text.trim()) { setParseResult(null); return; }
    const res = parseAndConvertPaperJson(text, meta);
    setParseResult(res);
  };

  const applyConverted = () => {
    if (!parseResult?.ok) return;
    setQuestions(parseResult.questions);
    setMeta((prev) => ({
      ...prev,
      id: prev.id || parseResult.meta.id,
      year: parseResult.meta.year || prev.year,
      label: prev.label || parseResult.meta.label,
      shift: parseResult.meta.shift || prev.shift,
      date: parseResult.meta.date || prev.date,
      duration: parseResult.meta.duration || prev.duration,
      language: parseResult.meta.language || prev.language,
    }));
    const firstSubj = Object.keys(parseResult.questions)[0];
    if (firstSubj) setActiveSubject(firstSubj);
    setMode("questions");
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      handleConvertJson(content);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_PAPER_JSON], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eamcet-paper-sample.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) => {
      const list = [...(prev[activeSubject] || [])];
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, [activeSubject]: list };
    });
  };

  const updateOption = (qIdx, optIdx, val) => {
    setQuestions((prev) => {
      const list = [...(prev[activeSubject] || [])];
      const opts = [...(list[qIdx].options || ["", "", "", ""])];
      opts[optIdx] = val;
      list[qIdx] = { ...list[qIdx], options: opts };
      return { ...prev, [activeSubject]: list };
    });
  };

  const addQuestion = () => {
    setQuestions((prev) => ({
      ...prev,
      [activeSubject]: [...(prev[activeSubject] || []), blankQuestion(activeSubject)],
    }));
  };

  const removeQuestion = (idx) => {
    setQuestions((prev) => ({
      ...prev,
      [activeSubject]: (prev[activeSubject] || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async () => {
    setError("");
    if (!meta.label.trim()) { setError("Paper title / label is required."); return; }
    // Auto-apply converted JSON if admin is still on JSON tab and has valid preview
    let finalQuestions = questions;
    if (mode === "json" && parseResult?.ok && totalQs === 0) {
      finalQuestions = parseResult.questions;
    }
    const cleaned = {};
    Object.entries(finalQuestions).forEach(([subj, list]) => {
      const valid = (Array.isArray(list) ? list : []).filter(
        (q) => q && q.q?.trim() && Array.isArray(q.options) && q.options.filter((o) => o?.trim()).length >= 2
      );
      if (valid.length) cleaned[subj] = valid;
    });

    const finalCount = Object.values(cleaned).reduce((n, arr) => n + arr.length, 0);
    if (finalCount === 0 && !isEditing) {
      setError("Add at least 1 question or import a valid JSON file before saving.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          ...meta,
          id: meta.id.trim() || `${meta.year}_${meta.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 32)}`,
        },
        finalCount > 0 ? cleaned : null
      );
    } catch (err) {
      setError(err?.message || "Could not save paper.");
      setSaving(false);
    }
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, zIndex: 999 }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#141414", border: "1px solid #2a2a2a", borderRadius: 20, width: "100%", maxWidth: 880,
          maxHeight: "92vh", display: "flex", flexDirection: "column", boxShadow: "0 30px 70px rgba(0,0,0,0.65)", color: "#f4f4f4",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px 20px", borderBottom: "1px solid #242424" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              {initialMeta?.id ? `Edit PYQ Paper` : "Add New PYQ Paper"}
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "#8c8c8c" }}>
              Upload or paste JSON to auto-convert, or edit questions visually.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: "#1e1e1e", border: "1px solid #2e2e2e", color: "#a3a3a3", borderRadius: 9, padding: 6, cursor: "pointer", display: "flex" }}
            aria-label="Close"
          >
            <X size={17} />
          </button>
        </div>

        {/* Mode switcher + Metadata strip */}
        <div style={{ padding: "14px 20px", borderBottom: "1px solid #222", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", background: "#111" }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { id: "json", label: "JSON Import / Convert", icon: <FileJson size={14} /> },
              { id: "questions", label: `Questions (${totalQs})`, icon: <ListChecks size={14} /> },
              { id: "meta", label: "Paper Details", icon: <Sparkles size={14} /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 13px", borderRadius: 9,
                  border: mode === t.id ? "1px solid #c8f751" : "1px solid #2b2b2b",
                  background: mode === t.id ? "#c8f751" : "#181818",
                  color: mode === t.id ? "#0b0b0b" : "#cfcfcf",
                  fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                }}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 600, color: "#cfcfcf", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={meta.available}
              onChange={(e) => setMeta({ ...meta, available: e.target.checked })}
            />
            Publish live immediately
          </label>
        </div>

        {/* Body */}
        <div style={{ padding: "18px 20px", overflowY: "auto", flex: 1 }}>
          {/* Quick Title & Year bar visible on JSON & Questions tabs too */}
          {mode !== "meta" && (
            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 0.6fr 0.7fr", gap: 10, marginBottom: 14 }}>
              <div>
                <span style={labelStyle}>Paper Title *</span>
                <input
                  style={inputStyle}
                  placeholder="e.g. TG EAPCET 2026 – May 12th Morning Shift"
                  value={meta.label}
                  onChange={(e) => setMeta({ ...meta, label: e.target.value })}
                />
              </div>
              <div>
                <span style={labelStyle}>Year</span>
                <input style={inputStyle} value={meta.year} onChange={(e) => setMeta({ ...meta, year: e.target.value })} />
              </div>
              <div>
                <span style={labelStyle}>Shift</span>
                <select style={inputStyle} value={meta.shift} onChange={(e) => setMeta({ ...meta, shift: e.target.value })}>
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Mock">Mock</option>
                </select>
              </div>
            </div>
          )}

          {mode === "meta" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <span style={labelStyle}>Paper Title / Label *</span>
                <input style={inputStyle} value={meta.label} onChange={(e) => setMeta({ ...meta, label: e.target.value })} placeholder="TG EAPCET 2026 – May 12th Morning Shift" />
              </div>
              <div>
                <span style={labelStyle}>Paper ID (slug, auto if blank)</span>
                <input style={inputStyle} value={meta.id} onChange={(e) => setMeta({ ...meta, id: e.target.value })} placeholder="2026_may12_s1" disabled={Boolean(initialMeta?.id)} />
              </div>
              <div>
                <span style={labelStyle}>Exam Year</span>
                <input style={inputStyle} value={meta.year} onChange={(e) => setMeta({ ...meta, year: e.target.value })} />
              </div>
              <div>
                <span style={labelStyle}>Shift</span>
                <select style={inputStyle} value={meta.shift} onChange={(e) => setMeta({ ...meta, shift: e.target.value })}>
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Mock">Mock</option>
                </select>
              </div>
              <div>
                <span style={labelStyle}>Date</span>
                <input type="date" style={inputStyle} value={meta.date} onChange={(e) => setMeta({ ...meta, date: e.target.value })} />
              </div>
              <div>
                <span style={labelStyle}>Duration (minutes)</span>
                <input type="number" min="10" max="360" style={inputStyle} value={meta.duration} onChange={(e) => setMeta({ ...meta, duration: Number(e.target.value) })} />
              </div>
              <div>
                <span style={labelStyle}>Language</span>
                <select style={inputStyle} value={meta.language} onChange={(e) => setMeta({ ...meta, language: e.target.value })}>
                  <option value="English">English</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Urdu">Urdu</option>
                  <option value="Bilingual">Bilingual</option>
                </select>
              </div>
            </div>
          )}

          {mode === "json" && (
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", background: "#191919", border: "1px dashed #343434", borderRadius: 14, padding: 14 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#f4f4f4" }}>Upload a `.json` file or paste any supported question JSON</div>
                  <div style={{ fontSize: 11.5, color: "#8c8c8c", marginTop: 2 }}>
                    Auto-converts subject-grouped objects, flat arrays, A–D or 0–3 / 1–4 answers, and `question`/`q`/`text` aliases.
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: "none" }} onChange={handleFileUpload} />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    <Upload size={14} /> Upload JSON
                  </button>
                  <button
                    type="button"
                    onClick={downloadSample}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 9, border: "1px solid #2e2e2e", background: "#111", color: "#d4d4d4", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    <Download size={14} /> Sample JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConvertJson(SAMPLE_PAPER_JSON)}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 9, border: "1px solid #2e2e2e", background: "#111", color: "#7dd3fc", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    Load Example
                  </button>
                </div>
              </div>

              <textarea
                rows={11}
                placeholder='Paste JSON here… e.g. { "Physics": [ { "q": "...", "options": ["A","B","C","D"], "ans": 0 } ] } or [ { "question": "...", "options": [...], "answer": "B", "subject": "Chemistry" } ]'
                value={rawJson}
                onChange={(e) => handleConvertJson(e.target.value)}
                style={{
                  ...inputStyle,
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                  fontSize: 12,
                  lineHeight: 1.55,
                  resize: "vertical",
                  minHeight: 200,
                }}
              />

              {parseResult && (
                <div style={{
                  borderRadius: 14, padding: 14,
                  background: parseResult.ok ? "rgba(200,247,81,0.06)" : "rgba(248,113,113,0.08)",
                  border: `1px solid ${parseResult.ok ? "rgba(200,247,81,0.3)" : "rgba(248,113,113,0.35)"}`,
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 13, color: parseResult.ok ? "#c8f751" : "#fca5a5" }}>
                      {parseResult.ok ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                      {parseResult.ok
                        ? `Converted ${parseResult.total} question${parseResult.total === 1 ? "" : "s"} successfully`
                        : "Could not convert JSON"}
                    </div>
                    {parseResult.ok && (
                      <button
                        type="button"
                        onClick={applyConverted}
                        style={{ padding: "7px 14px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
                      >
                        Apply &amp; Review Questions →
                      </button>
                    )}
                  </div>
                  {parseResult.ok && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                      {Object.entries(parseResult.counts).map(([subj, n]) => (
                        <span key={subj} style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#181818", border: "1px solid #2b2b2b", color: "#f4f4f4" }}>
                          {subj}: <span style={{ color: "#c8f751", fontFamily: "'Outfit', sans-serif" }}>{n}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {parseResult.errors?.length > 0 && (
                    <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 11.5, color: "#fca5a5" }}>
                      {parseResult.errors.slice(0, 6).map((err, i) => <li key={i}>{err}</li>)}
                    </ul>
                  )}
                  {parseResult.warnings?.length > 0 && (
                    <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 11.5, color: "#fcd34d" }}>
                      {parseResult.warnings.slice(0, 5).map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === "questions" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {subjectKeys.map((s) => {
                    const count = (questions[s] || []).length;
                    const active = activeSubject === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setActiveSubject(s)}
                        style={{
                          padding: "6px 12px", borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                          border: active ? "1px solid #c8f751" : "1px solid #2c2c2c",
                          background: active ? "rgba(200,247,81,0.14)" : "#191919",
                          color: active ? "#c8f751" : "#a3a3a3",
                        }}
                      >
                        {s} ({count})
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={addQuestion}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 13px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
                >
                  <Plus size={14} /> Add Question
                </button>
              </div>

              {currentList.length === 0 ? (
                <div style={{ background: "#181818", border: "1px dashed #2e2e2e", borderRadius: 14, padding: 34, textAlign: "center", color: "#8c8c8c", fontSize: 13 }}>
                  No questions in <strong>{activeSubject}</strong> yet. Add one manually or switch to <strong>JSON Import / Convert</strong>.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {currentList.map((q, qi) => (
                    <div key={q.id || qi} style={{ background: "#191919", border: "1px solid #272727", borderRadius: 14, padding: 14, display: "grid", gap: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: "#c8f751", fontFamily: "'Outfit', sans-serif" }}>Q{qi + 1} · {activeSubject}</span>
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            style={{ ...inputStyle, width: 140, padding: "5px 9px", fontSize: 11.5 }}
                            placeholder="Topic"
                            value={q.topic || ""}
                            onChange={(e) => updateQuestion(qi, { topic: e.target.value })}
                          />
                          <select
                            style={{ ...inputStyle, width: 100, padding: "5px 8px", fontSize: 11.5 }}
                            value={q.difficulty || "Medium"}
                            onChange={(e) => updateQuestion(qi, { difficulty: e.target.value })}
                          >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeQuestion(qi)}
                            style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", padding: 4 }}
                            aria-label="Delete question"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        style={{ ...inputStyle, resize: "vertical" }}
                        placeholder="Question text…"
                        value={q.q || ""}
                        onChange={(e) => updateQuestion(qi, { q: e.target.value })}
                      />
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        {[0, 1, 2, 3].map((oi) => (
                          <div key={oi} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            <input
                              type="radio"
                              name={`ans-${activeSubject}-${qi}`}
                              checked={Number(q.ans) === oi}
                              onChange={() => updateQuestion(qi, { ans: oi })}
                              title="Mark as correct answer"
                              style={{ accentColor: "#c8f751", cursor: "pointer" }}
                            />
                            <span style={{ fontSize: 11, fontWeight: 800, color: Number(q.ans) === oi ? "#c8f751" : "#6f6f6f", width: 14 }}>
                              {String.fromCharCode(65 + oi)}
                            </span>
                            <input
                              style={{ ...inputStyle, padding: "7px 10px", fontSize: 12.5, borderColor: Number(q.ans) === oi ? "#c8f751" : "#2b2b2b" }}
                              placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                              value={(q.options && q.options[oi]) || ""}
                              onChange={(e) => updateOption(qi, oi, e.target.value)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div style={{ marginTop: 14, background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.35)", color: "#fca5a5", padding: "10px 12px", borderRadius: 10, fontSize: 12.5, fontWeight: 600 }}>
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "14px 20px", borderTop: "1px solid #242424", flexWrap: "wrap" }}>
          <span style={{ fontSize: 11.5, color: "#8c8c8c" }}>
            Total questions ready: <strong style={{ color: "#c8f751", fontFamily: "'Outfit', sans-serif" }}>{totalQs || parseResult?.total || 0}</strong>
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: "9px 16px", borderRadius: 10, border: "1px solid #2e2e2e", background: "#181818", color: "#cfcfcf", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 10, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12.5, fontWeight: 800, cursor: saving ? "wait" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save Paper to DB"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
