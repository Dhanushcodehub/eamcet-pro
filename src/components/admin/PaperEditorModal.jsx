import { useState, useRef, useMemo } from "react";
import {
  X, Upload, FileJson, Plus, Trash2, CheckCircle2, AlertTriangle,
  Download, ListChecks, Sparkles, Save, Image as ImageIcon, Eye,
  Copy, Search, ArrowUp, ArrowDown, ZoomIn, Loader2, Sigma,
  Link2, ChevronLeft, ChevronRight, Layers,
} from "lucide-react";
import {
  parseAndConvertPaperJson,
  SAMPLE_PAPER_JSON,
  STANDARD_SUBJECTS,
  estimatePaperBytes,
  sanitizeQuestionsForSave,
  FIRESTORE_SAFE_DOC_BYTES,
  formatBytes,
} from "../../lib/papersStore.js";
import { uploadQuestionImage, isSafeImageUrl } from "../../lib/mediaUpload.js";
import MathText from "../MathText.jsx";
import ImageLightbox from "../ImageLightbox.jsx";

const PAGE_SIZE = 20;

const KATEX_SNIPPETS = [
  { label: "$…$", title: "Inline math", insert: "$x$" },
  { label: "$$…$$", title: "Display math block", insert: "$$x$$" },
  { label: "a/b", title: "Fraction", insert: "$\\frac{a}{b}$" },
  { label: "√x", title: "Square root", insert: "$\\sqrt{x}$" },
  { label: "xⁿ", title: "Superscript / power", insert: "$x^{2}$" },
  { label: "xₙ", title: "Subscript", insert: "$x_{1}$" },
  { label: "∫", title: "Definite integral", insert: "$\\int_{a}^{b} f(x)\\,dx$" },
  { label: "∑", title: "Summation", insert: "$\\sum_{i=1}^{n} a_i$" },
  { label: "θ", title: "Theta", insert: "$\\theta$" },
  { label: "π", title: "Pi", insert: "$\\pi$" },
  { label: "→", title: "Vector", insert: "$\\vec{a}$" },
  { label: "⇒", title: "Implies", insert: "$\\Rightarrow$" },
  { label: "[M]", title: "2×2 Matrix", insert: "$$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$$" },
];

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

const MODAL_STYLES = `
  .pem-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .pem-shell .math-text .katex { font-size: 1.03em; color: inherit; }
  .pem-shell .math-inline-wrap { display: inline-block; max-width: 100%; overflow-x: auto; vertical-align: middle; }
  .pem-shell .math-display-wrap { display: block; width: 100%; overflow-x: auto; padding: 6px 0; text-align: center; }

  .pem-quick-meta { display: grid; grid-template-columns: 1.6fr 0.6fr 0.7fr; gap: 10px; margin-bottom: 14px; }
  .pem-meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .pem-q-split { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 14px; align-items: start; }
  .pem-opts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .pem-img-row { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; }
  .pem-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .pem-diagram-box {
    display: inline-flex; position: relative; align-items: center; justify-content: center;
    background: #f8f9fa; border: 1px solid #d4d4d8; border-radius: 10px; padding: 6px;
    max-width: 100%; overflow: hidden; cursor: zoom-in;
  }
  .pem-diagram-box img { display: block; max-width: 100%; max-height: 200px; object-fit: contain; border-radius: 6px; }
  .pem-katex-btn {
    padding: 4px 8px; border-radius: 6px; border: 1px solid #2c2c2c; background: #141414;
    color: #d4d4d4; font-size: 11px; font-weight: 700; cursor: pointer; font-family: ui-monospace, Menlo, monospace;
    transition: border-color .14s, color .14s, background .14s; white-space: nowrap;
  }
  .pem-katex-btn:hover { border-color: #c8f751; color: #c8f751; background: rgba(200,247,81,0.08); }
  .pem-mini-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 4px;
    padding: 5px 8px; border-radius: 7px; border: 1px solid #2d2d2d; background: #141414;
    color: #b5b5b5; font-size: 11px; font-weight: 700; cursor: pointer; font-family: inherit;
    transition: border-color .14s, color .14s;
  }
  .pem-mini-btn:hover { border-color: #4a4a4a; color: #f4f4f4; }
  .pem-mini-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .pem-dropzone {
    display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: space-between;
    background: #171717; border: 1.5px dashed #343434; border-radius: 14px; padding: 16px;
    transition: border-color .16s, background .16s;
  }
  .pem-dropzone.drag { border-color: #c8f751; background: rgba(200,247,81,0.06); }

  @media (max-width: 820px) {
    .pem-q-split { grid-template-columns: 1fr; }
    .pem-opts-grid { grid-template-columns: 1fr; }
    .pem-quick-meta { grid-template-columns: 1fr 1fr; }
    .pem-quick-meta > :first-child { grid-column: 1 / -1; }
  }
  @media (max-width: 580px) {
    .pem-shell-overlay { padding: 0 !important; }
    .pem-shell { border-radius: 0 !important; max-height: 100dvh !important; height: 100dvh !important; border: none !important; }
    .pem-meta-grid { grid-template-columns: 1fr; }
    .pem-img-row { grid-template-columns: 1fr auto; }
    .pem-img-row > :first-child { grid-column: 1 / -1; }
  }
`;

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

function QuestionPreviewCard({ q, index, subject, onZoom }) {
  const safeImg = isSafeImageUrl(q.image) ? q.image : "";
  const safeExpImg = isSafeImageUrl(q.explanationImage) ? q.explanationImage : "";
  const opts = Array.isArray(q.options) ? q.options : [];
  const optImgs = Array.isArray(q.optionImages) ? q.optionImages : [];

  return (
    <div style={{
      background: "#101010", border: "1px solid #262626", borderRadius: 12,
      padding: 13, display: "grid", gap: 10,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span className="pem-num" style={{ background: "#c8f751", color: "#0b0b0b", fontSize: 10.5, fontWeight: 800, padding: "2px 8px", borderRadius: 6 }}>
            Q{index + 1}
          </span>
          <span style={{ fontSize: 10.5, color: "#949494", fontWeight: 700 }}>{subject}</span>
          {q.topic && (
            <span style={{ fontSize: 10, color: "#bdbdbd", background: "#1b1b1b", border: "1px solid #2b2b2b", padding: "2px 7px", borderRadius: 99 }}>
              {q.topic}
            </span>
          )}
        </div>
        <span style={{ fontSize: 9.5, fontWeight: 800, color: "#6f6f6f", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Student Preview
        </span>
      </div>

      <div style={{ fontSize: 13.5, color: "#f4f4f4", lineHeight: 1.65, overflowWrap: "anywhere" }}>
        {q.q?.trim() ? <MathText text={q.q} /> : (
          safeImg
            ? <span style={{ color: "#8c8c8c", fontStyle: "italic" }}>Diagram-based question</span>
            : <span style={{ color: "#5f5f5f", fontStyle: "italic" }}>Start typing question text or add a diagram…</span>
        )}
      </div>

      {safeImg && (
        <div>
          <button
            type="button"
            className="pem-diagram-box"
            onClick={() => onZoom(safeImg, `Q${index + 1} · ${subject} diagram`)}
            title="Click to inspect full diagram"
          >
            <img src={safeImg} alt={`Q${index + 1} diagram`} />
            <span style={{ position: "absolute", right: 6, bottom: 6, background: "rgba(0,0,0,0.7)", color: "#fff", borderRadius: 6, padding: "3px 5px", display: "inline-flex" }}>
              <ZoomIn size={12} />
            </span>
          </button>
        </div>
      )}

      <div style={{ display: "grid", gap: 6 }}>
        {opts.map((opt, oi) => {
          const isCorrect = Number(q.ans) === oi;
          const oImg = isSafeImageUrl(optImgs[oi]) ? optImgs[oi] : "";
          return (
            <div
              key={oi}
              style={{
                display: "flex", alignItems: "center", gap: 8, padding: "7px 10px",
                borderRadius: 9,
                border: `1px solid ${isCorrect ? "rgba(200,247,81,0.6)" : "#252525"}`,
                background: isCorrect ? "rgba(200,247,81,0.08)" : "#171717",
                fontSize: 12.5, color: isCorrect ? "#f4f4f4" : "#b5b5b5",
              }}
            >
              <span className="pem-num" style={{
                width: 20, height: 20, borderRadius: 6, flexShrink: 0,
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontSize: 10.5, fontWeight: 800,
                background: isCorrect ? "#c8f751" : "#242424",
                color: isCorrect ? "#0b0b0b" : "#8c8c8c",
              }}>
                {String.fromCharCode(65 + oi)}
              </span>
              <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 4 }}>
                {opt ? <MathText text={opt} /> : (!oImg ? <span style={{ color: "#525252" }}>—</span> : null)}
                {oImg && (
                  <img
                    src={oImg}
                    alt={`Option ${String.fromCharCode(65 + oi)}`}
                    onClick={() => onZoom(oImg, `Q${index + 1} Option ${String.fromCharCode(65 + oi)}`)}
                    style={{ maxHeight: 72, maxWidth: "100%", objectFit: "contain", background: "#f8f9fa", padding: 4, borderRadius: 6, cursor: "zoom-in" }}
                  />
                )}
              </div>
              {isCorrect && <CheckCircle2 size={14} color="#c8f751" style={{ flexShrink: 0 }} />}
            </div>
          );
        })}
      </div>

      {(q.explanation?.trim() || safeExpImg) && (
        <div style={{
          marginTop: 2, padding: "9px 11px", borderRadius: 9,
          background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.22)",
          fontSize: 12, color: "#d1fae5", lineHeight: 1.55,
        }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#4ade80", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
            Explanation
          </div>
          {q.explanation?.trim() && <MathText text={q.explanation} />}
          {safeExpImg && (
            <div style={{ marginTop: 6 }}>
              <img
                src={safeExpImg}
                alt={`Q${index + 1} explanation`}
                onClick={() => onZoom(safeExpImg, `Q${index + 1} Explanation diagram`)}
                style={{ maxHeight: 120, maxWidth: "100%", objectFit: "contain", background: "#f8f9fa", padding: 5, borderRadius: 7, cursor: "zoom-in" }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PaperEditorModal({ initialMeta, initialQuestions, onClose, onSave }) {
  const isEditing = Boolean(initialMeta?.id && initialMeta?.custom);
  const [mode, setMode] = useState(
    initialQuestions && Object.values(initialQuestions).some((a) => Array.isArray(a) && a.length)
      ? "questions"
      : "json"
  );
  const [viewMode, setViewMode] = useState("split"); // edit | split | preview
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
    const keys = Object.keys(questions).filter((k) => (questions[k] || []).length > 0);
    return keys[0] || Object.keys(questions)[0] || "Physics";
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [rawJson, setRawJson] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isDraggingJson, setIsDraggingJson] = useState(false);
  const [parseResult, setParseResult] = useState(null);

  const [uploadingKey, setUploadingKey] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [openOptImgRows, setOpenOptImgRows] = useState({});
  const [lightbox, setLightbox] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fileRef = useRef(null);
  const textareaRefs = useRef({});

  const subjectKeys = [...new Set([...STANDARD_SUBJECTS, ...Object.keys(questions)])];
  const currentList = useMemo(() => questions[activeSubject] || [], [questions, activeSubject]);
  const totalQs = useMemo(
    () => Object.values(questions).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0),
    [questions]
  );
  const docBytes = useMemo(() => estimatePaperBytes(questions), [questions]);
  const sizeRatio = Math.min(100, Math.round((docBytes / FIRESTORE_SAFE_DOC_BYTES) * 100));
  const sizeColor = docBytes > FIRESTORE_SAFE_DOC_BYTES ? "#f87171" : docBytes > FIRESTORE_SAFE_DOC_BYTES * 0.75 ? "#fbbf24" : "#c8f751";

  const filteredIndexed = useMemo(() => {
    const qNorm = searchQuery.trim().toLowerCase();
    return currentList
      .map((item, origIdx) => ({ item, origIdx }))
      .filter(({ item }) => {
        if (!qNorm) return true;
        return (
          String(item.q || "").toLowerCase().includes(qNorm) ||
          String(item.topic || "").toLowerCase().includes(qNorm) ||
          String(item.id || "").toLowerCase().includes(qNorm)
        );
      });
  }, [currentList, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredIndexed.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleItems = filteredIndexed.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // JSON preview samples (first 3 questions across subjects)
  const jsonPreviewSamples = useMemo(() => {
    if (!parseResult?.ok) return [];
    const list = [];
    for (const [subj, arr] of Object.entries(parseResult.questions)) {
      for (let i = 0; i < arr.length && list.length < 3; i++) {
        list.push({ subj, idx: i, q: arr[i] });
      }
      if (list.length >= 3) break;
    }
    return list;
  }, [parseResult]);

  const handleConvertJson = (text, fileName = "") => {
    setRawJson(text);
    if (fileName) setUploadedFileName(fileName);
    setError("");
    if (!text.trim()) {
      setParseResult(null);
      return;
    }
    const res = parseAndConvertPaperJson(text, meta);
    setParseResult(res);
  };

  const applyConverted = (appendMode = false) => {
    if (!parseResult?.ok) return;
    if (appendMode) {
      setQuestions((prev) => {
        const next = { ...prev };
        Object.entries(parseResult.questions).forEach(([subj, arr]) => {
          next[subj] = [...(next[subj] || []), ...arr];
        });
        return next;
      });
    } else {
      setQuestions(parseResult.questions);
    }
    setMeta((prev) => ({
      ...prev,
      id: prev.id || parseResult.meta.id,
      year: prev.year && prev.label ? prev.year : (parseResult.meta.year || prev.year),
      label: prev.label || parseResult.meta.label,
      shift: parseResult.meta.shift || prev.shift,
      date: parseResult.meta.date || prev.date,
      duration: parseResult.meta.duration || prev.duration,
      language: parseResult.meta.language || prev.language,
    }));
    const firstSubj = Object.keys(parseResult.questions)[0];
    if (firstSubj) {
      setActiveSubject(firstSubj);
      setPage(1);
    }
    setMode("questions");
  };

  const readJsonFile = (file) => {
    if (!file) return;
    setError("");
    if (file.size > 5 * 1024 * 1024) {
      setError(`File is too large (${formatBytes(file.size)}). Max JSON size is 5 MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      handleConvertJson(String(reader.result || ""), file.name);
    };
    reader.onerror = () => setError("Could not read file. Try saving as UTF-8 .json and uploading again.");
    reader.readAsText(file, "UTF-8");
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) readJsonFile(file);
    e.target.value = "";
  };

  const handleJsonDrop = (e) => {
    e.preventDefault();
    setIsDraggingJson(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) readJsonFile(file);
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_PAPER_JSON], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eamcet-paper-sample-katex.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) => {
      const list = [...(prev[activeSubject] || [])];
      if (!list[idx]) return prev;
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

  const updateOptionImage = (qIdx, optIdx, imgUrl) => {
    setQuestions((prev) => {
      const list = [...(prev[activeSubject] || [])];
      const cur = list[qIdx];
      const opts = cur.options || ["", "", "", ""];
      const imgs = Array.isArray(cur.optionImages) ? [...cur.optionImages] : new Array(opts.length).fill("");
      imgs[optIdx] = imgUrl;
      list[qIdx] = imgs.some(Boolean)
        ? { ...cur, optionImages: imgs }
        : { ...cur, optionImages: undefined };
      return { ...prev, [activeSubject]: list };
    });
  };

  const insertLatexAtCursor = (qIdx, snippet) => {
    const key = `${activeSubject}:${qIdx}:q`;
    const el = textareaRefs.current[key];
    const currentText = String(currentList[qIdx]?.q || "");
    if (!el) {
      updateQuestion(qIdx, { q: `${currentText}${currentText ? " " : ""}${snippet}` });
      return;
    }
    const start = el.selectionStart ?? currentText.length;
    const end = el.selectionEnd ?? currentText.length;
    const nextText = currentText.slice(0, start) + snippet + currentText.slice(end);
    updateQuestion(qIdx, { q: nextText });
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleUploadImage = async (file, qIdx, target, optIdx = -1) => {
    if (!file) return;
    const uKey = `${activeSubject}:${qIdx}:${target}:${optIdx}`;
    setUploadingKey(uKey);
    setError("");
    setUploadNotice("");
    try {
      const paperSlug = meta.id.trim() || meta.year || "draft";
      const result = await uploadQuestionImage(file, paperSlug);
      if (target === "q") {
        updateQuestion(qIdx, { image: result.url });
      } else if (target === "exp") {
        updateQuestion(qIdx, { explanationImage: result.url });
      } else if (target === "opt" && optIdx >= 0) {
        updateOptionImage(qIdx, optIdx, result.url);
      }
      if (result.source === "storage") {
        setUploadNotice(`Image uploaded to Firebase Storage (${formatBytes(result.bytes)}).`);
      } else {
        setUploadNotice(result.warning || `Image embedded inline (${formatBytes(result.bytes)}).`);
      }
    } catch (err) {
      setError(err?.message || "Image upload failed.");
    } finally {
      setUploadingKey("");
    }
  };

  const addQuestion = () => {
    const nextLen = (questions[activeSubject] || []).length + 1;
    setQuestions((prev) => ({
      ...prev,
      [activeSubject]: [...(prev[activeSubject] || []), blankQuestion(activeSubject)],
    }));
    setSearchQuery("");
    setPage(Math.ceil(nextLen / PAGE_SIZE));
  };

  const duplicateQuestion = (idx) => {
    setQuestions((prev) => {
      const list = [...(prev[activeSubject] || [])];
      const copy = JSON.parse(JSON.stringify(list[idx]));
      copy.id = `${activeSubject.slice(0, 1).toLowerCase()}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      list.splice(idx + 1, 0, copy);
      return { ...prev, [activeSubject]: list };
    });
  };

  const moveQuestion = (idx, dir) => {
    setQuestions((prev) => {
      const list = [...(prev[activeSubject] || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, [activeSubject]: list };
    });
  };

  const moveQuestionToSubject = (idx, nextSubj) => {
    if (nextSubj === activeSubject) return;
    setQuestions((prev) => {
      const src = [...(prev[activeSubject] || [])];
      const [moved] = src.splice(idx, 1);
      if (!moved) return prev;
      return {
        ...prev,
        [activeSubject]: src,
        [nextSubj]: [...(prev[nextSubj] || []), moved],
      };
    });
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

    let finalQuestions = questions;
    if (mode === "json" && parseResult?.ok && totalQs === 0) {
      finalQuestions = parseResult.questions;
    }

    const cleaned = sanitizeQuestionsForSave(finalQuestions);
    const finalCount = Object.values(cleaned).reduce((n, arr) => n + arr.length, 0);
    if (finalCount === 0 && !isEditing) {
      setError("Add at least 1 valid question (text or diagram + 2 options) or import a valid JSON file before saving.");
      return;
    }

    const bytes = estimatePaperBytes(cleaned);
    if (bytes > 980 * 1024) {
      setError(`Paper size (${formatBytes(bytes)}) exceeds Firestore's 1 MB document limit. Replace large inline images with Firebase Storage or HTTPS URLs.`);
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

  const renderUploadButton = (qIdx, target, optIdx, compactLabel) => {
    const uKey = `${activeSubject}:${qIdx}:${target}:${optIdx}`;
    const busy = uploadingKey === uKey;
    return (
      <label
        title="Upload image (auto-compressed)"
        style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          padding: compactLabel ? "5px 8px" : "7px 11px",
          borderRadius: 8, border: "1px solid #303030", background: "#161616",
          color: busy ? "#c8f751" : "#e5e5e5", fontSize: 11.5, fontWeight: 700,
          cursor: busy ? "wait" : "pointer", whiteSpace: "nowrap", flexShrink: 0,
        }}
      >
        {busy ? <Loader2 size={13} style={{ animation: "spin 0.8s linear infinite" }} /> : <ImageIcon size={13} color="#c8f751" />}
        {compactLabel ? <span>{busy ? "…" : compactLabel}</span> : null}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
          style={{ display: "none" }}
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUploadImage(f, qIdx, target, optIdx);
            e.target.value = "";
          }}
        />
      </label>
    );
  };

  return (
    <div
      className="pem-shell-overlay"
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.78)", backdropFilter: "blur(7px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, zIndex: 999 }}
      onClick={onClose}
    >
      <style>{MODAL_STYLES}</style>
      <style>{"@keyframes spin { to { transform: rotate(360deg); } }"}</style>

      <div
        className="pem-shell"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#141414", border: "1px solid #2a2a2a", borderRadius: 20, width: "100%", maxWidth: 1080,
          maxHeight: "94vh", display: "flex", flexDirection: "column", boxShadow: "0 30px 70px rgba(0,0,0,0.7)", color: "#f4f4f4",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 18px", borderBottom: "1px solid #242424", flexShrink: 0 }}>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {initialMeta?.id ? "Edit PYQ Paper" : "Add New PYQ Paper"}
              <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 99, background: "rgba(200,247,81,0.12)", color: "#c8f751", border: "1px solid rgba(200,247,81,0.3)", letterSpacing: "0.05em" }}>
                KATEX + IMAGES
              </span>
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "#8c8c8c" }}>
              Drag-and-drop JSON, upload diagrams, write LaTeX with live student preview.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "#1e1e1e", border: "1px solid #2e2e2e", color: "#a3a3a3", borderRadius: 9, padding: 6, cursor: "pointer", display: "flex", flexShrink: 0 }}
            aria-label="Close"
          >
            <X size={17} />
          </button>
        </div>

        {/* Mode switcher + Publish toggle */}
        <div style={{ padding: "11px 18px", borderBottom: "1px solid #222", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", background: "#101010", flexShrink: 0 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { id: "json", label: "JSON Import", icon: <FileJson size={14} /> },
              { id: "questions", label: `Questions (${totalQs})`, icon: <ListChecks size={14} /> },
              { id: "meta", label: "Paper Details", icon: <Sparkles size={14} /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 9,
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
              style={{ accentColor: "#c8f751" }}
            />
            Publish live immediately
          </label>
        </div>

        {/* Body */}
        <div style={{ padding: "16px 18px", overflowY: "auto", flex: 1, minHeight: 0 }}>
          {mode !== "meta" && (
            <div className="pem-quick-meta">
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

          {/* ── PAPER DETAILS TAB ── */}
          {mode === "meta" && (
            <div className="pem-meta-grid">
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

          {/* ── JSON IMPORT TAB ── */}
          {mode === "json" && (
            <div style={{ display: "grid", gap: 14 }}>
              <div
                className={`pem-dropzone ${isDraggingJson ? "drag" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setIsDraggingJson(true); }}
                onDragLeave={() => setIsDraggingJson(false)}
                onDrop={handleJsonDrop}
              >
                <div style={{ minWidth: 220, flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: "#f4f4f4", display: "flex", alignItems: "center", gap: 8 }}>
                    <Upload size={15} color="#c8f751" />
                    {isDraggingJson ? "Drop JSON file to convert!" : "Drop a .json file here or upload"}
                  </div>
                  <div style={{ fontSize: 11.5, color: "#8c8c8c", marginTop: 4, lineHeight: 1.5 }}>
                    Supports subject-grouped objects, flat arrays, A–E / 0–4 / 1–5 answers, KaTeX (<code style={{ color: "#c8f751" }}>$…$</code>, <code style={{ color: "#c8f751" }}>$$…$$</code>, <code style={{ color: "#c8f751" }}>\(…\)</code>), <code style={{ color: "#7dd3fc" }}>image</code>, <code style={{ color: "#7dd3fc" }}>optionImages</code>, and <code style={{ color: "#7dd3fc" }}>explanation</code>.
                  </div>
                  {uploadedFileName && (
                    <div style={{ marginTop: 6, fontSize: 11, color: "#c8f751", fontWeight: 700 }}>
                      Loaded: {uploadedFileName}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" style={{ display: "none" }} onChange={handleFileUpload} />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    <Upload size={14} /> Choose File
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
                    onClick={() => handleConvertJson(SAMPLE_PAPER_JSON, "sample-katex.json")}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 9, border: "1px solid #2e2e2e", background: "#111", color: "#7dd3fc", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    <Sigma size={14} /> Load KaTeX Example
                  </button>
                </div>
              </div>

              <textarea
                rows={10}
                placeholder='Paste JSON here… remember to escape backslashes inside JSON strings: "\\frac{a}{b}" → "$\\\\frac{a}{b}$"'
                value={rawJson}
                onChange={(e) => handleConvertJson(e.target.value)}
                style={{
                  ...inputStyle,
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                  fontSize: 12,
                  lineHeight: 1.55,
                  resize: "vertical",
                  minHeight: 185,
                }}
              />

              {parseResult && (
                <div style={{
                  borderRadius: 14, padding: 14, display: "grid", gap: 12,
                  background: parseResult.ok ? "rgba(200,247,81,0.05)" : "rgba(248,113,113,0.08)",
                  border: `1px solid ${parseResult.ok ? "rgba(200,247,81,0.3)" : "rgba(248,113,113,0.35)"}`,
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 13, color: parseResult.ok ? "#c8f751" : "#fca5a5" }}>
                      {parseResult.ok ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                      {parseResult.ok
                        ? `Ready: ${parseResult.total} question${parseResult.total === 1 ? "" : "s"} converted`
                        : "Could not convert JSON"}
                    </div>
                    {parseResult.ok && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {totalQs > 0 && (
                          <button
                            type="button"
                            onClick={() => applyConverted(true)}
                            style={{ padding: "7px 12px", borderRadius: 9, border: "1px solid #353535", background: "#181818", color: "#e5e5e5", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                          >
                            + Append to Existing
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => applyConverted(false)}
                          style={{ padding: "7px 14px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
                        >
                          {totalQs > 0 ? "Replace & Edit Questions →" : "Apply & Review Questions →"}
                        </button>
                      </div>
                    )}
                  </div>

                  {parseResult.ok && (
                    <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                      {Object.entries(parseResult.counts).map(([subj, n]) => (
                        <span key={subj} style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#181818", border: "1px solid #2b2b2b", color: "#f4f4f4" }}>
                          {subj}: <span className="pem-num" style={{ color: "#c8f751" }}>{n}</span>
                        </span>
                      ))}
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#181818", border: "1px solid #2b2b2b", color: "#7dd3fc" }}>
                        KaTeX Qs: <span className="pem-num">{parseResult.mathCount}</span>
                      </span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#181818", border: "1px solid #2b2b2b", color: "#c084fc" }}>
                        Images: <span className="pem-num">{parseResult.imageCount}</span>
                      </span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "#181818", border: "1px solid #2b2b2b", color: parseResult.estimatedBytes > FIRESTORE_SAFE_DOC_BYTES ? "#f87171" : "#949494" }}>
                        Size: <span className="pem-num">{formatBytes(parseResult.estimatedBytes)}</span>
                      </span>
                    </div>
                  )}

                  {parseResult.errors?.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5, color: "#fca5a5", lineHeight: 1.55 }}>
                      {parseResult.errors.slice(0, 6).map((err, i) => <li key={i}>{err}</li>)}
                    </ul>
                  )}
                  {parseResult.warnings?.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5, color: "#fcd34d", lineHeight: 1.55 }}>
                      {parseResult.warnings.slice(0, 5).map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  )}

                  {jsonPreviewSamples.length > 0 && (
                    <div style={{ display: "grid", gap: 8, paddingTop: 6, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Rendered Preview (first {jsonPreviewSamples.length})
                      </div>
                      <div style={{ display: "grid", gap: 10 }}>
                        {jsonPreviewSamples.map((s, k) => (
                          <QuestionPreviewCard
                            key={k}
                            q={s.q}
                            index={s.idx}
                            subject={s.subj}
                            onZoom={(src, alt) => setLightbox({ src, alt })}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── VISUAL QUESTION STUDIO TAB ── */}
          {mode === "questions" && (
            <div>
              {/* Subject Tabs + Add Question */}
              <div className="pem-toolbar">
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {subjectKeys.map((s) => {
                    const count = (questions[s] || []).length;
                    const active = activeSubject === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => { setActiveSubject(s); setPage(1); }}
                        style={{
                          padding: "6px 12px", borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                          border: active ? "1px solid #c8f751" : "1px solid #2c2c2c",
                          background: active ? "rgba(200,247,81,0.14)" : "#191919",
                          color: active ? "#c8f751" : "#a3a3a3",
                        }}
                      >
                        {s} (<span className="pem-num">{count}</span>)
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

              {/* Search + View Mode Switcher */}
              {currentList.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ position: "relative", flex: 1, minWidth: 180 }}>
                    <Search size={14} color="#6f6f6f" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
                    <input
                      style={{ ...inputStyle, paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: 12 }}
                      placeholder={`Search ${activeSubject} questions or topics…`}
                      value={searchQuery}
                      onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                    />
                  </div>
                  <div style={{ display: "inline-flex", background: "#0f0f0f", border: "1px solid #2b2b2b", borderRadius: 9, padding: 2 }}>
                    {[
                      { id: "edit", label: "Edit" },
                      { id: "split", label: "Split", icon: <Layers size={12} /> },
                      { id: "preview", label: "Preview", icon: <Eye size={12} /> },
                    ].map((vm) => (
                      <button
                        key={vm.id}
                        type="button"
                        onClick={() => setViewMode(vm.id)}
                        style={{
                          display: "inline-flex", alignItems: "center", gap: 4,
                          padding: "5px 10px", borderRadius: 7, border: "none", cursor: "pointer",
                          fontFamily: "inherit", fontSize: 11.5, fontWeight: 700,
                          background: viewMode === vm.id ? "#c8f751" : "transparent",
                          color: viewMode === vm.id ? "#0b0b0b" : "#949494",
                        }}
                      >
                        {vm.icon} {vm.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {uploadNotice && (
                <div style={{ marginBottom: 12, padding: "8px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600, background: "rgba(200,247,81,0.08)", border: "1px solid rgba(200,247,81,0.28)", color: "#d9f99d", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span>{uploadNotice}</span>
                  <button type="button" onClick={() => setUploadNotice("")} style={{ background: "none", border: "none", color: "#949494", cursor: "pointer", display: "flex" }}><X size={13} /></button>
                </div>
              )}

              {currentList.length === 0 ? (
                <div style={{ background: "#181818", border: "1px dashed #2e2e2e", borderRadius: 14, padding: 34, textAlign: "center", color: "#8c8c8c", fontSize: 13 }}>
                  No questions in <strong>{activeSubject}</strong> yet. Add one manually or switch to <strong>JSON Import</strong>.
                </div>
              ) : visibleItems.length === 0 ? (
                <div style={{ background: "#181818", border: "1px dashed #2e2e2e", borderRadius: 14, padding: 28, textAlign: "center", color: "#8c8c8c", fontSize: 13 }}>
                  No questions match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 14 }}>
                  {visibleItems.map(({ item: q, origIdx: qi }) => {
                    const safeImg = isSafeImageUrl(q.image) ? q.image : "";
                    const isInlineImg = safeImg.startsWith("data:");
                    const optList = Array.isArray(q.options) && q.options.length ? q.options : ["", "", "", ""];
                    const optCount = Math.max(4, Math.min(5, optList.length));
                    const optImgs = Array.isArray(q.optionImages) ? q.optionImages : [];
                    const safeExpImg = isSafeImageUrl(q.explanationImage) ? q.explanationImage : "";

                    return (
                      <div key={q.id || qi} style={{ background: "#181818", border: "1px solid #282828", borderRadius: 15, padding: 14, display: "grid", gap: 12 }}>
                        {/* Card Header */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span className="pem-num" style={{ fontSize: 12, fontWeight: 800, color: "#c8f751" }}>
                              Q{qi + 1} · {activeSubject}
                            </span>
                            {safeImg && (
                              <span style={{ fontSize: 9.5, fontWeight: 800, padding: "2px 6px", borderRadius: 99, background: isInlineImg ? "rgba(251,191,36,0.14)" : "rgba(74,222,128,0.14)", color: isInlineImg ? "#fbbf24" : "#4ade80" }}>
                                {isInlineImg ? "INLINE IMG" : "IMG URL"}
                              </span>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
                            <input
                              style={{ ...inputStyle, width: 132, padding: "5px 9px", fontSize: 11.5 }}
                              placeholder="Topic"
                              value={q.topic || ""}
                              onChange={(e) => updateQuestion(qi, { topic: e.target.value })}
                            />
                            <select
                              style={{ ...inputStyle, width: 92, padding: "5px 7px", fontSize: 11.5 }}
                              value={q.difficulty || "Medium"}
                              onChange={(e) => updateQuestion(qi, { difficulty: e.target.value })}
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                            <select
                              style={{ ...inputStyle, width: 108, padding: "5px 7px", fontSize: 11.5 }}
                              value={activeSubject}
                              onChange={(e) => moveQuestionToSubject(qi, e.target.value)}
                              title="Move to subject"
                            >
                              {subjectKeys.map((sk) => <option key={sk} value={sk}>{sk}</option>)}
                            </select>
                            <button type="button" className="pem-mini-btn" disabled={qi === 0} onClick={() => moveQuestion(qi, -1)} title="Move up"><ArrowUp size={12} /></button>
                            <button type="button" className="pem-mini-btn" disabled={qi === currentList.length - 1} onClick={() => moveQuestion(qi, 1)} title="Move down"><ArrowDown size={12} /></button>
                            <button type="button" className="pem-mini-btn" onClick={() => duplicateQuestion(qi)} title="Duplicate question"><Copy size={12} /></button>
                            <button
                              type="button"
                              onClick={() => removeQuestion(qi)}
                              style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.28)", color: "#f87171", borderRadius: 7, cursor: "pointer", padding: "5px 7px", display: "flex" }}
                              title="Delete question"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Content Area (Edit / Split / Preview) */}
                        <div className={viewMode === "split" ? "pem-q-split" : ""} style={{ display: "grid", gap: 12 }}>
                          {viewMode !== "preview" && (
                            <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
                              {/* KaTeX Quick-Insert Toolbar */}
                              <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
                                <span style={{ fontSize: 10, fontWeight: 800, color: "#6f6f6f", textTransform: "uppercase", marginRight: 2 }}>
                                  KaTeX:
                                </span>
                                {KATEX_SNIPPETS.map((sn) => (
                                  <button
                                    key={sn.label}
                                    type="button"
                                    className="pem-katex-btn"
                                    title={sn.title}
                                    onClick={() => insertLatexAtCursor(qi, sn.insert)}
                                  >
                                    {sn.label}
                                  </button>
                                ))}
                              </div>

                              {/* Question Stem */}
                              <textarea
                                ref={(el) => { textareaRefs.current[`${activeSubject}:${qi}:q`] = el; }}
                                rows={3}
                                style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }}
                                placeholder="Question text (supports KaTeX like $\frac{1}{2}mv^2$ and $$...$$ display math)…"
                                value={q.q || ""}
                                onChange={(e) => updateQuestion(qi, { q: e.target.value })}
                              />

                              {/* Question Diagram Image Controls */}
                              <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  const f = e.dataTransfer?.files?.[0];
                                  if (f) handleUploadImage(f, qi, "q");
                                }}
                                style={{ background: "#121212", border: "1px dashed #2e2e2e", borderRadius: 10, padding: 8, display: "grid", gap: 8 }}
                              >
                                <div className="pem-img-row">
                                  {renderUploadButton(qi, "q", -1, "Upload Diagram")}
                                  <input
                                    style={{ ...inputStyle, padding: "6px 10px", fontSize: 12 }}
                                    placeholder="…or paste diagram image URL (https://…)"
                                    value={q.image || ""}
                                    onChange={(e) => updateQuestion(qi, { image: e.target.value })}
                                  />
                                  {q.image ? (
                                    <button
                                      type="button"
                                      className="pem-mini-btn"
                                      onClick={() => updateQuestion(qi, { image: "" })}
                                      title="Remove diagram"
                                      style={{ color: "#f87171", borderColor: "rgba(248,113,113,0.3)" }}
                                    >
                                      <X size={13} />
                                    </button>
                                  ) : <span />}
                                </div>
                                {safeImg && viewMode === "edit" && (
                                  <div>
                                    <button
                                      type="button"
                                      className="pem-diagram-box"
                                      onClick={() => setLightbox({ src: safeImg, alt: `Q${qi + 1} · ${activeSubject} diagram` })}
                                    >
                                      <img src={safeImg} alt={`Q${qi + 1} preview`} style={{ maxHeight: 130 }} />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Options Grid */}
                              <div className="pem-opts-grid">
                                {Array.from({ length: optCount }).map((_, oi) => {
                                  const rowKey = `${q.id || qi}:${oi}`;
                                  const optImg = optImgs[oi] || "";
                                  const showImgRow = Boolean(optImg) || Boolean(openOptImgRows[rowKey]);
                                  const isAns = Number(q.ans) === oi;
                                  return (
                                    <div key={oi} style={{ display: "grid", gap: 5, background: "#121212", border: `1px solid ${isAns ? "rgba(200,247,81,0.45)" : "#262626"}`, borderRadius: 10, padding: 8 }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                        <input
                                          type="radio"
                                          name={`ans-${activeSubject}-${qi}`}
                                          checked={isAns}
                                          onChange={() => updateQuestion(qi, { ans: oi })}
                                          title="Mark as correct answer"
                                          style={{ accentColor: "#c8f751", cursor: "pointer", flexShrink: 0 }}
                                        />
                                        <span className="pem-num" style={{ fontSize: 11, fontWeight: 800, color: isAns ? "#c8f751" : "#6f6f6f", width: 12 }}>
                                          {String.fromCharCode(65 + oi)}
                                        </span>
                                        <input
                                          style={{ ...inputStyle, padding: "6px 9px", fontSize: 12, borderColor: "#262626" }}
                                          placeholder={`Option ${String.fromCharCode(65 + oi)} (KaTeX OK)`}
                                          value={optList[oi] || ""}
                                          onChange={(e) => updateOption(qi, oi, e.target.value)}
                                        />
                                        <button
                                          type="button"
                                          className="pem-mini-btn"
                                          title="Add/toggle option image"
                                          onClick={() => setOpenOptImgRows((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }))}
                                          style={optImg ? { borderColor: "#7dd3fc", color: "#7dd3fc" } : undefined}
                                        >
                                          <Link2 size={12} />
                                        </button>
                                      </div>
                                      {showImgRow && (
                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                          {renderUploadButton(qi, "opt", oi, "")}
                                          <input
                                            style={{ ...inputStyle, padding: "5px 8px", fontSize: 11 }}
                                            placeholder="Option image URL…"
                                            value={optImg}
                                            onChange={(e) => updateOptionImage(qi, oi, e.target.value)}
                                          />
                                          {optImg && (
                                            <button
                                              type="button"
                                              className="pem-mini-btn"
                                              onClick={() => updateOptionImage(qi, oi, "")}
                                              style={{ color: "#f87171" }}
                                            >
                                              <X size={11} />
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Explanation & Solution Image */}
                              <div style={{ display: "grid", gap: 6, background: "#121212", border: "1px solid #242424", borderRadius: 10, padding: 8 }}>
                                <span style={{ fontSize: 10, fontWeight: 800, color: "#4ade80", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                  Explanation / Solution (optional, shown after exam)
                                </span>
                                <textarea
                                  rows={2}
                                  style={{ ...inputStyle, fontSize: 12, resize: "vertical" }}
                                  placeholder="Step-by-step solution (supports KaTeX)…"
                                  value={q.explanation || ""}
                                  onChange={(e) => updateQuestion(qi, { explanation: e.target.value })}
                                />
                                <div className="pem-img-row">
                                  {renderUploadButton(qi, "exp", -1, "Solution Image")}
                                  <input
                                    style={{ ...inputStyle, padding: "5px 9px", fontSize: 11.5 }}
                                    placeholder="…or paste explanation image URL"
                                    value={q.explanationImage || ""}
                                    onChange={(e) => updateQuestion(qi, { explanationImage: e.target.value })}
                                  />
                                  {safeExpImg ? (
                                    <button
                                      type="button"
                                      className="pem-mini-btn"
                                      onClick={() => updateQuestion(qi, { explanationImage: "" })}
                                      style={{ color: "#f87171" }}
                                    >
                                      <X size={12} />
                                    </button>
                                  ) : <span />}
                                </div>
                              </div>
                            </div>
                          )}

                          {viewMode !== "edit" && (
                            <QuestionPreviewCard
                              q={q}
                              index={qi}
                              subject={activeSubject}
                              onZoom={(src, alt) => setLightbox({ src, alt })}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, paddingTop: 6 }}>
                      <button
                        type="button"
                        className="pem-mini-btn"
                        disabled={safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft size={14} /> Prev
                      </button>
                      <span className="pem-num" style={{ fontSize: 12, color: "#a3a3a3", fontWeight: 700 }}>
                        Page {safePage} of {totalPages} · {filteredIndexed.length} shown
                      </span>
                      <button
                        type="button"
                        className="pem-mini-btn"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      >
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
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

        {/* Footer with Firestore Size Meter */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 18px", borderTop: "1px solid #242424", flexWrap: "wrap", background: "#101010", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11.5, color: "#8c8c8c" }}>
              Questions: <strong className="pem-num" style={{ color: "#c8f751" }}>{totalQs || parseResult?.total || 0}</strong>
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }} title="Firestore stores each paper in a 1 MiB document. Upload diagrams to Firebase Storage to keep size small.">
              <div style={{ width: 72, height: 5, borderRadius: 99, background: "#262626", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${sizeRatio}%`, background: sizeColor, transition: "width .25s ease" }} />
              </div>
              <span className="pem-num" style={{ fontSize: 11, color: sizeColor, fontWeight: 700 }}>
                {formatBytes(docBytes)} / 920 KB
              </span>
            </div>
          </div>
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
              disabled={saving || Boolean(uploadingKey)}
              onClick={handleSubmit}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 10, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12.5, fontWeight: 800, cursor: saving ? "wait" : "pointer", fontFamily: "inherit", opacity: saving || uploadingKey ? 0.65 : 1 }}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save Paper to DB"}
            </button>
          </div>
        </div>
      </div>

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
