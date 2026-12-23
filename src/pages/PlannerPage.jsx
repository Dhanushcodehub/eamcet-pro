import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import {
  CheckSquare, Plus, Play, Pause, RotateCcw, SkipForward, Volume2, VolumeX,
  List, Columns3, Search, Trash2, ChevronDown, ChevronRight, Sparkles,
  Flame, Clock, Check, X, Atom, FlaskConical, Compass,
  FileText, Layers, GripVertical, StickyNote, Bell, ChevronLeft, SlidersHorizontal,
  ArrowUp, ArrowDown, Cloud, CloudOff, Loader2
} from "lucide-react";
import { db } from "../lib/firebase.js";
import { getTodayStr } from "../lib/utils.js";
import { MascotSticker } from "../components/MascotSticker.jsx";

const C = {
  bg: "#0f0f0f",
  card: "#171717",
  cardSoft: "#121212",
  border: "#262626",
  lime: "#c8f751",
  sky: "#7dd3fc",
  violet: "#d8b4fe",
  text: "#f4f4f4",
  muted: "#919191",
  faint: "#5f5f5f",
  danger: "#f87171",
};

const SUBJECTS = [
  { id: "Physics",     color: "#c8f751", bg: "rgba(200,247,81,0.12)",  icon: <Atom size={11} /> },
  { id: "Chemistry",   color: "#7dd3fc", bg: "rgba(125,211,252,0.12)", icon: <FlaskConical size={11} /> },
  { id: "Mathematics", color: "#fbbf77", bg: "rgba(251,191,119,0.12)", icon: <Compass size={11} /> },
  { id: "Mock Test",   color: "#d8b4fe", bg: "rgba(216,180,254,0.12)", icon: <FileText size={11} /> },
  { id: "Revision",    color: "#4ade80", bg: "rgba(74,222,128,0.12)",  icon: <Layers size={11} /> },
];

const PRIORITIES = [
  { id: "High",   color: "#f87171", bg: "rgba(248,113,113,0.14)" },
  { id: "Medium", color: "#fbbf77", bg: "rgba(251,191,119,0.14)" },
  { id: "Low",    color: "#919191", bg: "rgba(145,145,145,0.14)" },
];

const STATUSES = [
  { id: "todo",       label: "To Do",       color: "#919191", dot: "#737373" },
  { id: "inprogress", label: "In Progress", color: "#7dd3fc", dot: "#7dd3fc" },
  { id: "done",       label: "Done",        color: "#c8f751", dot: "#c8f751" },
];

const POMO_MODES = {
  focus: {
    label: "Focus",
    activeHint: "Stay locked in",
    idleHint: "Ready to focus",
    presets: [15, 25, 45, 50],
    color: "#c8f751",
    waveBack: "#93c529",
    waveFront: "#c8f751",
    inkOnWave: "#0b0b0b",
    glow: "rgba(200,247,81,0.16)",
  },
  short: {
    label: "Short Break",
    activeHint: "Relax & breathe",
    idleHint: "Take a quick breather",
    presets: [5, 10],
    color: "#7dd3fc",
    waveBack: "#2c9cd6",
    waveFront: "#7dd3fc",
    inkOnWave: "#071722",
    glow: "rgba(125,211,252,0.16)",
  },
  long: {
    label: "Long Break",
    activeHint: "Step back & recharge",
    idleHint: "Deep recharge break",
    presets: [15, 20, 30],
    color: "#d8b4fe",
    waveBack: "#9c6fe8",
    waveFront: "#d8b4fe",
    inkOnWave: "#150a24",
    glow: "rgba(216,180,254,0.16)",
  },
};

const SOUND_OPTIONS = [
  { id: "chime", label: "Soft Chime" },
  { id: "bell",  label: "Studio Bell" },
  { id: "pulse", label: "Digital Pulse" },
  { id: "mute",  label: "Muted" },
];

function playSound(soundId) {
  if (soundId === "mute") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const t0 = ctx.currentTime;
    if (soundId === "bell") {
      [880, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t0 + i * 0.04);
        gain.gain.setValueAtTime(0.001, t0 + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.16, t0 + i * 0.04 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.04 + 0.9);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t0 + i * 0.04); osc.stop(t0 + i * 0.04 + 0.95);
      });
    } else if (soundId === "pulse") {
      [0, 0.22, 0.44].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, t0 + delay);
        gain.gain.setValueAtTime(0.001, t0 + delay);
        gain.gain.exponentialRampToValueAtTime(0.15, t0 + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.16);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t0 + delay); osc.stop(t0 + delay + 0.18);
      });
    } else {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t0 + i * 0.1);
        gain.gain.setValueAtTime(0.001, t0 + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.1 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.1 + 0.55);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t0 + i * 0.1); osc.stop(t0 + i * 0.1 + 0.6);
      });
    }
  } catch (_) {}
}

function getSubjectMeta(id) {
  return SUBJECTS.find((s) => s.id === id) || SUBJECTS[0];
}
function getPriorityMeta(id) {
  return PRIORITIES.find((p) => p.id === id) || PRIORITIES[1];
}

// ── Modern Tactile Checkbox (replaces harsh flat squares for BOTH tasks & subtasks) ──
function PrettyCheckbox({ checked = false, status = null, size = "md", onClick, ariaLabel }) {
  const isSm = size === "sm";
  const isInProgress = !checked && status === "inprogress";
  const dim = isSm ? 18 : 22;

  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      aria-label={ariaLabel}
      aria-checked={checked}
      role="checkbox"
      className={`pl-cb ${checked ? "is-checked" : ""} ${isInProgress ? "is-progress" : ""} ${isSm ? "is-sm" : ""}`}
      style={{ width: dim, height: dim }}
    >
      {checked ? (
        <svg viewBox="0 0 16 16" className="pl-cb-svg" fill="none" aria-hidden="true">
          <path
            d="M3.4 8.3L6.6 11.4L12.6 4.8"
            stroke="#0b0b0b"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : isInProgress ? (
        <span className="pl-cb-dot" />
      ) : (
        <svg viewBox="0 0 16 16" className="pl-cb-ghost" fill="none" aria-hidden="true">
          <path
            d="M3.8 8.3L6.7 11.1L12.2 5.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}

// ── Liquid-Wave Progress Circle with dual-layer high-contrast clipped digits ──
function WaveTimerOrb({ progress, timeText, hintText, modeMeta, running, size = 232 }) {
  const pct = Math.max(0, Math.min(1, progress));
  const waveY = 220 - pct * 226;

  const wavePathBack = "M0,14 C55,2 110,26 165,14 C220,2 275,26 330,14 C385,2 440,26 440,14 L440,280 L0,280 Z";
  const wavePathFront = "M0,12 C55,24 110,0 165,12 C220,24 275,0 330,12 C385,24 440,0 440,12 L440,280 L0,280 Z";

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        position: "relative",
        background: "#111111",
        border: `2px solid ${running ? modeMeta.color : "#2c2c2c"}`,
        boxShadow: running
          ? `0 0 0 8px ${modeMeta.glow}, 0 18px 46px rgba(0,0,0,0.55)`
          : "0 16px 40px rgba(0,0,0,0.45)",
        overflow: "hidden",
        transition: "border-color 0.3s ease, box-shadow 0.3s ease",
        flexShrink: 0,
      }}
    >
      <svg viewBox="0 0 220 220" width="100%" height="100%" style={{ display: "block" }}>
        <defs>
          <clipPath id="pl-orb-clip">
            <circle cx="110" cy="110" r="108" />
          </clipPath>
          <clipPath id="pl-wave-text-clip">
            <g style={{ transform: `translateY(${waveY - 12}px)`, transition: "transform 0.45s ease-out" }}>
              <path d={wavePathFront} className={running ? "pl-wave-front" : "pl-wave-front-idle"} />
            </g>
          </clipPath>
        </defs>

        <text
          x="110" y="108" textAnchor="middle" dominantBaseline="central" fill="#f5f5f5"
          style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontSize: 48, fontWeight: 700, letterSpacing: "0.02em", fontVariantNumeric: "tabular-nums" }}
        >
          {timeText}
        </text>
        <text
          x="110" y="144" textAnchor="middle" dominantBaseline="central" fill={modeMeta.color}
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 10.5, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase" }}
        >
          {hintText}
        </text>

        <g clipPath="url(#pl-orb-clip)">
          <g style={{ transform: `translateY(${waveY - 14}px)`, transition: "transform 0.45s ease-out" }}>
            <path d={wavePathBack} fill={modeMeta.waveBack} opacity="0.58" className={running ? "pl-wave-back" : "pl-wave-back-idle"} />
          </g>
          <g style={{ transform: `translateY(${waveY - 12}px)`, transition: "transform 0.45s ease-out" }}>
            <path d={wavePathFront} fill={modeMeta.waveFront} opacity="0.92" className={running ? "pl-wave-front" : "pl-wave-front-idle"} />
          </g>
          <g clipPath="url(#pl-wave-text-clip)">
            <text
              x="110" y="108" textAnchor="middle" dominantBaseline="central" fill={modeMeta.inkOnWave}
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontSize: 48, fontWeight: 700, letterSpacing: "0.02em", fontVariantNumeric: "tabular-nums" }}
            >
              {timeText}
            </text>
            <text
              x="110" y="144" textAnchor="middle" dominantBaseline="central" fill={modeMeta.inkOnWave} opacity="0.82"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 10.5, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase" }}
            >
              {hintText}
            </text>
          </g>
        </g>

        <path d="M 48 64 A 78 78 0 0 1 118 32" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>

      <div
        style={{
          position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)",
          background: "rgba(11,11,11,0.6)", backdropFilter: "blur(6px)",
          border: "1px solid rgba(255,255,255,0.08)", borderRadius: 99, padding: "2px 9px",
          fontSize: 10.5, fontWeight: 700, color: pct > 0.85 ? "#fff" : modeMeta.color,
          fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", pointerEvents: "none",
        }}
      >
        {Math.round(pct * 100)}%
      </div>
    </div>
  );
}

export default function PlannerPage({ user }) {
  const isSignedIn = Boolean(user?.uid);
  const storageKey = `eamcet_planner_v2_${user?.uid || "guest"}`;
  const timerStateKey = `eamcet_pomo_live_v2_${user?.uid || "guest"}`;
  const todayStr = getTodayStr();

  // Start EMPTY — zero static pre-given demo tasks! Real data loads from Firestore (or user's own local store for guests).
  const [tasks, setTasks] = useState([]);
  const [pomoStats, setPomoStats] = useState({ date: todayStr, sessionsToday: 0, focusMinutesToday: 0, dailyGoal: 6 });
  const [workspaceTitle, setWorkspaceTitle] = useState("EAMCET Study Hub");
  const [dbLoading, setDbLoading] = useState(isSignedIn);
  const [syncStatus, setSyncStatus] = useState(isSignedIn ? "syncing" : "local"); // syncing | synced | local | error

  const [soundId, setSoundId] = useState(() => {
    try { return localStorage.getItem("eamcet_pomo_sound") || "chime"; } catch (_) { return "chime"; }
  });

  // UI state
  const [view, setView] = useState("list");
  const [mobileTab, setMobileTab] = useState("tasks");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState({});
  const [showComposerProps, setShowComposerProps] = useState(false);
  const [toast, setToast] = useState(null);

  // Drag & drop
  const [dragTaskId, setDragTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [dragOverTaskId, setDragOverTaskId] = useState(null);

  // Quick-add composer
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState("Physics");
  const [newPriority, setNewPriority] = useState("Medium");
  const [newDue, setNewDue] = useState("Today");
  const [newEstPomos, setNewEstPomos] = useState(2);

  // Real-time Pomodoro state (wall-clock anchored)
  const [pomoMode, setPomoMode] = useState("focus");
  const [customMins, setCustomMins] = useState({ focus: 25, short: 5, long: 15 });
  const [running, setRunning] = useState(false);
  const [endAtMs, setEndAtMs] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [activeTaskId, setActiveTaskId] = useState(null);

  const carouselRef = useRef(null);
  const cardRefs = useRef({});
  const syncTimerRef = useRef(null);
  const completedRef = useRef(false);
  const remoteApplyingRef = useRef(false);
  const hydratedRef = useRef(false);

  const showToast = useCallback((msg) => setToast(msg), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Hydrate initial data (Firestore first when signed in, never static demo data!) ──
  useEffect(() => {
    hydratedRef.current = false;

    if (isSignedIn && window._firebaseDb) {
      setDbLoading(true);
      setSyncStatus("syncing");
      const ref = doc(window._firebaseDb, "users", user.uid);
      const unsub = onSnapshot(
        ref,
        (snap) => {
          remoteApplyingRef.current = true;
          if (snap.exists()) {
            const profile = snap.data();
            const dbTasks = Array.isArray(profile.plannerTasks) ? profile.plannerTasks : [];
            setTasks(dbTasks);
            setActiveTaskId((prev) => prev || dbTasks.find((t) => t.status !== "done")?.id || null);
            if (profile.pomoStats?.date === todayStr) {
              setPomoStats(profile.pomoStats);
            } else {
              setPomoStats({ date: todayStr, sessionsToday: 0, focusMinutesToday: 0, dailyGoal: profile.pomoStats?.dailyGoal || 6 });
            }
            if (profile.workspaceTitle) setWorkspaceTitle(profile.workspaceTitle);
          } else {
            setTasks([]);
          }
          hydratedRef.current = true;
          setDbLoading(false);
          setSyncStatus("synced");
          setTimeout(() => { remoteApplyingRef.current = false; }, 120);
        },
        (err) => {
          console.warn("[Planner] Firestore listener error:", err?.message || err);
          setDbLoading(false);
          setSyncStatus("error");
          hydratedRef.current = true;
        }
      );
      return () => unsub();
    }

    // Guest / unauthenticated: load ONLY user's own saved localStorage (empty if never used)
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const localTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
        setTasks(localTasks);
        setActiveTaskId(localTasks.find((t) => t.status !== "done")?.id || null);
        if (parsed.pomoStats?.date === todayStr) setPomoStats(parsed.pomoStats);
        if (parsed.workspaceTitle) setWorkspaceTitle(parsed.workspaceTitle);
      } else {
        setTasks([]);
        setActiveTaskId(null);
      }
    } catch (_) {
      setTasks([]);
    }
    hydratedRef.current = true;
    setDbLoading(false);
    setSyncStatus("local");
    return undefined;
  }, [isSignedIn, user?.uid, storageKey, todayStr]);

  // Cross-tab real-time sync for guests
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === storageKey && e.newValue && !isSignedIn) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
          if (parsed.pomoStats?.date === todayStr) setPomoStats(parsed.pomoStats);
          if (parsed.workspaceTitle) setWorkspaceTitle(parsed.workspaceTitle);
        } catch (_) {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [storageKey, todayStr, isSignedIn]);

  // Restore running Pomodoro state across reloads
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(timerStateKey) || "null");
      if (saved && POMO_MODES[saved.pomoMode]) {
        setPomoMode(saved.pomoMode);
        if (saved.customMins) setCustomMins(saved.customMins);
        if (saved.activeTaskId) setActiveTaskId(saved.activeTaskId);
        if (saved.running && saved.endAtMs > Date.now()) {
          setEndAtMs(saved.endAtMs);
          setSecondsLeft(Math.max(0, Math.ceil((saved.endAtMs - Date.now()) / 1000)));
          setRunning(true);
        } else if (typeof saved.secondsLeft === "number") {
          setSecondsLeft(saved.secondsLeft);
        }
      }
    } catch (_) {}
  }, [timerStateKey]);

  // Persist live timer state
  useEffect(() => {
    try {
      localStorage.setItem(
        timerStateKey,
        JSON.stringify({ pomoMode, customMins, running, endAtMs, secondsLeft, activeTaskId })
      );
    } catch (_) {}
  }, [timerStateKey, pomoMode, customMins, running, endAtMs, secondsLeft, activeTaskId]);

  useEffect(() => {
    try { localStorage.setItem("eamcet_pomo_sound", soundId); } catch (_) {}
  }, [soundId]);

  // Save updates to Firestore (when signed in) and localStorage (always as cache) — guarded by hydratedRef!
  useEffect(() => {
    if (!hydratedRef.current || remoteApplyingRef.current) return undefined;

    const payload = { tasks, pomoStats, workspaceTitle };
    try { localStorage.setItem(storageKey, JSON.stringify(payload)); } catch (_) {}

    if (isSignedIn) {
      setSyncStatus("syncing");
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        db.update(`users/${user.uid}`, {
          plannerTasks: tasks,
          pomoStats,
          workspaceTitle,
        })
          .then(() => setSyncStatus("synced"))
          .catch(() => setSyncStatus("error"));
      }, 450);
    }
    return () => { if (syncTimerRef.current) clearTimeout(syncTimerRef.current); };
  }, [tasks, pomoStats, workspaceTitle, storageKey, isSignedIn, user?.uid]);

  // Smoothly scroll selected carousel card into view
  useEffect(() => {
    if (!activeTaskId) return;
    const el = cardRefs.current[activeTaskId];
    if (el?.scrollIntoView) {
      el.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }
  }, [activeTaskId]);

  // Pomodoro completion handler
  const completeSession = useCallback(() => {
    setRunning(false);
    setEndAtMs(null);
    playSound(soundId);

    if (pomoMode === "focus") {
      const earnedMins = customMins.focus;
      setPomoStats((s) => ({
        ...s,
        date: todayStr,
        sessionsToday: (s.date === todayStr ? s.sessionsToday : 0) + 1,
        focusMinutesToday: (s.date === todayStr ? s.focusMinutesToday : 0) + earnedMins,
      }));
      if (activeTaskId) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === activeTaskId
              ? { ...t, donePomos: (t.donePomos || 0) + 1, status: t.status === "todo" ? "inprogress" : t.status }
              : t
          )
        );
      }
      showToast(`Focus complete! +${earnedMins}m logged.`);
      setPomoMode("short");
      setSecondsLeft(customMins.short * 60);
    } else {
      showToast("Break finished! Ready for focus.");
      setPomoMode("focus");
      setSecondsLeft(customMins.focus * 60);
    }
  }, [soundId, pomoMode, customMins, todayStr, activeTaskId, showToast]);

  // High-precision wall-clock tick
  useEffect(() => {
    if (!running || !endAtMs) return undefined;
    completedRef.current = false;
    const tick = () => {
      const remaining = Math.max(0, (endAtMs - Date.now()) / 1000);
      setSecondsLeft(Math.ceil(remaining));
      if (remaining <= 0 && !completedRef.current) {
        completedRef.current = true;
        completeSession();
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [running, endAtMs, completeSession]);

  // Live browser tab countdown
  useEffect(() => {
    if (!running) return undefined;
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
    const ss = String(secondsLeft % 60).padStart(2, "0");
    const orig = document.title;
    document.title = `${mm}:${ss} · ${POMO_MODES[pomoMode].label} — EAMCET Pro`;
    return () => { document.title = orig; };
  }, [running, secondsLeft, pomoMode]);

  const toggleRun = () => {
    if (running) {
      const rem = endAtMs ? Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000)) : secondsLeft;
      setSecondsLeft(rem);
      setRunning(false);
      setEndAtMs(null);
    } else {
      const base = secondsLeft > 0 ? secondsLeft : customMins[pomoMode] * 60;
      setSecondsLeft(base);
      setEndAtMs(Date.now() + base * 1000);
      setRunning(true);
    }
  };

  const switchMode = (mode, minsOverride = null) => {
    setRunning(false);
    setEndAtMs(null);
    setPomoMode(mode);
    const nextMins = minsOverride ?? customMins[mode];
    if (minsOverride !== null) {
      setCustomMins((prev) => ({ ...prev, [mode]: minsOverride }));
    }
    setSecondsLeft(nextMins * 60);
  };

  // ── Task CRUD ──────────────────────────────────────────────────────────────
  const addTask = (e) => {
    e?.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const item = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      subject: newSubject,
      priority: newPriority,
      status: "todo",
      due: newDue,
      estPomos: newEstPomos,
      donePomos: 0,
      notes: "",
      subtasks: [],
      createdAt: Date.now(),
    };
    setTasks((prev) => [item, ...prev]);
    setActiveTaskId(item.id);
    setNewTitle("");
    if (statusFilter === "done") setStatusFilter("All");
    if (subjectFilter !== "All" && subjectFilter !== newSubject) setSubjectFilter("All");
    showToast("Task saved");
  };

  const updateTask = (id, patch) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (expandedId === id) setExpandedId(null);
    if (activeTaskId === id) setActiveTaskId(null);
    showToast("Task deleted");
  };

  const toggleDone = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === "done" ? "todo" : "done" } : t))
    );
  };

  const moveTask = (id, dir) => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const reorderDrop = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    setTasks((prev) => {
      const fromIdx = prev.findIndex((t) => t.id === fromId);
      const toIdx = prev.findIndex((t) => t.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const addSubtask = (taskId) => {
    const txt = (subtaskDrafts[taskId] || "").trim();
    if (!txt) return;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: [...(t.subtasks || []), { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: txt, done: false }] }
          : t
      )
    );
    setSubtaskDrafts((prev) => ({ ...prev, [taskId]: "" }));
  };

  const toggleSubtask = (taskId, subId) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: (t.subtasks || []).map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) }
          : t
      )
    );
  };

  const deleteSubtask = (taskId, subId) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subId) } : t
      )
    );
  };

  const addTemplateTask = () => {
    const templates = [
      { title: "Full 160Q Mock Test + Error Log", subject: "Mock Test", priority: "High", due: "Today", estPomos: 3 },
      { title: "Electrostatics & Gauss Law Numericals", subject: "Physics", priority: "High", due: "Today", estPomos: 2 },
      { title: "Chemical Equilibrium & pH Drill", subject: "Chemistry", priority: "Medium", due: "Tomorrow", estPomos: 1 },
      { title: "Conic Sections Tangent Formula Sheet", subject: "Mathematics", priority: "Medium", due: "This Week", estPomos: 2 },
    ];
    const pick = templates[Math.floor(Math.random() * templates.length)];
    const item = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...pick,
      status: "todo",
      donePomos: 0,
      notes: "",
      subtasks: [
        { id: `s-${Date.now()}-1`, text: "Review key formulas (15 mins)", done: false },
        { id: `s-${Date.now()}-2`, text: "Solve timed practice set", done: false },
      ],
      createdAt: Date.now(),
    };
    setTasks((prev) => [item, ...prev]);
    setStatusFilter("All");
    setSubjectFilter("All");
    setActiveTaskId(item.id);
    setExpandedId(item.id);
    showToast("Template added");
  };

  const clearFilters = () => {
    setSearch("");
    setSubjectFilter("All");
    setStatusFilter("All");
  };

  const visibleForList = useMemo(() => {
    return tasks.filter((t) => {
      if (subjectFilter !== "All" && t.subject !== subjectFilter) return false;
      if (statusFilter !== "All" && t.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !(t.notes || "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, subjectFilter, statusFilter, search]);

  const visibleForBoard = useMemo(() => {
    return tasks.filter((t) => {
      if (subjectFilter !== "All" && t.subject !== subjectFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !(t.notes || "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, subjectFilter, search]);

  const hasActiveFilter = search.trim() !== "" || subjectFilter !== "All" || (view === "list" && statusFilter !== "All");
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const activeTask = tasks.find((t) => t.id === activeTaskId) || null;
  const modeMeta = POMO_MODES[pomoMode];
  const totalModeSeconds = customMins[pomoMode] * 60;
  const progressRatio = totalModeSeconds > 0 ? Math.max(0, Math.min(1, (totalModeSeconds - secondsLeft) / totalModeSeconds)) : 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <main style={{ color: C.text, fontFamily: "'Plus Jakarta Sans', sans-serif", maxWidth: 1280, margin: "0 auto", paddingBottom: 40 }}>
      <style>{`
        @keyframes plWaveDrift {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-220px); }
        }
        @keyframes plPop {
          0%   { transform: scale(0.75); }
          60%  { transform: scale(1.12); }
          100% { transform: scale(1); }
        }
        .pl-wave-front { animation: plWaveDrift 3.6s linear infinite; }
        .pl-wave-back  { animation: plWaveDrift 5.4s linear infinite reverse; }
        .pl-wave-front-idle { animation: plWaveDrift 8s linear infinite; }
        .pl-wave-back-idle  { animation: plWaveDrift 12s linear infinite reverse; }

        /* ── Upgraded Tactile Checkbox ── */
        .pl-cb {
          padding: 0; border-radius: 50%; flex-shrink: 0; cursor: pointer;
          border: 1.75px solid #4d4d4d; background: rgba(255,255,255,0.03);
          display: inline-flex; align-items: center; justify-content: center;
          transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.2s ease, transform 0.15s ease;
          color: transparent;
        }
        .pl-cb.is-sm { border-radius: 6px; border-width: 1.5px; }
        .pl-cb:hover { border-color: ${C.lime}; background: rgba(200,247,81,0.08); color: rgba(200,247,81,0.7); }
        .pl-cb:active { transform: scale(0.9); }
        .pl-cb.is-progress {
          border-color: ${C.sky}; background: rgba(125,211,252,0.12);
          box-shadow: 0 0 0 3px rgba(125,211,252,0.14);
        }
        .pl-cb-dot { width: 7px; height: 7px; border-radius: 50%; background: ${C.sky}; }
        .pl-cb.is-checked {
          border-color: transparent;
          background: linear-gradient(135deg, #dbff75 0%, #a6dc2e 100%);
          box-shadow: 0 0 0 3px rgba(200,247,81,0.14), 0 4px 12px rgba(200,247,81,0.28);
          animation: plPop 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .pl-cb-svg { width: 64%; height: 64%; display: block; }
        .pl-cb-ghost { width: 60%; height: 60%; display: block; transition: color 0.18s; }

        .pl-shell { display: grid; grid-template-columns: minmax(320px, 1.05fr) minmax(340px, 1.15fr); gap: 18px; align-items: start; }
        .pl-panel { background: ${C.card}; border: 1px solid ${C.border}; border-radius: 24px; padding: 22px; min-width: 0; }
        .pl-mobile-tabs { display: none; }

        .pl-title-edit {
          background: transparent; border: none; outline: none; color: ${C.text};
          font-family: 'Plus Jakarta Sans', sans-serif; font-size: 22px; font-weight: 800;
          letter-spacing: -0.6px; width: 100%; padding: 2px 4px; border-radius: 8px;
        }
        .pl-title-edit:focus { background: #1c1c1c; }

        .pl-view-toggle { display: inline-flex; background: ${C.cardSoft}; border: 1px solid ${C.border}; border-radius: 10px; padding: 3px; }
        .pl-view-btn {
          border: none; background: transparent; color: ${C.muted}; font-family: inherit;
          font-size: 12px; font-weight: 700; padding: 6px 11px; border-radius: 8px;
          cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: all 0.16s;
        }
        .pl-view-btn.active { background: ${C.lime}; color: #0b0b0b; }

        .pl-input {
          background: #101010; border: 1px solid ${C.border}; border-radius: 11px;
          color: ${C.text}; font-family: inherit; font-size: 13.5px; padding: 10px 13px; outline: none;
          transition: border-color 0.16s;
        }
        .pl-input:focus { border-color: ${C.lime}; }
        .pl-select {
          background: #131313; border: 1px solid ${C.border}; border-radius: 9px;
          color: ${C.text}; font-family: inherit; font-size: 11.5px; font-weight: 600;
          padding: 6px 10px; outline: none; cursor: pointer;
        }
        .pl-select:focus { border-color: ${C.lime}; }

        .pl-task-item {
          background: ${C.cardSoft}; border: 1px solid #222;
          border-radius: 15px; transition: border-color 0.18s ease, background 0.18s ease;
          overflow: hidden;
        }
        .pl-task-item:hover { background: #181818; border-color: #303030; }
        .pl-task-item.active {
          background: #191c12; border-color: rgba(200,247,81,0.45);
          box-shadow: 0 8px 24px rgba(0,0,0,0.3);
        }
        .pl-task-item.drag-over { border-top: 2px solid ${C.lime}; }

        /* Inline visible sub-checklist under task row */
        .pl-sublist-preview {
          padding: 2px 14px 12px 43px;
          display: flex; flex-direction: column; gap: 7px;
          border-top: 1px solid rgba(255,255,255,0.04);
          padding-top: 9px;
        }
        .pl-subrow {
          display: flex; align-items: center; gap: 9px;
        }

        .pl-board-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .pl-board-col {
          background: #121212; border: 1px solid ${C.border}; border-radius: 16px;
          padding: 11px; min-height: 240px; transition: border-color 0.16s, background 0.16s;
        }
        .pl-board-col.drag-over { border-color: ${C.lime}; background: rgba(200,247,81,0.04); }

        .pl-studio-top { display: flex; align-items: center; justify-content: center; gap: 28px; flex-wrap: wrap; padding: 14px 4px 18px; }
        .pl-studio-side { flex: 1 1 190px; min-width: 180px; display: flex; flex-direction: column; gap: 16px; }

        .pl-carousel-wrap { position: relative; display: flex; align-items: center; gap: 6px; margin-top: 14px; }
        .pl-carousel {
          display: flex; gap: 10px; overflow-x: auto; scroll-behavior: smooth;
          scrollbar-width: none; padding: 4px 2px 6px; flex: 1; scroll-snap-type: x proximity;
        }
        .pl-carousel::-webkit-scrollbar { display: none; }
        .pl-mini-card {
          min-width: 138px; max-width: 158px; flex-shrink: 0; border-radius: 16px; padding: 14px;
          background: #121212; border: 1px solid ${C.border}; text-align: left; cursor: pointer;
          font-family: inherit; display: flex; flex-direction: column; justify-content: space-between;
          gap: 14px; transition: border-color 0.18s ease, background 0.18s ease;
          scroll-snap-align: start;
        }
        .pl-mini-card:hover { border-color: #3d3d3d; }
        .pl-mini-card.active {
          background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b;
          box-shadow: 0 8px 20px rgba(200,247,81,0.18);
        }

        .pl-pill-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          border: none; border-radius: 99px; font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif;
          font-size: 14px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
          padding: 13px 28px; cursor: pointer; transition: transform 0.15s, opacity 0.15s;
        }
        .pl-pill-btn:active { transform: scale(0.97); }

        .pl-filter-pill {
          padding: 5px 11px; border-radius: 99px; border: 1px solid ${C.border};
          background: #121212; color: ${C.muted}; font-size: 11px; font-weight: 600;
          cursor: pointer; font-family: inherit; white-space: nowrap; transition: all 0.15s;
        }
        .pl-filter-pill.active { background: rgba(200,247,81,0.14); border-color: rgba(200,247,81,0.45); color: ${C.lime}; font-weight: 700; }

        .pl-toast {
          position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 500;
          background: #1d1d1d; color: #f4f4f4; border: 1px solid rgba(200,247,81,0.4);
          border-radius: 99px; padding: 10px 18px; font-size: 12.5px; font-weight: 700;
          box-shadow: 0 12px 32px rgba(0,0,0,0.55); display: flex; align-items: center; gap: 8px;
        }

        @media (max-width: 980px) {
          .pl-shell { grid-template-columns: 1fr; }
          .pl-mobile-tabs {
            display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
            background: ${C.cardSoft}; border: 1px solid ${C.border}; border-radius: 14px;
            padding: 4px; margin-bottom: 14px;
          }
          .pl-hide-m-tasks { display: none !important; }
          .pl-hide-m-timer { display: none !important; }
          .pl-board-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 560px) {
          .pl-panel { padding: 16px; border-radius: 20px; }
          .pl-studio-top { gap: 20px; }
          .pl-studio-side { align-items: center; text-align: center; width: 100%; }
          .pl-studio-side .pl-active-bar { justify-content: center; border-left: none !important; padding-left: 0 !important; }
          .pl-title-edit { font-size: 19px; }
          .pl-sublist-preview { padding-left: 34px; }
        }
      `}</style>

      {/* ── Top Workspace Bar ───────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "1 1 260px", minWidth: 0 }}>
          <MascotSticker name="planner" size={74} alt="Eamy with Pomodoro focus timer and checklist" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.3, textTransform: "uppercase", color: C.lime, marginBottom: 1, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span>To-Do &amp; Focus Studio</span>
              <span style={{ color: C.faint }}>·</span>
              {syncStatus === "synced" && <span style={{ color: "#4ade80", display: "inline-flex", alignItems: "center", gap: 3 }}><Cloud size={11} /> Cloud synced</span>}
              {syncStatus === "syncing" && <span style={{ color: C.sky, display: "inline-flex", alignItems: "center", gap: 3 }}><Loader2 size={11} /> Syncing…</span>}
              {syncStatus === "local" && <span style={{ color: C.muted, display: "inline-flex", alignItems: "center", gap: 3 }}><CloudOff size={11} /> Sign in to sync</span>}
              {syncStatus === "error" && <span style={{ color: C.danger, display: "inline-flex", alignItems: "center", gap: 3 }}><CloudOff size={11} /> Offline</span>}
            </div>
            <input
              aria-label="Workspace title"
              className="pl-title-edit"
              value={workspaceTitle}
              onChange={(e) => setWorkspaceTitle(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: C.card, border: `1px solid ${C.border}`, borderRadius: 99, padding: "6px 12px", fontSize: 12, fontWeight: 700, color: C.lime }}>
            <Check size={13} /> {doneCount}/{tasks.length} done
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: C.card, border: `1px solid ${C.border}`, borderRadius: 99, padding: "6px 12px", fontSize: 12, fontWeight: 700, color: C.text }}>
            <Flame size={13} color="#fbbf77" /> {pomoStats.sessionsToday}/{pomoStats.dailyGoal} pomos
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: C.card, border: `1px solid ${C.border}`, borderRadius: 99, padding: "6px 12px", fontSize: 12, fontWeight: 700, color: C.text }}>
            <Clock size={13} color={C.sky} /> {pomoStats.focusMinutesToday}m today
          </div>
        </div>
      </div>

      {/* ── Mobile Segmented Switch ─────────────────────────────────────────── */}
      <div className="pl-mobile-tabs">
        <button
          onClick={() => setMobileTab("tasks")}
          style={{
            padding: "10px", borderRadius: 10, border: "none", cursor: "pointer",
            fontFamily: "inherit", fontSize: 13, fontWeight: 800,
            background: mobileTab === "tasks" ? C.lime : "transparent",
            color: mobileTab === "tasks" ? "#0b0b0b" : C.muted,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          }}
        >
          <CheckSquare size={15} /> To-Do ({tasks.length})
        </button>
        <button
          onClick={() => setMobileTab("timer")}
          style={{
            padding: "10px", borderRadius: 10, border: "none", cursor: "pointer",
            fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 700,
            background: mobileTab === "timer" ? modeMeta.color : "transparent",
            color: mobileTab === "timer" ? modeMeta.inkOnWave : C.muted,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <Clock size={15} /> Pomodoro {running ? `${mm}:${ss}` : ""}
        </button>
      </div>

      {/* ── Main Two-Column Studio ──────────────────────────────────────────── */}
      <div className="pl-shell">
        {/* ══ LEFT: CLEAN NOTION TO-DO LIST & KANBAN BOARD ══ */}
        <section className={`pl-panel ${mobileTab !== "tasks" ? "pl-hide-m-tasks" : ""}`}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: C.text, letterSpacing: -0.4 }}>To-Do List</h2>
              <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>
                Click any task to focus · Drag to reorder
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="pl-view-toggle">
                <button className={`pl-view-btn ${view === "list" ? "active" : ""}`} onClick={() => setView("list")}>
                  <List size={13} /> List
                </button>
                <button className={`pl-view-btn ${view === "board" ? "active" : ""}`} onClick={() => setView("board")}>
                  <Columns3 size={13} /> Board
                </button>
              </div>
              <button
                onClick={() => setShowFilters((v) => !v)}
                aria-label="Toggle search and filters"
                style={{
                  height: 32, padding: "0 10px", borderRadius: 9, cursor: "pointer", fontFamily: "inherit",
                  border: `1px solid ${hasActiveFilter || showFilters ? C.lime : C.border}`,
                  background: hasActiveFilter ? "rgba(200,247,81,0.1)" : C.cardSoft,
                  color: hasActiveFilter || showFilters ? C.lime : C.muted,
                  display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700,
                }}
              >
                <SlidersHorizontal size={13} /> Filter
              </button>
            </div>
          </div>

          {(showFilters || hasActiveFilter) && (
            <div style={{ background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 14, padding: 11, marginBottom: 14, display: "flex", flexDirection: "column", gap: 9 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <Search size={13} color={C.faint} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
                  <input
                    className="pl-input" placeholder="Search tasks or notes…" value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ width: "100%", padding: "7px 10px 7px 30px", fontSize: 12 }}
                  />
                </div>
                {hasActiveFilter && (
                  <button
                    onClick={clearFilters}
                    style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 9, color: C.lime, fontSize: 11, fontWeight: 700, padding: "7px 10px", cursor: "pointer", whiteSpace: "nowrap" }}
                  >
                    Clear
                  </button>
                )}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["All", ...SUBJECTS.map((s) => s.id)].map((s) => (
                  <button key={s} className={`pl-filter-pill ${subjectFilter === s ? "active" : ""}`} onClick={() => setSubjectFilter(s)}>
                    {s}
                  </button>
                ))}
              </div>
              {view === "list" && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", paddingTop: 2, borderTop: "1px solid #1f1f1f" }}>
                  {[
                    { id: "All", label: "All Statuses" },
                    { id: "todo", label: "To Do" },
                    { id: "inprogress", label: "In Progress" },
                    { id: "done", label: "Done" },
                  ].map((st) => (
                    <button key={st.id} className={`pl-filter-pill ${statusFilter === st.id ? "active" : ""}`} onClick={() => setStatusFilter(st.id)}>
                      {st.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Inline Quick-Add */}
          <form onSubmit={addTask} style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                className="pl-input"
                placeholder="Add a study task and press Enter…"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onFocus={() => setShowComposerProps(true)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <button
                type="submit"
                style={{
                  background: C.lime, color: "#0b0b0b", border: "none", borderRadius: 11,
                  padding: "10px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer",
                  display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "inherit", flexShrink: 0,
                }}
              >
                <Plus size={16} /> Add
              </button>
            </div>
            {showComposerProps && (
              <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginTop: 9 }}>
                <select className="pl-select" value={newSubject} onChange={(e) => setNewSubject(e.target.value)}>
                  {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
                </select>
                <select className="pl-select" value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
                  {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
                </select>
                <select className="pl-select" value={newDue} onChange={(e) => setNewDue(e.target.value)}>
                  <option value="Today">Today</option>
                  <option value="Tomorrow">Tomorrow</option>
                  <option value="This Week">This Week</option>
                </select>
                <select className="pl-select" value={newEstPomos} onChange={(e) => setNewEstPomos(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} Pomo{n > 1 ? "s" : ""}</option>)}
                </select>
                <button
                  type="button"
                  onClick={addTemplateTask}
                  style={{
                    marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 4,
                    padding: "6px 10px", borderRadius: 9, border: "1px solid rgba(200,247,81,0.3)",
                    background: "rgba(200,247,81,0.08)", color: C.lime, fontSize: 11, fontWeight: 700,
                    cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  <Sparkles size={11} /> EAMCET Template
                </button>
              </div>
            )}
          </form>

          {/* Loading state while fetching from database */}
          {dbLoading ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "38px 16px", gap: 12 }}>
              <MascotSticker name="loading" size={82} alt="Loading your tasks" />
              <div style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>Loading your study list from database…</div>
            </div>
          ) : view === "list" ? (
            visibleForList.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px 16px", border: `1px dashed ${C.border}`, borderRadius: 16 }}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
                  <MascotSticker name="empty" size={90} alt="No tasks yet" />
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>
                  {tasks.length > 0 ? `0 of ${tasks.length} tasks match your filters` : "No study tasks yet"}
                </div>
                <div style={{ fontSize: 12, color: C.muted, maxWidth: 280, margin: "0 auto" }}>
                  {tasks.length > 0
                    ? "Adjust or clear your filters to view your tasks."
                    : isSignedIn
                    ? "Add your first task above — it saves directly to your account."
                    : "Add a task above, or sign in to save and sync your list across devices."}
                </div>
                {tasks.length > 0 && hasActiveFilter && (
                  <button
                    onClick={clearFilters}
                    style={{ marginTop: 12, background: C.lime, color: "#0b0b0b", border: "none", borderRadius: 10, padding: "8px 16px", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}
                  >
                    Clear Filters &amp; Show All ({tasks.length})
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {visibleForList.map((task, idx) => {
                  const subMeta = getSubjectMeta(task.subject);
                  const priMeta = getPriorityMeta(task.priority);
                  const isOpen = expandedId === task.id;
                  const isActive = activeTaskId === task.id;
                  const isDone = task.status === "done";
                  const subtasks = task.subtasks || [];
                  const subsDone = subtasks.filter((s) => s.done).length;
                  const subsTotal = subtasks.length;

                  return (
                    <div
                      key={task.id}
                      draggable={!isOpen}
                      onDragStart={() => setDragTaskId(task.id)}
                      onDragOver={(e) => { e.preventDefault(); setDragOverTaskId(task.id); }}
                      onDragLeave={() => setDragOverTaskId(null)}
                      onDrop={() => { reorderDrop(dragTaskId, task.id); setDragTaskId(null); setDragOverTaskId(null); }}
                      onDragEnd={() => { setDragTaskId(null); setDragOverTaskId(null); }}
                      className={`pl-task-item ${isActive ? "active" : ""} ${dragOverTaskId === task.id ? "drag-over" : ""}`}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "12px 12px" }}>
                        <PrettyCheckbox
                          checked={isDone}
                          status={task.status}
                          onClick={() => toggleDone(task.id)}
                          ariaLabel={isDone ? "Mark task incomplete" : "Mark task complete"}
                        />

                        <button
                          onClick={() => setActiveTaskId(task.id)}
                          style={{
                            flex: 1, minWidth: 0, textAlign: "left", background: "none",
                            border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit",
                          }}
                        >
                          <div style={{
                            fontSize: 13.5, fontWeight: 700,
                            color: isDone ? C.faint : C.text,
                            textDecoration: isDone ? "line-through" : "none",
                            lineHeight: 1.35, wordBreak: "break-word",
                          }}>
                            {task.title}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 700, color: subMeta.color }}>
                              <span style={{ width: 6, height: 6, borderRadius: "50%", background: subMeta.color }} /> {task.subject}
                            </span>
                            <span style={{ fontSize: 10.5, color: priMeta.color, fontWeight: 700 }}>{task.priority}</span>
                            <span style={{ fontSize: 10.5, color: C.faint, fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                              {task.donePomos || 0}/{task.estPomos || 1} 🍅
                            </span>
                            {subsTotal > 0 && (
                              <span style={{ fontSize: 10.5, color: subsDone === subsTotal ? C.lime : C.muted, fontWeight: 700 }}>
                                {subsDone}/{subsTotal} steps
                              </span>
                            )}
                          </div>
                        </button>

                        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                          <button
                            onClick={() => setExpandedId(isOpen ? null : task.id)}
                            aria-label={isOpen ? "Close details" : "Open details"}
                            title={isOpen ? "Close details" : "Notes & checklist"}
                            style={{
                              width: 28, height: 28, borderRadius: 8, border: "none",
                              background: isOpen ? "#2a2a2a" : "transparent",
                              color: isOpen ? C.lime : C.faint, cursor: "pointer",
                              display: "flex", alignItems: "center", justifyContent: "center",
                            }}
                          >
                            {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          </button>
                          <span title="Drag to reorder" style={{ color: C.faint, cursor: "grab", display: "flex", padding: 2 }}>
                            <GripVertical size={15} />
                          </span>
                        </div>
                      </div>

                      {/* ── Always-visible Sub-Checklist under the task row when collapsed ── */}
                      {!isOpen && subsTotal > 0 && (
                        <div className="pl-sublist-preview">
                          {subtasks.map((sub) => (
                            <div key={sub.id} className="pl-subrow">
                              <PrettyCheckbox
                                size="sm"
                                checked={sub.done}
                                onClick={() => toggleSubtask(task.id, sub.id)}
                                ariaLabel={sub.done ? `Mark ${sub.text} incomplete` : `Mark ${sub.text} complete`}
                              />
                              <span
                                onClick={() => toggleSubtask(task.id, sub.id)}
                                style={{
                                  flex: 1, fontSize: 12.5, cursor: "pointer", lineHeight: 1.35,
                                  color: sub.done ? C.faint : "#d4d4d4",
                                  textDecoration: sub.done ? "line-through" : "none",
                                  wordBreak: "break-word",
                                }}
                              >
                                {sub.text}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* ── Expanded Notion Sub-page Drawer (with explicit Close button!) ── */}
                      {isOpen && (
                        <div style={{ padding: "12px 14px 14px", borderTop: `1px solid ${C.border}`, background: "#101010", display: "flex", flexDirection: "column", gap: 12 }}>
                          {/* Drawer Header with Close */}
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                            <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", color: C.faint }}>
                              Task Details
                            </span>
                            <button
                              type="button"
                              onClick={() => setExpandedId(null)}
                              aria-label="Close task details"
                              style={{
                                display: "inline-flex", alignItems: "center", gap: 4,
                                background: "#1b1b1b", border: `1px solid ${C.border}`, borderRadius: 8,
                                color: C.text, padding: "4px 10px", fontSize: 11, fontWeight: 700,
                                cursor: "pointer", fontFamily: "inherit",
                              }}
                            >
                              <X size={13} /> Close
                            </button>
                          </div>

                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
                            <div>
                              <div style={{ fontSize: 9.5, fontWeight: 700, color: C.faint, textTransform: "uppercase", marginBottom: 3 }}>Status</div>
                              <select className="pl-select" style={{ width: "100%" }} value={task.status} onChange={(e) => updateTask(task.id, { status: e.target.value })}>
                                {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                              </select>
                            </div>
                            <div>
                              <div style={{ fontSize: 9.5, fontWeight: 700, color: C.faint, textTransform: "uppercase", marginBottom: 3 }}>Subject</div>
                              <select className="pl-select" style={{ width: "100%" }} value={task.subject} onChange={(e) => updateTask(task.id, { subject: e.target.value })}>
                                {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
                              </select>
                            </div>
                            <div>
                              <div style={{ fontSize: 9.5, fontWeight: 700, color: C.faint, textTransform: "uppercase", marginBottom: 3 }}>Priority</div>
                              <select className="pl-select" style={{ width: "100%" }} value={task.priority} onChange={(e) => updateTask(task.id, { priority: e.target.value })}>
                                {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
                              </select>
                            </div>
                            <div>
                              <div style={{ fontSize: 9.5, fontWeight: 700, color: C.faint, textTransform: "uppercase", marginBottom: 3 }}>Pomos</div>
                              <select className="pl-select" style={{ width: "100%" }} value={task.estPomos || 1} onChange={(e) => updateTask(task.id, { estPomos: Number(e.target.value) })}>
                                {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} Pomo{n > 1 ? "s" : ""}</option>)}
                              </select>
                            </div>
                          </div>

                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, marginBottom: 4, display: "flex", alignItems: "center", gap: 5 }}>
                              <StickyNote size={11} /> Notes
                            </div>
                            <textarea
                              className="pl-input" rows={2} placeholder="Write formulas, mistakes to avoid, or references…"
                              value={task.notes || ""} onChange={(e) => updateTask(task.id, { notes: e.target.value })}
                              style={{ width: "100%", resize: "vertical", fontSize: 12.5, lineHeight: 1.5 }}
                            />
                          </div>

                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, marginBottom: 6 }}>
                              Checklist {subsTotal > 0 ? `(${subsDone}/${subsTotal})` : ""}
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 9 }}>
                              {subtasks.map((sub) => (
                                <div key={sub.id} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                                  <PrettyCheckbox
                                    size="sm"
                                    checked={sub.done}
                                    onClick={() => toggleSubtask(task.id, sub.id)}
                                    ariaLabel={sub.done ? `Mark ${sub.text} incomplete` : `Mark ${sub.text} complete`}
                                  />
                                  <span style={{ flex: 1, fontSize: 12.5, color: sub.done ? C.faint : C.text, textDecoration: sub.done ? "line-through" : "none" }}>
                                    {sub.text}
                                  </span>
                                  <button onClick={() => deleteSubtask(task.id, sub.id)} aria-label="Remove step" style={{ background: "none", border: "none", color: C.faint, cursor: "pointer", padding: 3 }}>
                                    <X size={13} />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                              <input
                                className="pl-input" placeholder="Add step…"
                                value={subtaskDrafts[task.id] || ""}
                                onChange={(e) => setSubtaskDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSubtask(task.id); } }}
                                style={{ flex: 1, padding: "7px 10px", fontSize: 12 }}
                              />
                              <button onClick={() => addSubtask(task.id)} style={{ background: "#232323", color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 12px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
                                Add
                              </button>
                            </div>
                          </div>

                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", paddingTop: 4, borderTop: "1px solid #1e1e1e" }}>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button onClick={() => moveTask(task.id, -1)} disabled={idx === 0} style={{ background: "#1b1b1b", border: `1px solid ${C.border}`, color: C.muted, borderRadius: 8, padding: "5px 8px", fontSize: 11, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, opacity: idx === 0 ? 0.4 : 1 }}>
                                <ArrowUp size={12} /> Up
                              </button>
                              <button onClick={() => moveTask(task.id, 1)} disabled={idx === visibleForList.length - 1} style={{ background: "#1b1b1b", border: `1px solid ${C.border}`, color: C.muted, borderRadius: 8, padding: "5px 8px", fontSize: 11, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, opacity: idx === visibleForList.length - 1 ? 0.4 : 1 }}>
                                <ArrowDown size={12} /> Down
                              </button>
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                              <button
                                onClick={() => deleteTask(task.id)}
                                style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.28)", color: C.danger, borderRadius: 8, padding: "6px 11px", fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                              <button
                                onClick={() => setExpandedId(null)}
                                style={{ background: C.lime, border: "none", color: "#0b0b0b", borderRadius: 8, padding: "6px 14px", fontSize: 11.5, fontWeight: 800, cursor: "pointer" }}
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* ── BOARD VIEW ── */
            <div className="pl-board-grid">
              {STATUSES.map((col) => {
                const colTasks = visibleForBoard.filter((t) => t.status === col.id);
                return (
                  <div
                    key={col.id}
                    className={`pl-board-col ${dragOverCol === col.id ? "drag-over" : ""}`}
                    onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.id); }}
                    onDragLeave={() => setDragOverCol(null)}
                    onDrop={() => {
                      if (dragTaskId) {
                        updateTask(dragTaskId, { status: col.id });
                        showToast(`Moved to ${col.label}`);
                      }
                      setDragTaskId(null);
                      setDragOverCol(null);
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: col.dot }} />
                        <span style={{ fontSize: 12, fontWeight: 800, color: C.text }}>{col.label}</span>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: C.faint, fontFamily: "'Outfit', sans-serif" }}>
                        {colTasks.length}
                      </span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {colTasks.map((t) => {
                        const subMeta = getSubjectMeta(t.subject);
                        const isFocused = activeTaskId === t.id;
                        return (
                          <div
                            key={t.id}
                            draggable
                            onDragStart={() => setDragTaskId(t.id)}
                            onDragEnd={() => { setDragTaskId(null); setDragOverCol(null); }}
                            onClick={() => setActiveTaskId(t.id)}
                            style={{
                              background: isFocused ? "#191c12" : C.card,
                              border: `1px solid ${isFocused ? C.lime : C.border}`,
                              borderRadius: 12, padding: 11, cursor: "grab",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 5 }}>
                              <span style={{ fontSize: 9.5, fontWeight: 700, color: subMeta.color, background: subMeta.bg, padding: "2px 7px", borderRadius: 99 }}>
                                {t.subject}
                              </span>
                              <span style={{ fontSize: 10, color: C.lime, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
                                {t.donePomos || 0}/{t.estPomos || 1} 🍅
                              </span>
                            </div>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: C.text, lineHeight: 1.35, marginBottom: 6 }}>
                              {t.title}
                            </div>
                            {(t.subtasks || []).length > 0 && (
                              <div style={{ fontSize: 10, color: C.muted, marginBottom: 8 }}>
                                {(t.subtasks || []).filter((s) => s.done).length}/{(t.subtasks || []).length} steps done
                              </div>
                            )}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontSize: 10, color: C.faint }}>{t.due}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const order = ["todo", "inprogress", "done"];
                                  updateTask(t.id, { status: order[(order.indexOf(t.status) + 1) % order.length] });
                                }}
                                style={{ background: "#232323", border: "none", borderRadius: 7, color: C.muted, padding: "3px 8px", fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}
                              >
                                Move →
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {colTasks.length === 0 && (
                        <div style={{ fontSize: 11, color: C.faint, textAlign: "center", padding: "24px 8px", border: "1px dashed #252525", borderRadius: 10 }}>
                          Drop task here
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ══ RIGHT: LIQUID-WAVE POMODORO STUDIO ══ */}
        <section className={`pl-panel ${mobileTab !== "timer" ? "pl-hide-m-timer" : ""}`}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: C.text, letterSpacing: -0.4 }}>Pomodoro</h2>
            <div style={{ display: "inline-flex", background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 11, padding: 3 }}>
              {Object.entries(POMO_MODES).map(([key, m]) => (
                <button
                  key={key}
                  onClick={() => switchMode(key)}
                  style={{
                    border: "none", borderRadius: 8, padding: "6px 12px", cursor: "pointer",
                    fontFamily: "inherit", fontSize: 11.5, fontWeight: 700,
                    background: pomoMode === key ? m.color : "transparent",
                    color: pomoMode === key ? m.inkOnWave : C.muted,
                    transition: "all 0.16s",
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pl-studio-top">
            <WaveTimerOrb
              progress={progressRatio}
              timeText={`${mm}:${ss}`}
              hintText={running ? modeMeta.activeHint : modeMeta.idleHint}
              modeMeta={modeMeta}
              running={running}
              size={228}
            />

            <div className="pl-studio-side">
              <div
                className="pl-active-bar"
                style={{ borderLeft: `3px solid ${modeMeta.color}`, paddingLeft: 12, display: "flex", flexDirection: "column", gap: 3 }}
              >
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.1, textTransform: "uppercase", color: C.faint }}>
                  Active Task
                </span>
                <div style={{ fontSize: 16, fontWeight: 800, color: C.text, lineHeight: 1.3 }}>
                  {activeTask ? activeTask.title : "Deep Focus Session"}
                </div>
                {activeTask && (
                  <div style={{ fontSize: 11.5, color: modeMeta.color, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
                    {activeTask.donePomos || 0} / {activeTask.estPomos || 1} pomodoros completed
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: C.faint, marginBottom: 6 }}>Duration</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "inherit" }}>
                  {modeMeta.presets.map((m) => {
                    const isSel = customMins[pomoMode] === m;
                    return (
                      <button
                        key={m}
                        onClick={() => switchMode(pomoMode, m)}
                        style={{
                          padding: "5px 11px", borderRadius: 99, cursor: "pointer",
                          border: `1px solid ${isSel ? modeMeta.color : C.border}`,
                          background: isSel ? modeMeta.glow : C.cardSoft,
                          color: isSel ? modeMeta.color : C.muted,
                          fontSize: 11.5, fontWeight: 700, fontFamily: "'Outfit', sans-serif",
                        }}
                      >
                        {m}m
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                {soundId === "mute" ? <VolumeX size={15} color={C.faint} /> : <Bell size={15} color={modeMeta.color} />}
                <select
                  aria-label="Timer completion sound" className="pl-select" value={soundId}
                  onChange={(e) => { setSoundId(e.target.value); playSound(e.target.value); }}
                  style={{ flex: 1 }}
                >
                  {SOUND_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
                <button
                  onClick={() => playSound(soundId === "mute" ? "chime" : soundId)} title="Preview sound"
                  style={{ width: 32, height: 32, borderRadius: 9, border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <Volume2 size={14} />
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button onClick={toggleRun} className="pl-pill-btn" style={{ flex: 1, background: modeMeta.color, color: modeMeta.inkOnWave }}>
                  {running ? <><Pause size={15} /> Pause</> : <><Play size={15} /> Start</>}
                </button>
                <button onClick={() => switchMode(pomoMode)} aria-label="Reset timer" style={{ width: 44, height: 44, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <RotateCcw size={16} />
                </button>
                <button onClick={() => switchMode(pomoMode === "focus" ? "short" : "focus")} aria-label="Skip phase" style={{ width: 44, height: 44, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <SkipForward size={16} />
                </button>
              </div>
            </div>
          </div>

          <div style={{ background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 16, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
            <MascotSticker name="loading" size={50} alt="Eamy sprinting focus" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                <span style={{ color: C.text }}>Daily Focus Goal</span>
                <span style={{ color: C.lime, fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums" }}>
                  {pomoStats.sessionsToday} / {pomoStats.dailyGoal} sessions
                </span>
              </div>
              <div style={{ height: 7, background: "#232323", borderRadius: 99, overflow: "hidden" }}>
                <div style={{
                  height: "100%",
                  width: `${Math.min(100, Math.round((pomoStats.sessionsToday / Math.max(1, pomoStats.dailyGoal)) * 100))}%`,
                  background: modeMeta.color, borderRadius: 99, transition: "width 0.45s ease",
                }} />
              </div>
            </div>
          </div>

          {/* Bottom Quick-Switch Task Carousel (only shows real DB tasks) */}
          {tasks.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", color: C.faint, marginBottom: 4 }}>
                Quick Switch Task · Pomos Completed
              </div>
              <div className="pl-carousel-wrap">
                <button
                  onClick={() => carouselRef.current?.scrollBy({ left: -170, behavior: "smooth" })}
                  aria-label="Scroll left"
                  style={{ width: 28, height: 28, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                >
                  <ChevronLeft size={14} />
                </button>
                <div className="pl-carousel" ref={carouselRef}>
                  {tasks.map((t) => {
                    const isActive = activeTaskId === t.id;
                    const subMeta = getSubjectMeta(t.subject);
                    return (
                      <button
                        key={t.id}
                        ref={(el) => { cardRefs.current[t.id] = el; }}
                        className={`pl-mini-card ${isActive ? "active" : ""}`}
                        onClick={() => setActiveTaskId(t.id)}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
                            <span style={{ width: 6, height: 6, borderRadius: "50%", background: isActive ? "#0b0b0b" : subMeta.color }} />
                            <span style={{ fontSize: 10, fontWeight: 700, color: isActive ? "#0b0b0b" : subMeta.color }}>
                              {t.subject}
                            </span>
                          </div>
                          <div style={{
                            fontSize: 12.5, fontWeight: 800, lineHeight: 1.3,
                            color: isActive ? "#0b0b0b" : C.text,
                            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                          }}>
                            {t.title}
                          </div>
                        </div>
                        <div style={{ borderTop: `1px solid ${isActive ? "rgba(11,11,11,0.14)" : "#232323"}`, paddingTop: 10 }}>
                          <div style={{ fontSize: 9.5, fontWeight: 700, color: isActive ? "rgba(11,11,11,0.7)" : C.faint, marginBottom: 2 }}>
                            Pomos done
                          </div>
                          <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 28, fontWeight: 700, lineHeight: 1, color: isActive ? "#0b0b0b" : modeMeta.color, fontVariantNumeric: "tabular-nums" }}>
                            {t.donePomos || 0}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => carouselRef.current?.scrollBy({ left: 170, behavior: "smooth" })}
                  aria-label="Scroll right"
                  style={{ width: 28, height: 28, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div className="pl-toast" role="status">
          <Check size={14} color={C.lime} /> {toast}
        </div>
      )}
    </main>
  );
}
