// ============================================================
//  papersStore — dynamic PYQ paper CRUD + smart JSON converter.
//  • Metadata list lives in `config/customPapers` (fast listing)
//  • Full question banks live in `papers/{paperId}` (loaded on demand)
//  • Supports KaTeX math ($...$, $$...$$, \(...\), \[...\]),
//    question images, option images, and explanation images.
//  • Built-in PAPER_SETS / QUESTION_BANK remain untouched unless
//    overridden by a custom paper with the same `id`.
// ============================================================

import { db } from "./firebase.js";
import {
  FIRESTORE_SAFE_DOC_BYTES,
  estimateJsonBytes,
  formatBytes,
  isSafeImageUrl,
} from "./mediaUpload.js";

const CUSTOM_PAPERS_CACHE_KEY = "eamcet_custom_papers";
export const STANDARD_SUBJECTS = ["Physics", "Chemistry", "Mathematics", "Biology"];
export { FIRESTORE_SAFE_DOC_BYTES, estimateJsonBytes, formatBytes };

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

function cleanImageUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  return isSafeImageUrl(trimmed) ? trimmed : "";
}

function pickImageField(obj, keys) {
  if (!obj || typeof obj !== "object") return "";
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "string" && val.trim()) {
      const cleaned = cleanImageUrl(val);
      if (cleaned) return cleaned;
    }
  }
  return "";
}

function extractOptionsAndImages(item) {
  const raw = item.options ?? item.choices ?? item.opts ?? item.answers;
  const rawOptImgs = Array.isArray(item.optionImages ?? item.option_images)
    ? (item.optionImages ?? item.option_images)
    : [];

  let options = [];
  let optionImages = [];

  if (Array.isArray(raw)) {
    raw.forEach((o, i) => {
      if (typeof o === "string" || typeof o === "number") {
        const text = String(o).trim();
        const img = cleanImageUrl(rawOptImgs[i]);
        if (text !== "" || img) {
          options.push(text);
          optionImages.push(img);
        }
      } else if (o && typeof o === "object") {
        const text = String(o.text ?? o.label ?? o.value ?? "").trim();
        const img = pickImageField(o, ["image", "imageUrl", "image_url", "img", "figure", "diagram"]) || cleanImageUrl(rawOptImgs[i]);
        if (text !== "" || img) {
          options.push(text);
          optionImages.push(img);
        }
      }
    });
  } else if (raw && typeof raw === "object") {
    const keys = ["A", "B", "C", "D"];
    const found = [];
    for (const k of keys) {
      const v = raw[k] ?? raw[k.toLowerCase()];
      if (v !== undefined && v !== null) found.push(v);
    }
    const sourceList = found.length
      ? found
      : Object.keys(raw).slice(0, 5).map((k) => raw[k]);
    sourceList.forEach((v, i) => {
      if (v && typeof v === "object") {
        options.push(String(v.text ?? v.label ?? v.value ?? "").trim());
        optionImages.push(pickImageField(v, ["image", "imageUrl", "image_url", "img"]) || cleanImageUrl(rawOptImgs[i]));
      } else {
        options.push(String(v ?? "").trim());
        optionImages.push(cleanImageUrl(rawOptImgs[i]));
      }
    });
  } else {
    // Flat keys: optionA..optionD or a..d
    const flat = [
      item.optionA ?? item.option_a ?? item.option1 ?? item.A,
      item.optionB ?? item.option_b ?? item.option2 ?? item.B,
      item.optionC ?? item.option_c ?? item.option3 ?? item.C,
      item.optionD ?? item.option_d ?? item.option4 ?? item.D,
    ];
    flat.forEach((v, i) => {
      const text = v !== undefined && v !== null ? String(v).trim() : "";
      const img = cleanImageUrl(rawOptImgs[i]);
      if (text !== "" || img) {
        options.push(text);
        optionImages.push(img);
      }
    });
  }

  options = options.slice(0, 5);
  optionImages = optionImages.slice(0, options.length);
  const hasAnyOptionImg = optionImages.some(Boolean);
  return { options, optionImages: hasAnyOptionImg ? optionImages : null };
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
  if (/^[A-E]$/.test(upper)) {
    const idx = upper.charCodeAt(0) - 65;
    if (idx < options.length) return { index: idx, warned: false };
  }
  if (/^[1-5]$/.test(s)) {
    const idx = Number(s) - 1;
    if (idx < options.length) return { index: idx, warned: false };
  }
  if (/^0$/.test(s)) return { index: 0, warned: false };

  // Match by option text (case-insensitive)
  const textIdx = options.findIndex((o) => o && o.toLowerCase() === s.toLowerCase());
  if (textIdx >= 0) return { index: textIdx, warned: false };

  return { index: 0, warned: true };
}

function normalizeQuestion(item, idx, fallbackSubject) {
  if (!item || typeof item !== "object") return { q: null, error: `Row ${idx + 1}: not a question object` };
  const text = String(item.q ?? item.question ?? item.text ?? item.prompt ?? item.stem ?? "").trim();
  const image = pickImageField(item, ["image", "imageUrl", "image_url", "img", "figure", "diagram"]);

  if (!text && !image) {
    return { q: null, error: `Row ${idx + 1}: missing question text and image` };
  }

  const rawImgProvided = Boolean(item.image || item.imageUrl || item.image_url || item.img || item.figure || item.diagram);
  const { options, optionImages } = extractOptionsAndImages(item);
  if (options.length < 2) {
    const label = text ? `"${text.slice(0, 32)}…"` : "diagram question";
    return { q: null, error: `Row ${idx + 1} (${label}): needs at least 2 options` };
  }

  const { index: ans, warned } = extractAnswerIndex(item, options);
  const subject = normalizeSubjectName(item.subject ?? item.subj ?? item.section ?? fallbackSubject);
  const prefix = subject.slice(0, 1).toLowerCase();
  const explanation = String(item.explanation ?? item.solution ?? item.hint ?? "").trim();
  const explanationImage = pickImageField(item, ["explanationImage", "explanation_image", "solutionImage", "solution_image"]);

  const warnings = [];
  if (warned) warnings.push(`Row ${idx + 1}: answer could not be matched cleanly, defaulted to Option A`);
  if (rawImgProvided && !image) warnings.push(`Row ${idx + 1}: invalid/unsafe image URL was skipped (use https://, /, or data:image/)`);

  return {
    subject,
    q: {
      id: String(item.id || `${prefix}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`),
      q: text,
      options,
      ans,
      topic: String(item.topic ?? item.chapter ?? item.unit ?? "General").trim() || "General",
      difficulty: normalizeDifficulty(item.difficulty ?? item.level),
      ...(explanation ? { explanation } : {}),
      ...(explanationImage ? { explanationImage } : {}),
      ...(image ? { image } : {}),
      ...(optionImages ? { optionImages } : {}),
    },
    warnings,
  };
}

function buildJsonSyntaxHint(raw) {
  const s = raw.trim();
  if (/^(export\s+|const\s+|let\s+|var\s+|module\.exports)/.test(s)) {
    return "Looks like a JS file — remove `export const ... =` and keep only the JSON object/array.";
  }
  if (/,\s*[}\]]/.test(s)) {
    return "Detected a trailing comma before `}` or `]` — JSON does not allow trailing commas.";
  }
  if (/\\[^"\\/bfnrtu]/.test(s)) {
    return "KaTeX backslashes inside JSON strings must be escaped as double backslashes (`\\\\frac`, `\\\\sqrt`, `\\\\theta`).";
  }
  return null;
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
    const cleaned = rawInput.replace(/^\uFEFF/, "").trim();
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      const hint = buildJsonSyntaxHint(cleaned);
      return {
        ok: false,
        errors: [`Invalid JSON syntax: ${e.message}${hint ? ` — ${hint}` : ""}`],
        warnings: [],
        meta: null,
        questions: {},
        counts: {},
        total: 0,
        estimatedBytes: 0,
        mathCount: 0,
        imageCount: 0,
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
      estimatedBytes: 0,
      mathCount: 0,
      imageCount: 0,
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
    if (Array.isArray(res.warnings) && res.warnings.length) {
      res.warnings.forEach((w) => warnings.push(w));
    }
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
  let mathCount = 0;
  let imageCount = 0;

  subjects.forEach((s) => {
    counts[s] = grouped[s].length;
    total += grouped[s].length;
    grouped[s].forEach((item) => {
      const textBlob = `${item.q} ${(item.options || []).join(" ")} ${item.explanation || ""}`;
      if (textBlob.includes("$") || textBlob.includes("\\(") || textBlob.includes("\\[")) mathCount++;
      if (item.image || item.explanationImage || (item.optionImages || []).some(Boolean)) imageCount++;
    });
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

  const estimatedBytes = estimateJsonBytes(grouped);
  if (estimatedBytes > FIRESTORE_SAFE_DOC_BYTES) {
    warnings.push(`Estimated paper size (${formatBytes(estimatedBytes)}) exceeds Firestore's safe 920 KB limit. Host large images via Firebase Storage or external HTTPS URLs.`);
  }

  return {
    ok: total > 0,
    meta,
    questions: grouped,
    counts,
    total,
    estimatedBytes,
    mathCount,
    imageCount,
    warnings: warnings.slice(0, 25),
    errors: errors.slice(0, 25),
    warningCount: warnings.length,
    errorCount: errors.length,
  };
}

export function estimatePaperBytes(questionsBySubject) {
  return estimateJsonBytes({ questions: questionsBySubject || {} });
}

export function sanitizeQuestionsForSave(questionsBySubject) {
  const cleaned = {};
  Object.entries(questionsBySubject || {}).forEach(([subj, list]) => {
    const valid = (Array.isArray(list) ? list : [])
      .filter((q) => {
        if (!q || typeof q !== "object") return false;
        const hasStem = Boolean(q.q?.trim()) || Boolean(cleanImageUrl(q.image));
        const opts = Array.isArray(q.options) ? q.options : [];
        const optImgs = Array.isArray(q.optionImages) ? q.optionImages : [];
        let validOpts = 0;
        for (let i = 0; i < opts.length; i++) {
          if ((opts[i] && String(opts[i]).trim()) || cleanImageUrl(optImgs[i])) validOpts++;
        }
        return hasStem && validOpts >= 2;
      })
      .map((q) => {
        const opts = (q.options || []).slice(0, 5).map((o) => String(o ?? "").trim());
        const rawOptImgs = Array.isArray(q.optionImages)
          ? q.optionImages.slice(0, opts.length).map((u) => cleanImageUrl(u))
          : [];
        // Keep trailing empty strings trimmed if no images exist
        const hasAnyOptImg = rawOptImgs.some(Boolean);
        const safeAns = Math.min(Math.max(0, Number(q.ans) || 0), Math.max(0, opts.length - 1));
        const out = {
          id: String(q.id || `${subj.slice(0, 1).toLowerCase()}_${Math.random().toString(36).slice(2, 7)}`),
          q: String(q.q || "").trim(),
          options: opts,
          ans: safeAns,
          topic: String(q.topic || "General").trim() || "General",
          difficulty: normalizeDifficulty(q.difficulty),
        };
        const img = cleanImageUrl(q.image);
        if (img) out.image = img;
        if (hasAnyOptImg) out.optionImages = rawOptImgs;
        if (q.explanation?.trim()) out.explanation = q.explanation.trim();
        const expImg = cleanImageUrl(q.explanationImage);
        if (expImg) out.explanationImage = expImg;
        return out;
      });
    if (valid.length) cleaned[subj] = valid;
  });
  return cleaned;
}

const SAMPLE_CIRCUIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 185" width="360" height="185" font-family="Arial, sans-serif">
  <rect width="360" height="185" fill="#ffffff"/>
  <g stroke="#111827" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="55,64 55,148 172,148"/>
    <polyline points="188,148 305,148 305,64"/>
    <line x1="55" y1="64" x2="110" y2="64"/>
    <line x1="250" y1="64" x2="305" y2="64"/>
    <polyline points="110,64 110,38 146,38"/>
    <polyline points="214,38 250,38 250,64"/>
    <polyline points="110,64 110,90 146,90"/>
    <polyline points="214,90 250,90 250,64"/>
    <rect x="146" y="26" width="68" height="24" rx="2" fill="#f8fafc"/>
    <rect x="146" y="78" width="68" height="24" rx="2" fill="#f8fafc"/>
    <line x1="172" y1="132" x2="172" y2="164" stroke-width="2.5"/>
    <line x1="188" y1="139" x2="188" y2="157" stroke-width="4.5"/>
    <line x1="74" y1="55" x2="96" y2="55" stroke="#0f766e" stroke-width="1.8"/>
    <polyline points="91,51 97,55 91,59" stroke="#0f766e" stroke-width="1.8"/>
  </g>
  <circle cx="110" cy="64" r="3.5" fill="#111827"/>
  <circle cx="250" cy="64" r="3.5" fill="#111827"/>
  <text x="180" y="19" text-anchor="middle" font-size="11.5" font-weight="700" fill="#111827">R1 = 6 &#937;</text>
  <text x="180" y="118" text-anchor="middle" font-size="11.5" font-weight="700" fill="#111827">R2 = 3 &#937;</text>
  <text x="180" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">6 &#937;</text>
  <text x="180" y="94" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">3 &#937;</text>
  <text x="162" y="139" text-anchor="end" font-size="12" font-weight="700" fill="#111827">+</text>
  <text x="198" y="139" text-anchor="start" font-size="13" font-weight="700" fill="#111827">&#8722;</text>
  <text x="180" y="177" text-anchor="middle" font-size="12" font-weight="700" fill="#111827">12 V</text>
  <text x="85" y="49" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f766e">I</text>
  <text x="102" y="76" text-anchor="end" font-size="11" font-weight="700" fill="#6b7280">A</text>
  <text x="258" y="76" text-anchor="start" font-size="11" font-weight="700" fill="#6b7280">B</text>
</svg>`;

const SAMPLE_CIRCUIT_IMAGE_URL = `data:image/svg+xml;base64,${
  typeof btoa === "function"
    ? btoa(SAMPLE_CIRCUIT_SVG)
    : Buffer.from(SAMPLE_CIRCUIT_SVG, "utf8").toString("base64")
}`;

export const SAMPLE_PAPER_JSON = JSON.stringify(
  {
    id: "2026_mock_sample",
    year: "2026",
    label: "TG EAPCET 2026 – Custom Practice Mock (KaTeX + Diagram Ready)",
    shift: "Morning",
    date: "2026-05-12",
    duration: 180,
    language: "English",
    questions: {
      Physics: [
        {
          id: "p_1",
          q: "In the circuit shown below, resistors $R_1 = 6\\,\\Omega$ and $R_2 = 3\\,\\Omega$ are connected in parallel across a $12\\,\\text{V}$ battery. Find the total current $I$ supplied by the battery.",
          image: SAMPLE_CIRCUIT_IMAGE_URL,
          options: ["$6\\,\\text{A}$", "$4\\,\\text{A}$", "$2\\,\\text{A}$", "$1.33\\,\\text{A}$"],
          ans: 0,
          topic: "Current Electricity",
          difficulty: "Easy",
          explanation: "Equivalent resistance in parallel is $$R_{\\text{eq}} = \\frac{R_1 R_2}{R_1 + R_2} = \\frac{6 \\times 3}{6 + 3} = 2\\,\\Omega$$. By Ohm's law, $I = \\frac{V}{R_{\\text{eq}}} = \\frac{12}{2} = 6\\,\\text{A}$.",
        },
      ],
      Chemistry: [
        {
          id: "c_1",
          q: "For a first-order reaction, the half-life period $t_{1/2}$ is given by:",
          options: ["$\\frac{0.693}{k}$", "$\\frac{1}{k[A]_0}$", "$\\frac{[A]_0}{2k}$", "$\\frac{2.303}{k}$"],
          ans: "A",
          topic: "Chemical Kinetics",
          difficulty: "Easy",
          explanation: "Half-life of a first-order reaction is independent of initial concentration $[A]_0$: $t_{1/2} = \\frac{\\ln 2}{k} \\approx \\frac{0.693}{k}$.",
        },
      ],
      Mathematics: [
        {
          id: "m_1",
          q: "Evaluate the definite integral $$I = \\int_0^{\\pi/2} \\sin^2 x \\, dx$$",
          options: ["$\\frac{\\pi}{4}$", "$\\frac{\\pi}{2}$", "$1$", "$\\frac{\\pi}{8}$"],
          ans: 0,
          topic: "Definite Integration",
          difficulty: "Medium",
          explanation: "Using King's property, $2I = \\int_0^{\\pi/2} (\\sin^2 x + \\cos^2 x)\\,dx = \\frac{\\pi}{2}$, so $I = \\frac{\\pi}{4}$.",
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
  const sanitized = questionsBySubject ? sanitizeQuestionsForSave(questionsBySubject) : null;
  const subjects = sanitized ? Object.keys(sanitized) : [];
  const total = subjects.reduce((n, s) => n + sanitized[s].length, 0);

  if (sanitized && total > 0) {
    const payloadBytes = estimatePaperBytes(sanitized);
    if (payloadBytes > 980 * 1024) {
      throw new Error(
        `Paper size is ${formatBytes(payloadBytes)}, exceeding Firestore's 1 MB document limit. Upload large diagrams via Firebase Storage or use external HTTPS image URLs.`
      );
    }
  }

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
  if (sanitized && total > 0) {
    await db.set(`papers/${cleanMeta.id}`, {
      id: cleanMeta.id,
      questions: sanitized,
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
