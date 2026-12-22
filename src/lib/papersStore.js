// ============================================================
//  papersStore — dynamic PYQ paper CRUD + smart JSON converter.
//  • Metadata list lives in `config/customPapers` (fast listing)
//  • Full question banks live in `papers/{paperId}` (loaded on demand)
//  • Built-in PAPER_SETS / QUESTION_BANK remain untouched unless
//    overridden by a custom paper with the same `id`.
// ============================================================

import { db } from "./firebase.js";

const CUSTOM_PAPERS_CACHE_KEY = "eamcet_custom_papers";
export const STANDARD_SUBJECTS = ["Physics", "Chemistry", "Mathematics", "Biology"];

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

function normalizeSubjectName(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return "Physics";
  if (s.startsWith("phy")) return "Physics";
  if (s.startsWith("chem")) return "Chemistry";
  if (s.startsWith("math") || s === "mpc") return "Mathematics";
  if (s.startsWith("bio") || s.startsWith("bot") || s.startsWith("zoo")) return "Biology";
  const clean = String(raw).trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function normalizeDifficulty(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s.startsWith("e")) return "Easy";
  if (s.startsWith("h")) return "Hard";
  return "Medium";
}

function extractOptions(item) {
  const raw = item.options ?? item.choices ?? item.opts ?? item.answers;
  if (Array.isArray(raw)) {
    return raw.map((o) => {
      if (typeof o === "string" || typeof o === "number") return String(o).trim();
      if (o && typeof o === "object") return String(o.text ?? o.label ?? o.value ?? "").trim();
      return "";
    }).filter((o) => o !== "");
  }
  if (raw && typeof raw === "object") {
    const keys = ["A", "B", "C", "D", "a", "b", "c", "d", "1", "2", "3", "4"];
    const found = [];
    for (const k of ["A", "B", "C", "D"]) {
      const v = raw[k] ?? raw[k.toLowerCase()];
      if (v !== undefined && v !== null) found.push(String(v).trim());
    }
    if (found.length) return found;
    return Object.keys(raw)
      .filter((k) => keys.includes(k) || raw[k] !== undefined)
      .slice(0, 4)
      .map((k) => String(raw[k] ?? "").trim());
  }
  // Support flat keys: optionA / optionB / optionC / optionD or a / b / c / d
  const flat = [
    item.optionA ?? item.option_a ?? item.option1 ?? item.A,
    item.optionB ?? item.option_b ?? item.option2 ?? item.B,
    item.optionC ?? item.option_c ?? item.option3 ?? item.C,
    item.optionD ?? item.option_d ?? item.option4 ?? item.D,
  ].filter((x) => x !== undefined && x !== null && String(x).trim() !== "");
  if (flat.length) return flat.map((x) => String(x).trim());
  return [];
}

function extractAnswerIndex(item, options) {
  const raw =
    item.ans ??
    item.answer ??
    item.correct ??
    item.correctAnswer ??
    item.correct_answer ??
    item.correctOption ??
    item.correct_option ??
    item.correctIndex ??
    item.correct_index ??
    item.key;

  if (raw === undefined || raw === null || raw === "") return { index: 0, warned: true };

  if (typeof raw === "number" && Number.isFinite(raw)) {
    if (raw >= 0 && raw < options.length) return { index: Math.trunc(raw), warned: false };
    // Auto-convert 1-based answer index (1..4 -> 0..3)
    if (raw >= 1 && raw <= options.length) return { index: Math.trunc(raw) - 1, warned: false };
    return { index: 0, warned: true };
  }

  const s = String(raw).trim();
  const upper = s.toUpperCase();
  if (/^[A-D]$/.test(upper)) {
    const idx = upper.charCodeAt(0) - 65;
    if (idx < options.length) return { index: idx, warned: false };
  }
  if (/^[1-4]$/.test(s)) {
    const idx = Number(s) - 1;
    if (idx < options.length) return { index: idx, warned: false };
  }
  if (/^0$/.test(s)) return { index: 0, warned: false };

  // Match by option text (case-insensitive)
  const textIdx = options.findIndex((o) => o.toLowerCase() === s.toLowerCase());
  if (textIdx >= 0) return { index: textIdx, warned: false };

  return { index: 0, warned: true };
}

function normalizeQuestion(item, idx, fallbackSubject) {
  if (!item || typeof item !== "object") return { q: null, error: `Row ${idx + 1}: not a question object` };
  const text = String(item.q ?? item.question ?? item.text ?? item.prompt ?? item.stem ?? "").trim();
  if (!text) return { q: null, error: `Row ${idx + 1}: missing question text` };

  const options = extractOptions(item);
  if (options.length < 2) return { q: null, error: `Row ${idx + 1} ("${text.slice(0, 32)}…"): needs at least 2 options` };

  const { index: ans, warned } = extractAnswerIndex(item, options);
  const subject = normalizeSubjectName(item.subject ?? item.subj ?? item.section ?? fallbackSubject);
  const prefix = subject.slice(0, 1).toLowerCase();

  return {
    subject,
    q: {
      id: String(item.id || `${prefix}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`),
      q: text,
      options: options.slice(0, 5),
      ans,
      topic: String(item.topic ?? item.chapter ?? item.unit ?? "General").trim() || "General",
      difficulty: normalizeDifficulty(item.difficulty ?? item.level),
      ...(item.explanation ? { explanation: String(item.explanation).trim() } : {}),
      ...(item.image ? { image: String(item.image).trim() } : {}),
    },
    warning: warned ? `Row ${idx + 1}: answer could not be matched cleanly, defaulted to Option A` : null,
  };
}

/**
 * Smart JSON-to-PYQ converter. Accepts:
 *   1. Native subject-keyed object: { Physics: [...], Chemistry: [...], Mathematics: [...] }
 *   2. Metadata wrapper: { label, year, shift, date, duration, questions: {... | [...]} }
 *   3. Flat array of questions with `subject` field: [ { q, options, ans, subject, ... } ]
 */
export function parseAndConvertPaperJson(rawInput, fallbackMeta = {}) {
  const errors = [];
  const warnings = [];
  let parsed;

  if (typeof rawInput === "string") {
    try {
      parsed = JSON.parse(rawInput);
    } catch (e) {
      return {
        ok: false,
        errors: [`Invalid JSON syntax: ${e.message}`],
        warnings: [],
        meta: null,
        questions: {},
        counts: {},
        total: 0,
      };
    }
  } else {
    parsed = rawInput;
  }

  if (!parsed || typeof parsed !== "object") {
    return {
      ok: false,
      errors: ["JSON must be an object or an array of question objects."],
      warnings: [],
      meta: null,
      questions: {},
      counts: {},
      total: 0,
    };
  }

  // Extract metadata if present
  const isWrapper = !Array.isArray(parsed) && (parsed.questions || parsed.questionBank || parsed.data);
  const metaSrc = isWrapper ? parsed : {};
  const payload = isWrapper
    ? (parsed.questions ?? parsed.questionBank ?? parsed.data)
    : parsed;

  const grouped = {};
  let rowIndex = 0;

  const pushNormalized = (res) => {
    if (res.error) { errors.push(res.error); return; }
    if (res.warning) warnings.push(res.warning);
    if (!grouped[res.subject]) grouped[res.subject] = [];
    grouped[res.subject].push(res.q);
  };

  if (Array.isArray(payload)) {
    payload.forEach((item) => {
      pushNormalized(normalizeQuestion(item, rowIndex++, item?.subject || fallbackMeta.defaultSubject || "Physics"));
    });
  } else if (payload && typeof payload === "object") {
    Object.entries(payload).forEach(([key, list]) => {
      if (!Array.isArray(list)) return;
      const subj = normalizeSubjectName(key);
      list.forEach((item) => {
        pushNormalized(normalizeQuestion(item, rowIndex++, subj));
      });
    });
  }

  const subjects = Object.keys(grouped).filter((s) => grouped[s].length > 0);
  const counts = {};
  let total = 0;
  subjects.forEach((s) => {
    counts[s] = grouped[s].length;
    total += grouped[s].length;
  });

  if (total === 0) {
    errors.push("No valid questions found. Provide subject keys (Physics/Chemistry/Mathematics) or an array of questions.");
  }

  const year = String(metaSrc.year || fallbackMeta.year || new Date().getFullYear());
  const shift = String(metaSrc.shift || fallbackMeta.shift || "Morning");
  const label = String(metaSrc.label || metaSrc.title || fallbackMeta.label || `TS EAMCET ${year} – ${shift} Shift`).trim();
  const id = String(metaSrc.id || fallbackMeta.id || `${slugify(year)}_${slugify(label) || Date.now().toString(36)}`).trim();

  const meta = {
    id,
    year,
    label,
    shift,
    date: String(metaSrc.date || fallbackMeta.date || `${year}-05-10`),
    duration: Math.max(10, Number(metaSrc.duration ?? fallbackMeta.duration ?? (total >= 120 ? 180 : Math.max(30, total)))),
    language: String(metaSrc.language || fallbackMeta.language || "English"),
    questions: total,
    subjects,
    available: metaSrc.available !== undefined ? Boolean(metaSrc.available) : (fallbackMeta.available !== false),
    custom: true,
  };

  return {
    ok: total > 0,
    meta,
    questions: grouped,
    counts,
    total,
    warnings: warnings.slice(0, 25),
    errors: errors.slice(0, 25),
    warningCount: warnings.length,
    errorCount: errors.length,
  };
}

export const SAMPLE_PAPER_JSON = JSON.stringify(
  {
    id: "2026_mock_sample",
    year: "2026",
    label: "TG EAPCET 2026 – Custom Practice Mock",
    shift: "Morning",
    date: "2026-05-12",
    duration: 180,
    language: "English",
    questions: {
      Physics: [
        {
          id: "p_1",
          q: "The dimensional formula of Planck's constant is:",
          options: ["[M L² T⁻¹]", "[M L T⁻¹]", "[M L² T⁻²]", "[M L⁻¹ T⁻¹]"],
          ans: 0,
          topic: "Units & Measurement",
          difficulty: "Easy",
        },
      ],
      Chemistry: [
        {
          id: "c_1",
          q: "Which of the following has the highest electronegativity?",
          options: ["Oxygen", "Nitrogen", "Fluorine", "Chlorine"],
          ans: "C",
          topic: "Periodic Classification",
          difficulty: "Easy",
        },
      ],
      Mathematics: [
        {
          id: "m_1",
          q: "The derivative of sin(x²) with respect to x is:",
          options: ["cos(x²)", "2x cos(x²)", "2 cos(x²)", "x cos(x²)"],
          ans: 1,
          topic: "Differentiation",
          difficulty: "Medium",
        },
      ],
    },
  },
  null,
  2
);

// ─── Persistence ──────────────────────────────────────────────────────────────
export function cachedCustomPapers() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_PAPERS_CACHE_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

export async function fetchCustomPapers() {
  const doc = await db.get("config/customPapers").catch(() => null);
  const list = Array.isArray(doc?.papers) ? doc.papers : [];
  try {
    localStorage.setItem(CUSTOM_PAPERS_CACHE_KEY, JSON.stringify(list));
  } catch (_) {}
  return list;
}

export async function fetchPaperQuestions(paperId, builtInBank = {}) {
  try {
    const remote = await db.get(`papers/${paperId}`);
    if (remote?.questions && typeof remote.questions === "object") {
      return remote.questions;
    }
  } catch (_) {}
  return builtInBank?.[paperId] || null;
}

export async function saveCustomPaper(meta, questionsBySubject) {
  const existing = await fetchCustomPapers();
  const subjects = Object.keys(questionsBySubject || {}).filter(
    (s) => Array.isArray(questionsBySubject[s]) && questionsBySubject[s].length > 0
  );
  const total = subjects.reduce((n, s) => n + questionsBySubject[s].length, 0);

  const now = Date.now();
  const cleanMeta = {
    id: slugify(meta.id) || `paper_${now.toString(36)}`,
    year: String(meta.year || new Date().getFullYear()),
    label: String(meta.label || "Untitled Paper").trim(),
    shift: String(meta.shift || "Morning"),
    date: String(meta.date || `${meta.year || new Date().getFullYear()}-05-10`),
    duration: Math.max(5, Number(meta.duration) || 180),
    language: String(meta.language || "English"),
    questions: total > 0 ? total : Number(meta.questions || 0),
    subjects: subjects.length ? subjects : (Array.isArray(meta.subjects) && meta.subjects.length ? meta.subjects : ["Physics", "Chemistry", "Mathematics"]),
    available: meta.available !== false,
    custom: true,
    updatedAt: now,
  };

  // Save full question bank doc first (only if provided)
  if (questionsBySubject && typeof questionsBySubject === "object" && total > 0) {
    await db.set(`papers/${cleanMeta.id}`, {
      id: cleanMeta.id,
      questions: questionsBySubject,
      total,
      updatedAt: now,
    });
  }

  const idx = existing.findIndex((p) => p.id === cleanMeta.id);
  const nextList = idx >= 0
    ? existing.map((p, i) => (i === idx ? { ...p, ...cleanMeta } : p))
    : [{ ...cleanMeta, createdAt: now }, ...existing];

  await db.set("config/customPapers", { papers: nextList, updatedAt: now });
  try {
    localStorage.setItem(CUSTOM_PAPERS_CACHE_KEY, JSON.stringify(nextList));
  } catch (_) {}

  return { meta: cleanMeta, list: nextList };
}

export async function deleteCustomPaper(paperId) {
  const existing = await fetchCustomPapers();
  const nextList = existing.filter((p) => p.id !== paperId);
  await Promise.all([
    db.set("config/customPapers", { papers: nextList, updatedAt: Date.now() }),
    db.remove(`papers/${paperId}`).catch(() => {}),
  ]);
  try {
    localStorage.setItem(CUSTOM_PAPERS_CACHE_KEY, JSON.stringify(nextList));
  } catch (_) {}
  return nextList;
}

export function mergePapers(builtInPapers = [], customPapers = []) {
  const byId = new Map();
  builtInPapers.forEach((p) => byId.set(p.id, { ...p, custom: false }));
  customPapers.forEach((p) => byId.set(p.id, { ...(byId.get(p.id) || {}), ...p, custom: true }));
  return [...byId.values()].sort((a, b) => Number(b.year || 0) - Number(a.year || 0) || String(b.date || "").localeCompare(String(a.date || "")));
}

export function exportPaperJson(paper, questionsBySubject) {
  const payload = {
    id: paper.id,
    year: paper.year,
    label: paper.label,
    shift: paper.shift,
    date: paper.date,
    duration: paper.duration,
    language: paper.language || "English",
    questions: questionsBySubject || {},
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${paper.id}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
