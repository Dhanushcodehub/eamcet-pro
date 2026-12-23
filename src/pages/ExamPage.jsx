import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Timer, Flag, Check, X, SkipForward, Zap, FileText, ArrowLeft,
  ArrowRight, LayoutGrid, Minus, Plus, AlertTriangle, ChevronRight, ZoomIn,
} from "lucide-react";
import { QUESTION_BANK } from "../data/index.js";
import { fetchPaperQuestions } from "../lib/papersStore.js";
import { isSafeImageUrl } from "../lib/mediaUpload.js";
import MathText from "../components/MathText.jsx";
import ImageLightbox from "../components/ImageLightbox.jsx";

const C = {
  bg: "#0b0b0b",
  soft: "#121212",
  card: "#171717",
  elevated: "#1e1e1e",
  border: "#262626",
  lime: "#c8f751",
  limeDim: "rgba(200,247,81,0.11)",
  limeBorder: "rgba(200,247,81,0.38)",
  text: "#f4f4f4",
  muted: "#949494",
  faint: "#636363",
  danger: "#f87171",
  warn: "#fbbf24",
  sky: "#7dd3fc",
};

const SUBJECT_COLORS = {
  Physics: "#7dd3fc",
  Chemistry: "#4ade80",
  Mathematics: "#fbbf77",
  Biology: "#f472b6",
};

const DIFF_COLORS = {
  Easy: { bg: "rgba(74,222,128,0.12)", color: "#4ade80", border: "rgba(74,222,128,0.3)" },
  Medium: { bg: "rgba(251,191,36,0.12)", color: "#fbbf24", border: "rgba(251,191,36,0.3)" },
  Hard: { bg: "rgba(248,113,113,0.12)", color: "#f87171", border: "rgba(248,113,113,0.3)" },
};

const STYLES = `
  @keyframes exPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
  @keyframes exSlideIn { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes exFade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

  .ex-shell {
    min-height: 100vh; min-height: 100dvh; height: 100vh; height: 100dvh;
    background: ${C.bg}; color: ${C.text};
    font-family: 'Plus Jakarta Sans', sans-serif;
    display: flex; flex-direction: column; overflow: hidden;
  }
  .ex-shell * { box-sizing: border-box; }
  .ex-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }

  .math-text { line-height: inherit; }
  .math-text .katex { font-size: 1.05em; color: inherit; }
  .math-inline-wrap { display: inline-block; max-width: 100%; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
  .math-display-wrap { display: block; width: 100%; overflow-x: auto; padding: 8px 0; text-align: center; }

  /* Header */
  .ex-header {
    background: ${C.soft}; border-bottom: 1px solid ${C.border};
    padding: 0 20px; height: 60px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .ex-brand-row { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
  .ex-icon-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    background: ${C.card}; color: ${C.text}; border: 1px solid ${C.border};
    border-radius: 10px; padding: 8px 11px; font-family: inherit; font-size: 12.5px; font-weight: 700;
    cursor: pointer; transition: border-color .15s, background .15s; white-space: nowrap; flex-shrink: 0;
  }
  .ex-icon-btn:hover { border-color: #3d3d3d; background: ${C.elevated}; }
  .ex-timer {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 7px 14px; border-radius: 12px;
    border: 1.5px solid ${C.border}; background: #0f0f0f; flex-shrink: 0;
  }
  .ex-timer.warn { border-color: rgba(251,191,36,0.45); background: rgba(251,191,36,0.08); }
  .ex-timer.danger { border-color: rgba(248,113,113,0.55); background: rgba(248,113,113,0.1); animation: exPulse 1.1s infinite; }

  .ex-submit-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 9px 18px; background: ${C.lime}; color: #0b0b0b;
    border: none; border-radius: 10px; font-family: inherit; font-size: 13px; font-weight: 800;
    cursor: pointer; white-space: nowrap; flex-shrink: 0;
    transition: transform .14s, background .14s;
  }
  .ex-submit-btn:hover { background: #daff75; transform: translateY(-1px); }

  /* Progress strip */
  .ex-progress-track { height: 3px; background: #1c1c1c; flex-shrink: 0; }
  .ex-progress-fill { height: 100%; background: linear-gradient(90deg, #9be12c, ${C.lime}); transition: width .35s ease; }

  /* Subject Tabs Bar */
  .ex-subtabs {
    display: flex; align-items: center; gap: 8px; padding: 9px 20px;
    background: #101010; border-bottom: 1px solid ${C.border};
    overflow-x: auto; flex-shrink: 0; scrollbar-width: none;
  }
  .ex-subtabs::-webkit-scrollbar { display: none; }
  .ex-subtab {
    position: relative; display: inline-flex; align-items: center; gap: 8px;
    padding: 7px 13px; border-radius: 10px; border: 1px solid ${C.border};
    background: ${C.card}; color: ${C.muted}; font-family: inherit; font-size: 12.5px; font-weight: 700;
    cursor: pointer; white-space: nowrap; overflow: hidden; flex-shrink: 0;
    transition: all .15s ease;
  }
  .ex-subtab:hover { color: ${C.text}; border-color: #3b3b3b; }
  .ex-subtab.active { color: #fff; background: #1f1f1f; }
  .ex-subtab-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2.5px; background: #262626; }
  .ex-subtab-bar > i { display: block; height: 100%; transition: width .3s ease; }

  /* Main body grid */
  .ex-body { flex: 1; display: grid; grid-template-columns: 1fr 296px; min-height: 0; overflow: hidden; }
  .ex-main { overflow-y: auto; padding: 24px 32px 32px; display: flex; flex-direction: column; min-width: 0; }
  .ex-q-container { max-width: 820px; width: 100%; margin: 0 auto; animation: exFade .2s ease; }

  /* Question Card */
  .ex-q-card {
    background: ${C.soft}; border: 1px solid ${C.border}; border-radius: 20px;
    padding: 24px 26px; margin-bottom: 18px;
  }
  .ex-meta-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; }
  .ex-q-text {
    color: ${C.text}; line-height: 1.8; font-weight: 500; margin: 0;
    overflow-wrap: anywhere; word-break: break-word;
  }
  .ex-q-diagram-wrap {
    margin-top: 16px; display: flex; justify-content: flex-start;
  }
  .ex-q-diagram-btn {
    position: relative; display: inline-flex; align-items: center; justify-content: center;
    background: #f8f9fa; border: 1px solid #d4d4d8; border-radius: 14px;
    padding: 10px; max-width: 100%; cursor: zoom-in; overflow: hidden;
    transition: transform .16s ease, box-shadow .16s ease;
  }
  .ex-q-diagram-btn:hover { transform: translateY(-1px); box-shadow: 0 10px 28px rgba(0,0,0,0.45); }
  .ex-q-diagram-btn img {
    display: block; max-width: 100%; max-height: 360px; width: auto; height: auto;
    object-fit: contain; border-radius: 8px;
  }
  .ex-zoom-pill {
    position: absolute; right: 8px; bottom: 8px;
    display: inline-flex; align-items: center; gap: 4px;
    background: rgba(11,11,11,0.78); color: #f4f4f4;
    border: 1px solid rgba(255,255,255,0.16);
    padding: 4px 8px; border-radius: 99px; font-size: 10.5px; font-weight: 700;
    backdrop-filter: blur(4px);
  }
  .ex-opt-img-wrap {
    position: relative; display: inline-flex; background: #f8f9fa;
    border: 1px solid #d4d4d8; border-radius: 9px; padding: 6px; max-width: 100%;
  }
  .ex-opt-img-wrap img {
    display: block; max-height: 110px; max-width: 100%; object-fit: contain; border-radius: 5px;
  }

  /* Options */
  .ex-opts { display: flex; flex-direction: column; gap: 11px; margin-bottom: 24px; }
  .ex-opt {
    display: flex; align-items: center; gap: 14px; width: 100%; text-align: left;
    padding: 15px 18px; border-radius: 15px; cursor: pointer; font-family: inherit;
    border: 1.5px solid ${C.border}; background: ${C.card}; color: ${C.text};
    line-height: 1.55; transition: border-color .16s ease, background .16s ease, transform .14s ease;
    min-width: 0;
  }
  .ex-opt:hover { border-color: ${C.limeBorder}; background: #1c1c1c; transform: translateX(2px); }
  .ex-opt.selected { border-color: ${C.lime}; background: ${C.limeDim}; box-shadow: 0 0 0 1px rgba(200,247,81,0.18); }
  .ex-opt-key {
    width: 30px; height: 30px; border-radius: 9px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Outfit', sans-serif; font-size: 13px; font-weight: 800;
    background: #232323; border: 1px solid #303030; color: ${C.muted};
    transition: all .16s ease;
  }
  .ex-opt.selected .ex-opt-key { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; }

  /* Desktop bottom nav */
  .ex-desktop-nav {
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    padding-top: 8px;
  }

  /* Right Palette */
  .ex-side {
    background: ${C.soft}; border-left: 1px solid ${C.border};
    display: flex; flex-direction: column; min-height: 0; overflow: hidden;
  }
  .ex-side-scroll { flex: 1; overflow-y: auto; padding: 16px 15px; }
  .ex-side-foot { padding: 12px 15px; border-top: 1px solid ${C.border}; background: #101010; flex-shrink: 0; }

  .ex-mini-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin-bottom: 14px; }
  .ex-mini-stat { background: ${C.card}; border: 1px solid ${C.border}; border-radius: 11px; padding: 9px 6px; text-align: center; }

  .ex-filter-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 14px; }
  .ex-filter-pill {
    padding: 5px 6px; border-radius: 8px; border: 1px solid ${C.border};
    background: ${C.card}; color: ${C.muted}; font-family: inherit; font-size: 11px; font-weight: 700;
    cursor: pointer; transition: all .15s;
  }
  .ex-filter-pill.active { background: ${C.lime}; color: #0b0b0b; border-color: ${C.lime}; }

  .ex-pgrid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
  .ex-pbtn {
    aspect-ratio: 1; border-radius: 9px; font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums;
    font-size: 12.5px; font-weight: 700; cursor: pointer;
    border: 1.5px solid ${C.border}; background: ${C.card}; color: ${C.muted};
    transition: transform .12s, border-color .14s, background .14s;
  }
  .ex-pbtn:hover { transform: scale(1.06); border-color: #4a4a4a; }

  /* Mobile-only elements */
  .ex-mobile-palette-btn { display: none; }
  .ex-mobile-bar { display: none; }
  .ex-drawer-backdrop { display: none; }
  .ex-drawer-close { display: none; }

  @media (max-width: 960px) {
    .ex-body { grid-template-columns: 1fr; }
    .ex-main { padding: 16px 14px 92px; }
    .ex-q-card { padding: 18px 16px; border-radius: 16px; }
    .ex-desktop-nav { display: none; }
    .ex-mobile-palette-btn { display: inline-flex; }
    .ex-drawer-close { display: inline-flex; }

    .ex-side {
      position: fixed; top: 0; right: 0; bottom: 0; width: min(320px, 88vw);
      z-index: 220; border-left: 1px solid #303030;
      box-shadow: -20px 0 60px rgba(0,0,0,0.75);
      transform: translateX(105%); transition: transform .24s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .ex-side.open { transform: translateX(0); }
    .ex-drawer-backdrop {
      display: block; position: fixed; inset: 0; z-index: 210;
      background: rgba(0,0,0,0.68); backdrop-filter: blur(4px);
    }

    .ex-mobile-bar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 100;
      background: rgba(16,16,16,0.96); backdrop-filter: blur(12px);
      border-top: 1px solid ${C.border};
      padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
      display: grid; grid-template-columns: auto auto auto 1fr; gap: 8px; align-items: center;
    }
  }

  @media (max-width: 600px) {
    .ex-header { height: auto; padding: 10px 12px; gap: 8px; }
    .ex-title-text { font-size: 13px !important; }
    .ex-hide-xs { display: none !important; }
    .ex-timer { padding: 6px 10px; gap: 6px; }
    .ex-timer-val { font-size: 15px !important; }
    .ex-submit-btn { padding: 8px 12px; font-size: 12px; }
    .ex-subtabs { padding: 8px 12px; }
    .ex-opt { padding: 13px 13px; gap: 11px; border-radius: 13px; }
    .ex-opt-key { width: 26px; height: 26px; font-size: 12px; }
    .ex-q-card { padding: 15px 14px; }
  }
`;

export default function ExamPage({ paper, onSubmit, onExit }) {
  const [remoteBank, setRemoteBank] = useState(() => (paper.custom ? null : QUESTION_BANK[paper.id] || null));
  const [loadingBank, setLoadingBank] = useState(() => Boolean(paper.custom || !QUESTION_BANK[paper.id]));
  const [answers, setAnswers] = useState({});
  const [visited, setVisited] = useState(() => new Set([0]));
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(paper.duration * 60);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [flagged, setFlagged] = useState(() => new Set());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState("all"); // all | left | flagged
  const [fontSize, setFontSize] = useState(17); // 15 | 17 | 19
  const [lightbox, setLightbox] = useState(null);
  const timerRef = useRef(null);
  const mainScrollRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchPaperQuestions(paper.id, QUESTION_BANK)
      .then((bank) => {
        if (!alive) return;
        setRemoteBank(bank || QUESTION_BANK[paper.id] || null);
      })
      .finally(() => {
        if (alive) setLoadingBank(false);
      });
    return () => { alive = false; };
  }, [paper.id]);

  const activeBank = remoteBank || QUESTION_BANK[paper.id] || {};
  const allQs = useMemo(
    () =>
      paper.subjects.flatMap((subj) =>
        (activeBank[subj] || []).map((item) => ({ ...item, subject: subj }))
      ),
    [paper.subjects, activeBank]
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const timeLeftRef = useRef(timeLeft);
  timeLeftRef.current = timeLeft;

  const handleSubmit = useCallback(() => {
    clearInterval(timerRef.current);
    const curAnswers = answersRef.current;
    let correct = 0;
    const subjectBreakdown = {};
    const questionResults = allQs.map((item) => {
      const subj = item.subject;
      if (!subjectBreakdown[subj]) subjectBreakdown[subj] = { correct: 0, total: 0, wrong: 0, skipped: 0 };
      subjectBreakdown[subj].total++;
      const userAns = curAnswers[item.id];
      const isCorrect = userAns === item.ans;
      if (userAns === undefined) subjectBreakdown[subj].skipped++;
      else if (isCorrect) {
        correct++;
        subjectBreakdown[subj].correct++;
      } else {
        subjectBreakdown[subj].wrong++;
      }
      return { ...item, userAnswer: userAns, isCorrect, subject: subj };
    });
    onSubmit({
      correct,
      total: allQs.length,
      subjectBreakdown,
      questionResults,
      timeTaken: Math.max(0, paper.duration * 60 - timeLeftRef.current),
      paperLabel: paper.label,
    });
  }, [allQs, onSubmit, paper.duration, paper.label]);

  // Countdown timer
  useEffect(() => {
    if (allQs.length === 0) return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleSubmit();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [allQs.length, handleSubmit]);

  const goToQuestion = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(allQs.length - 1, idx));
    setCurrent(clamped);
    setVisited((prev) => {
      if (prev.has(clamped)) return prev;
      const next = new Set(prev);
      next.add(clamped);
      return next;
    });
    setPaletteOpen(false);
    setLightbox(null);
    if (mainScrollRef.current) mainScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }, [allQs.length]);

  const toggleFlag = useCallback((qid) => {
    if (!qid) return;
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(qid)) next.delete(qid);
      else next.add(qid);
      return next;
    });
  }, []);

  // Keyboard shortcuts for desktop power users
  useEffect(() => {
    if (showConfirm || showExitConfirm || lightbox || allQs.length === 0) return undefined;
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const curQ = allQs[current];
      if (!curQ) return;
      const k = e.key.toLowerCase();
      if (k === "arrowright") {
        if (current < allQs.length - 1) goToQuestion(current + 1);
      } else if (k === "arrowleft") {
        if (current > 0) goToQuestion(current - 1);
      } else if (k === "f") {
        toggleFlag(curQ.id);
      } else if (k === "x" || k === "delete") {
        setAnswers((prev) => {
          if (prev[curQ.id] === undefined) return prev;
          const next = { ...prev };
          delete next[curQ.id];
          return next;
        });
      } else if (["1", "2", "3", "4"].includes(k)) {
        const optIdx = Number(k) - 1;
        if (curQ.options && optIdx < curQ.options.length) {
          setAnswers((prev) => ({ ...prev, [curQ.id]: optIdx }));
        }
      } else if (["a", "b", "c", "d"].includes(k)) {
        const optIdx = k.charCodeAt(0) - 97;
        if (curQ.options && optIdx < curQ.options.length) {
          setAnswers((prev) => ({ ...prev, [curQ.id]: optIdx }));
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [allQs, current, goToQuestion, showConfirm, showExitConfirm, lightbox, toggleFlag]);

  // Loading state
  if (loadingBank && allQs.length === 0) {
    return (
      <main style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, color: C.muted }}>
        <div style={{ width: 34, height: 34, border: "3px solid #262626", borderTopColor: C.lime, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <style>{"@keyframes spin { to { transform: rotate(360deg); } }"}</style>
        <span style={{ fontSize: 13.5 }}>Loading {paper.label}…</span>
      </main>
    );
  }

  // Empty guard
  if (allQs.length === 0) {
    return (
      <main style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 32, textAlign: "center" }}>
        <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>TS EAMCET Mock Test - {paper.label}</h1>
        <div style={{ width: 64, height: 64, borderRadius: 18, background: C.limeDim, border: `1px solid ${C.limeBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <FileText size={30} color={C.lime} />
        </div>
        <h2 style={{ margin: 0, color: C.text, fontSize: 22, fontWeight: 800 }}>Questions Coming Soon</h2>
        <p style={{ margin: 0, color: C.muted, fontSize: 14, maxWidth: 380, lineHeight: 1.6 }}>
          The question set for <strong style={{ color: C.text }}>{paper.label}</strong> hasn&apos;t been added yet.
        </p>
        <button type="button" onClick={onExit} style={{ marginTop: 6, padding: "11px 26px", background: C.lime, border: "none", borderRadius: 11, color: "#0b0b0b", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
          ← Back to Papers
        </button>
      </main>
    );
  }

  const q = allQs[current];
  const hrs = Math.floor(timeLeft / 3600);
  const mins = Math.floor((timeLeft % 3600) / 60);
  const secs = timeLeft % 60;
  const timerStr = hrs > 0
    ? `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
    : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const timerState = timeLeft < 300 ? "danger" : timeLeft < 900 ? "warn" : "normal";
  const timerColor = timerState === "danger" ? C.danger : timerState === "warn" ? C.warn : C.lime;

  const answeredCount = Object.keys(answers).length;
  const leftCount = allQs.length - answeredCount;
  const progressPct = Math.round((answeredCount / allQs.length) * 100);
  const curSubjectColor = SUBJECT_COLORS[q?.subject] || C.lime;

  const subjectSummaries = paper.subjects
    .map((subj) => {
      const items = allQs.map((item, idx) => ({ item, idx })).filter((x) => x.item.subject === subj);
      const done = items.filter((x) => answers[x.item.id] !== undefined).length;
      return { subj, total: items.length, done, firstIdx: items[0]?.idx ?? 0, firstLeftIdx: items.find((x) => answers[x.item.id] === undefined)?.idx ?? items[0]?.idx ?? 0 };
    })
    .filter((s) => s.total > 0);

  return (
    <main className="ex-shell">
      <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>TS EAMCET Live Mock Test - {paper.label}</h1>
      <style>{STYLES}</style>

      {/* Top Sticky Bar */}
      <header className="ex-header">
        <div className="ex-brand-row">
          <button
            type="button"
            className="ex-icon-btn"
            onClick={() => setShowExitConfirm(true)}
            aria-label="Exit exam"
            title="Exit exam"
          >
            <ArrowLeft size={15} />
            <span className="ex-hide-xs">Exit</span>
          </button>
          <div style={{ minWidth: 0 }}>
            <div className="ex-title-text" style={{ color: C.text, fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {paper.label}
            </div>
            <div className="ex-num" style={{ color: C.muted, fontSize: 11.5, marginTop: 1 }}>
              {answeredCount}/{allQs.length} answered · {progressPct}%
              {flagged.size > 0 && <span style={{ color: C.warn, marginLeft: 7 }}>• {flagged.size} flagged</span>}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <div className={`ex-timer ${timerState}`}>
            <Timer size={15} color={timerColor} />
            <span className="ex-num ex-timer-val" style={{ fontSize: 18, fontWeight: 800, color: timerColor, letterSpacing: "0.03em" }}>
              {timerStr}
            </span>
          </div>

          <button
            type="button"
            className="ex-icon-btn ex-mobile-palette-btn"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open question map"
          >
            <LayoutGrid size={15} color={C.lime} />
            <span className="ex-num">{answeredCount}/{allQs.length}</span>
          </button>

          <button type="button" className="ex-submit-btn" onClick={() => setShowConfirm(true)}>
            <span className="ex-hide-xs">Submit Paper</span>
            <span style={{ display: "inline" }} className="ex-show-xs">Submit</span>
          </button>
        </div>
      </header>
      <style>{`.ex-show-xs { display: none; } @media (max-width: 600px) { .ex-show-xs { display: inline !important; } }`}</style>

      {/* Progress Bar */}
      <div className="ex-progress-track">
        <div className="ex-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Subject Switcher Tabs */}
      <nav className="ex-subtabs" aria-label="Exam subjects">
        {subjectSummaries.map(({ subj, total, done, firstLeftIdx }) => {
          const isActive = q?.subject === subj;
          const color = SUBJECT_COLORS[subj] || C.lime;
          const pct = total ? Math.round((done / total) * 100) : 0;
          return (
            <button
              key={subj}
              type="button"
              className={`ex-subtab ${isActive ? "active" : ""}`}
              style={isActive ? { borderColor: `${color}66` } : undefined}
              onClick={() => goToQuestion(firstLeftIdx)}
            >
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
              <span>{subj}</span>
              <span className="ex-num" style={{ fontSize: 11, color: isActive ? color : C.faint }}>
                {done}/{total}
              </span>
              <span className="ex-subtab-bar">
                <i style={{ width: `${pct}%`, background: color }} />
              </span>
            </button>
          );
        })}
      </nav>

      {/* Main Content + Right Question Palette */}
      <div className="ex-body">
        <div className="ex-main" ref={mainScrollRef}>
          <div className="ex-q-container" key={q?.id || current}>
            {/* Question Card */}
            <section className="ex-q-card">
              <div className="ex-meta-row">
                <span className="ex-num" style={{ background: C.lime, color: "#0b0b0b", fontSize: 12, fontWeight: 800, padding: "4px 10px", borderRadius: 8 }}>
                  Q{current + 1} / {allQs.length}
                </span>
                <span style={{ background: `${curSubjectColor}18`, color: curSubjectColor, border: `1px solid ${curSubjectColor}40`, fontSize: 11.5, fontWeight: 700, padding: "4px 11px", borderRadius: 99 }}>
                  {q?.subject}
                </span>
                {q?.topic && (
                  <span style={{ background: "#202020", color: "#c4c4c4", border: `1px solid ${C.border}`, fontSize: 11, padding: "4px 10px", borderRadius: 99 }}>
                    {q.topic}
                  </span>
                )}
                {q?.difficulty && DIFF_COLORS[q.difficulty] && (
                  <span style={{ background: DIFF_COLORS[q.difficulty].bg, color: DIFF_COLORS[q.difficulty].color, border: `1px solid ${DIFF_COLORS[q.difficulty].border}`, fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 99 }}>
                    {q.difficulty}
                  </span>
                )}

                <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ display: "inline-flex", alignItems: "center", background: C.card, border: `1px solid ${C.border}`, borderRadius: 9, overflow: "hidden" }}>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                      disabled={fontSize <= 14}
                      aria-label="Decrease text size"
                      title="Smaller text"
                      style={{ background: "none", border: "none", color: fontSize <= 14 ? C.faint : C.muted, padding: "6px 8px", cursor: "pointer", display: "flex" }}
                    >
                      <Minus size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.min(22, s + 2))}
                      disabled={fontSize >= 22}
                      aria-label="Increase text size"
                      title="Larger text"
                      style={{ background: "none", border: "none", borderLeft: `1px solid ${C.border}`, color: fontSize >= 22 ? C.faint : C.muted, padding: "6px 8px", cursor: "pointer", display: "flex" }}
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFlag(q?.id)}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      background: flagged.has(q?.id) ? "rgba(251,191,36,0.14)" : C.card,
                      border: `1.5px solid ${flagged.has(q?.id) ? "rgba(251,191,36,0.5)" : C.border}`,
                      borderRadius: 9, color: flagged.has(q?.id) ? C.warn : C.muted,
                      fontSize: 12, fontWeight: 700, padding: "6px 11px", cursor: "pointer", fontFamily: "inherit",
                    }}
                  >
                    <Flag size={13} fill={flagged.has(q?.id) ? C.warn : "none"} />
                    <span className="ex-hide-xs">{flagged.has(q?.id) ? "Flagged" : "Flag"}</span>
                  </button>
                </div>
              </div>

              <div className="ex-q-text" style={{ fontSize }}>
                {q?.q?.trim() ? <MathText text={q.q} /> : (isSafeImageUrl(q?.image) ? <span style={{ color: C.muted, fontStyle: "italic" }}>Observe the figure below and choose the correct option.</span> : null)}
              </div>

              {isSafeImageUrl(q?.image) && (
                <div className="ex-q-diagram-wrap">
                  <button
                    type="button"
                    className="ex-q-diagram-btn"
                    onClick={() => setLightbox({ src: q.image, alt: `Question ${current + 1} · ${q?.subject || "Diagram"}` })}
                    title="Click to enlarge diagram"
                  >
                    <img src={q.image} alt={`Question ${current + 1} diagram`} />
                    <span className="ex-zoom-pill">
                      <ZoomIn size={12} /> Zoom
                    </span>
                  </button>
                </div>
              )}
            </section>

            {/* Options */}
            <div className="ex-opts">
              {(q?.options || []).map((opt, i) => {
                const selected = answers[q.id] === i;
                const optImg = isSafeImageUrl(q?.optionImages?.[i]) ? q.optionImages[i] : "";
                return (
                  <button
                    key={i}
                    type="button"
                    className={`ex-opt ${selected ? "selected" : ""}`}
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                    style={{ fontSize: Math.max(13.5, fontSize - 1.5), alignItems: optImg ? "flex-start" : "center" }}
                  >
                    <span className="ex-opt-key">{String.fromCharCode(65 + i)}</span>
                    <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", display: "grid", gap: optImg ? 8 : 0 }}>
                      {opt ? <MathText text={opt} /> : null}
                      {optImg && (
                        <span className="ex-opt-img-wrap" style={{ width: "fit-content" }}>
                          <img src={optImg} alt={`Option ${String.fromCharCode(65 + i)}`} />
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={`Zoom option ${String.fromCharCode(65 + i)} image`}
                            onClick={(e) => { e.stopPropagation(); setLightbox({ src: optImg, alt: `Q${current + 1} · Option ${String.fromCharCode(65 + i)}` }); }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.stopPropagation();
                                setLightbox({ src: optImg, alt: `Q${current + 1} · Option ${String.fromCharCode(65 + i)}` });
                              }
                            }}
                            className="ex-zoom-pill"
                            style={{ padding: "3px 6px", right: 5, bottom: 5 }}
                          >
                            <ZoomIn size={11} />
                          </span>
                        </span>
                      )}
                    </span>
                    {selected && <Check size={17} color={C.lime} style={{ flexShrink: 0, marginTop: optImg ? 4 : 0 }} />}
                  </button>
                );
              })}
            </div>

            {/* Desktop Action Bar */}
            <div className="ex-desktop-nav">
              <button
                type="button"
                className="ex-icon-btn"
                onClick={() => goToQuestion(current - 1)}
                disabled={current === 0}
                style={{ opacity: current === 0 ? 0.4 : 1, padding: "10px 18px" }}
              >
                <ArrowLeft size={15} /> Previous
              </button>

              {answers[q?.id] !== undefined && (
                <button
                  type="button"
                  onClick={() => setAnswers((prev) => { const n = { ...prev }; delete n[q.id]; return n; })}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "10px 15px", borderRadius: 10,
                    border: "1px solid rgba(248,113,113,0.35)", background: "rgba(248,113,113,0.08)",
                    color: C.danger, cursor: "pointer", fontFamily: "inherit", fontSize: 12.5, fontWeight: 700,
                  }}
                >
                  <X size={14} /> Clear Choice
                </button>
              )}

              <div style={{ flex: 1 }} />

              <button
                type="button"
                className="ex-icon-btn"
                onClick={() => goToQuestion(current + 1)}
                disabled={current === allQs.length - 1}
                style={{ opacity: current === allQs.length - 1 ? 0.4 : 1, padding: "10px 16px" }}
              >
                Skip <SkipForward size={14} />
              </button>

              {current === allQs.length - 1 ? (
                <button type="button" className="ex-submit-btn" style={{ padding: "11px 24px" }} onClick={() => setShowConfirm(true)}>
                  Finish &amp; Submit <ChevronRight size={16} />
                </button>
              ) : (
                <button type="button" className="ex-submit-btn" style={{ padding: "11px 24px" }} onClick={() => goToQuestion(current + 1)}>
                  Save &amp; Next <ArrowRight size={15} />
                </button>
              )}
            </div>

            <div className="ex-hide-xs" style={{ marginTop: 18, fontSize: 11, color: C.faint, display: "flex", gap: 14, flexWrap: "wrap" }}>
              <span>Shortcuts: <strong style={{ color: C.muted }}>1–4</strong> Select option</span>
              <span><strong style={{ color: C.muted }}>← / →</strong> Navigate</span>
              <span><strong style={{ color: C.muted }}>F</strong> Flag question</span>
              <span><strong style={{ color: C.muted }}>X</strong> Clear</span>
            </div>
          </div>
        </div>

        {/* Mobile Drawer Backdrop */}
        {paletteOpen && <div className="ex-drawer-backdrop" onClick={() => setPaletteOpen(false)} />}

        {/* Right Question Palette / Mobile Slide-over Drawer */}
        <aside className={`ex-side ${paletteOpen ? "open" : ""}`} aria-label="Question Palette">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 15px 10px", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: C.text, letterSpacing: "0.02em" }}>Question Map</span>
            <button
              type="button"
              className="ex-icon-btn ex-drawer-close"
              style={{ padding: "5px 8px" }}
              onClick={() => setPaletteOpen(false)}
              aria-label="Close palette"
            >
              <X size={15} />
            </button>
          </div>

          <div className="ex-side-scroll">
            <div className="ex-mini-stats">
              <div className="ex-mini-stat">
                <div className="ex-num" style={{ fontSize: 19, fontWeight: 800, color: C.lime }}>{answeredCount}</div>
                <div style={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>Done</div>
              </div>
              <div className="ex-mini-stat">
                <div className="ex-num" style={{ fontSize: 19, fontWeight: 800, color: C.text }}>{leftCount}</div>
                <div style={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>Left</div>
              </div>
              <div className="ex-mini-stat">
                <div className="ex-num" style={{ fontSize: 19, fontWeight: 800, color: C.warn }}>{flagged.size}</div>
                <div style={{ fontSize: 10, color: C.muted, fontWeight: 600 }}>Flagged</div>
              </div>
            </div>

            <div className="ex-filter-row">
              {[
                { id: "all", label: "All" },
                { id: "left", label: "Unanswered" },
                { id: "flagged", label: "Flagged" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`ex-filter-pill ${paletteFilter === f.id ? "active" : ""}`}
                  onClick={() => setPaletteFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {subjectSummaries.map(({ subj }) => {
              const subjColor = SUBJECT_COLORS[subj] || C.lime;
              const items = allQs
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) => item.subject === subj)
                .filter(({ item }) => {
                  if (paletteFilter === "left") return answers[item.id] === undefined;
                  if (paletteFilter === "flagged") return flagged.has(item.id);
                  return true;
                });
              if (items.length === 0) return null;
              return (
                <div key={subj} style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: subjColor, fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      <i style={{ width: 7, height: 7, borderRadius: "50%", background: subjColor, display: "inline-block" }} />
                      {subj}
                    </span>
                    <span className="ex-num" style={{ fontSize: 10.5, color: C.faint }}>{items.length}</span>
                  </div>
                  <div className="ex-pgrid">
                    {items.map(({ item, idx }) => {
                      const done = answers[item.id] !== undefined;
                      const isCur = idx === current;
                      const isFlag = flagged.has(item.id);
                      const isVisited = visited.has(idx);
                      let bg = C.card;
                      let border = C.border;
                      let color = C.muted;
                      if (isCur) { bg = C.lime; border = C.lime; color = "#0b0b0b"; }
                      else if (isFlag) { bg = "rgba(251,191,36,0.16)"; border = "rgba(251,191,36,0.55)"; color = C.warn; }
                      else if (done) { bg = "rgba(200,247,81,0.14)"; border = "rgba(200,247,81,0.4)"; color = C.lime; }
                      else if (isVisited) { bg = "#212121"; border = "#3a3a3a"; color = "#d4d4d4"; }
                      return (
                        <button
                          key={idx}
                          type="button"
                          className="ex-pbtn"
                          style={{ background: bg, borderColor: border, color }}
                          onClick={() => goToQuestion(idx)}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Compact Legend */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, padding: "12px", background: C.card, borderRadius: 11, border: `1px solid ${C.border}` }}>
              {[
                { bg: C.lime, label: "Current" },
                { bg: "rgba(200,247,81,0.22)", label: "Answered" },
                { bg: "rgba(251,191,36,0.24)", label: "Flagged" },
                { bg: "#262626", label: "Visited" },
              ].map(({ bg, label }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ width: 11, height: 11, borderRadius: 3, background: bg, border: `1px solid ${C.border}`, flexShrink: 0 }} />
                  <span style={{ color: C.muted, fontSize: 10.5 }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="ex-side-foot">
            <button type="button" className="ex-submit-btn" style={{ width: "100%", justifyContent: "center", padding: "11px" }} onClick={() => { setPaletteOpen(false); setShowConfirm(true); }}>
              <Zap size={14} fill="currentColor" /> Submit Paper
            </button>
          </div>
        </aside>
      </div>

      {/* Fixed Mobile Bottom Action Bar */}
      <nav className="ex-mobile-bar" aria-label="Question actions">
        <button
          type="button"
          className="ex-icon-btn"
          style={{ padding: "10px 12px", opacity: current === 0 ? 0.4 : 1 }}
          disabled={current === 0}
          onClick={() => goToQuestion(current - 1)}
          aria-label="Previous question"
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          className="ex-icon-btn"
          style={{ padding: "10px 12px", color: flagged.has(q?.id) ? C.warn : C.muted, borderColor: flagged.has(q?.id) ? "rgba(251,191,36,0.5)" : C.border }}
          onClick={() => toggleFlag(q?.id)}
          aria-label="Flag question"
        >
          <Flag size={15} fill={flagged.has(q?.id) ? C.warn : "none"} />
        </button>
        <button
          type="button"
          className="ex-icon-btn"
          style={{ padding: "10px 12px", opacity: answers[q?.id] !== undefined ? 1 : 0.35, color: answers[q?.id] !== undefined ? C.danger : C.muted }}
          disabled={answers[q?.id] === undefined}
          onClick={() => setAnswers((prev) => { const n = { ...prev }; delete n[q.id]; return n; })}
          aria-label="Clear answer"
        >
          <X size={16} />
        </button>
        {current === allQs.length - 1 ? (
          <button type="button" className="ex-submit-btn" style={{ width: "100%", justifyContent: "center", padding: "11px" }} onClick={() => setShowConfirm(true)}>
            Submit Paper <Zap size={14} fill="currentColor" />
          </button>
        ) : (
          <button type="button" className="ex-submit-btn" style={{ width: "100%", justifyContent: "center", padding: "11px" }} onClick={() => goToQuestion(current + 1)}>
            Next <ArrowRight size={15} />
          </button>
        )}
      </nav>

      {/* Submit Confirm Modal */}
      {showConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.78)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, padding: 16 }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 22, padding: "28px 24px", width: 430, maxWidth: "100%", textAlign: "center", boxShadow: "0 40px 80px rgba(0,0,0,0.65)" }}>
            <div style={{ width: 52, height: 52, borderRadius: 15, background: C.limeDim, border: `1px solid ${C.limeBorder}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <Zap size={24} color={C.lime} />
            </div>
            <h3 style={{ color: C.text, margin: "0 0 6px", fontSize: 21, fontWeight: 800 }}>Submit Paper?</h3>
            <p className="ex-num" style={{ color: C.muted, fontSize: 13.5, margin: "0 0 18px", lineHeight: 1.55 }}>
              Answered <strong style={{ color: C.lime }}>{answeredCount}</strong> of <strong style={{ color: C.text }}>{allQs.length}</strong> questions
              {leftCount > 0 ? <> · <strong style={{ color: C.danger }}>{leftCount}</strong> unattempted</> : null}
              {flagged.size > 0 ? <> · <strong style={{ color: C.warn }}>{flagged.size}</strong> flagged</> : null}
            </p>

            <div style={{ display: "grid", gap: 7, marginBottom: 20, textAlign: "left" }}>
              {subjectSummaries.map(({ subj, done, total }) => (
                <div key={subj} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#121212", border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 12px" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: SUBJECT_COLORS[subj] || C.text }}>{subj}</span>
                  <span className="ex-num" style={{ fontSize: 13, fontWeight: 800, color: C.text }}>
                    {done} <span style={{ color: C.faint }}>/ {total}</span>
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="ex-icon-btn" style={{ flex: 1, justifyContent: "center", padding: "12px" }} onClick={() => setShowConfirm(false)}>
                Keep Going
              </button>
              <button type="button" className="ex-submit-btn" style={{ flex: 1, justifyContent: "center", padding: "12px" }} onClick={handleSubmit}>
                Submit Now →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirm Modal */}
      {showExitConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.78)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, padding: 16 }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 22, padding: "28px 24px", width: 390, maxWidth: "100%", textAlign: "center", boxShadow: "0 40px 80px rgba(0,0,0,0.65)" }}>
            <div style={{ width: 50, height: 50, borderRadius: 14, background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.35)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
              <AlertTriangle size={22} color={C.danger} />
            </div>
            <h3 style={{ color: C.text, margin: "0 0 6px", fontSize: 19, fontWeight: 800 }}>Leave this mock test?</h3>
            <p style={{ color: C.muted, fontSize: 13, margin: "0 0 20px", lineHeight: 1.55 }}>
              Your <strong className="ex-num" style={{ color: C.text }}>{answeredCount}</strong> selected answers won&apos;t be saved if you exit now.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="ex-submit-btn" style={{ flex: 1, justifyContent: "center", padding: "11px" }} onClick={() => setShowExitConfirm(false)}>
                Resume Exam
              </button>
              <button
                type="button"
                onClick={() => { clearInterval(timerRef.current); onExit(); }}
                style={{
                  flex: 1, padding: "11px", borderRadius: 10, border: "1px solid rgba(248,113,113,0.38)",
                  background: "rgba(248,113,113,0.1)", color: C.danger, fontFamily: "inherit",
                  fontSize: 13, fontWeight: 800, cursor: "pointer",
                }}
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </main>
  );
}
