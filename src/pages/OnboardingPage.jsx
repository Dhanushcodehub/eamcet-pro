import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/firebase.js";
import { goToApp } from "../lib/utils.js";
import { estimateScoreForRank, getCollegeBranchCutoff, shortenCollegeName } from "../lib/goalTarget.js";
import {
  ArrowRight, ArrowLeft, MapPin, Sparkles, CheckCircle2,
  Calendar, GraduationCap, Trophy, Loader2, Search, X, Building2, Target, Flame,
} from "lucide-react";

const EXAM_YEARS = ["2026", "2027", "2028"];
const CLASS_OPTIONS = [
  { id: "11th", label: "11th Class", note: "Strong base" },
  { id: "12th", label: "12th Class", note: "Boards + EAMCET" },
  { id: "drop", label: "Drop Year", note: "Full-time push" },
];
const RANK_PRESETS = [
  { value: 1000, label: "< 1k" },
  { value: 5000, label: "< 5k" },
  { value: 10000, label: "< 10k" },
  { value: 25000, label: "< 25k" },
  { value: 50000, label: "< 50k" },
];

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Anton&family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  @keyframes obReveal { from { opacity: 0; transform: translateY(16px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes obPop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes obSpin { to { transform: rotate(360deg); } }

  .ob-page {
    min-height: 100vh; min-height: 100dvh; background: #0a0a0a; color: #f5f5f5;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
    padding: 28px 18px 40px; position: relative; overflow-x: hidden;
  }
  .ob-page * { box-sizing: border-box; }
  .ob-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .ob-glow { position: absolute; border-radius: 50%; filter: blur(95px); pointer-events: none; }
  .ob-glow-1 { width: 520px; height: 520px; background: rgba(200,247,81,.13); top: -200px; left: -160px; }
  .ob-glow-2 { width: 460px; height: 460px; background: rgba(125,211,252,.09); bottom: -210px; right: -140px; }
  .ob-grid {
    position: absolute; inset: 0; pointer-events: none;
    background-image: linear-gradient(rgba(255,255,255,.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.022) 1px, transparent 1px);
    background-size: 44px 44px;
    mask-image: radial-gradient(ellipse at center, black 30%, transparent 78%);
  }

  .ob-wrap { position: relative; z-index: 2; width: 100%; max-width: 1000px; margin: 0 auto; }
  .ob-top { display: flex; flex-direction: column; align-items: center; text-align: center; margin-bottom: 22px; }
  .ob-brand { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 16px; }
  .ob-brand img { height: 24px; width: auto; display: block; }
  .ob-brand span { font-family: 'Anton', sans-serif; font-size: 24px; line-height: 1; letter-spacing: 0.03em; color: #fff; text-transform: uppercase; }
  .ob-brand span b { color: #c8f751; font-weight: 400; }

  .ob-steps { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
  .ob-step-pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 99px;
    font-size: 11.5px; font-weight: 700; border: 1px solid #262626; background: #141414; color: #7a7a7a;
    transition: all .2s ease;
  }
  .ob-step-pill.active { border-color: rgba(200,247,81,.48); background: rgba(200,247,81,.12); color: #c8f751; }
  .ob-step-pill.done { border-color: rgba(74,222,128,.38); background: rgba(74,222,128,.1); color: #4ade80; cursor: pointer; }
  .ob-step-line { width: 28px; height: 2px; background: #262626; border-radius: 99px; overflow: hidden; }
  .ob-step-line > i { display: block; height: 100%; background: #c8f751; transition: width .35s ease; }

  .ob-title { font-size: clamp(24px, 4vw, 40px); font-weight: 800; letter-spacing: -0.03em; margin: 0 0 8px; color: #f5f5f5; line-height: 1.1; }
  .ob-title span { color: #c8f751; }
  .ob-sub { color: #969696; font-size: clamp(13px, 1.8vw, 14.5px); max-width: 540px; margin: 0 auto; line-height: 1.55; }

  /* Step 1 Cards */
  .ob-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; max-width: 900px; margin: 0 auto; animation: obReveal 0.36s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .ob-card {
    position: relative; background: #141414; border: 1.5px solid #262626; border-radius: 24px;
    padding: 24px 22px; text-align: left; cursor: pointer; transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
    overflow: hidden; display: flex; flex-direction: column; gap: 10px;
  }
  .ob-card:hover { border-color: rgba(200,247,81,.55); transform: translateY(-3px); box-shadow: 0 22px 50px rgba(0,0,0,.5); }
  .ob-card.selected { border-color: #c8f751; background: linear-gradient(160deg, #1b2210 0%, #141414 70%); box-shadow: 0 0 0 3px rgba(200,247,81,.12); }
  .ob-card.ap:hover { border-color: rgba(125,211,252,.55); }
  .ob-card.ap.selected { border-color: #7dd3fc; background: linear-gradient(160deg, #101e26 0%, #141414 70%); box-shadow: 0 0 0 3px rgba(125,211,252,.12); }
  .ob-card-art { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 2px; }
  .ob-art-img { height: 132px; width: auto; max-width: 46%; object-fit: contain; display: block; flex-shrink: 0; filter: drop-shadow(0 12px 22px rgba(0,0,0,.45)); }
  .ob-flag { display: inline-flex; align-items: center; padding: 5px 12px; border-radius: 99px; background: rgba(200,247,81,.12); border: 1px solid rgba(200,247,81,.3); color: #c8f751; font-weight: 800; font-size: 11px; letter-spacing: .04em; }
  .ob-card.ap .ob-flag { background: rgba(125,211,252,.12); border-color: rgba(125,211,252,.3); color: #7dd3fc; }
  .ob-card h3 { margin: 10px 0 0; font-size: clamp(18px, 2.2vw, 22px); font-weight: 800; color: #f5f5f5; }
  .ob-card p { margin: 0; color: #8c8c8c; font-size: 13px; line-height: 1.55; }
  .ob-list { list-style: none; padding: 0; margin: 4px 0 6px; display: flex; flex-direction: column; gap: 7px; }
  .ob-list li { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #d4d4d4; }
  .ob-list li svg { color: #c8f751; flex-shrink: 0; }
  .ob-card.ap .ob-list li svg { color: #7dd3fc; }
  .ob-cta { margin-top: auto; display: inline-flex; align-items: center; gap: 7px; font-weight: 800; font-size: 13.5px; color: #c8f751; padding-top: 6px; }
  .ob-card.ap .ob-cta { color: #7dd3fc; }

  /* Step 2 Bento Layout */
  .ob-step2-grid {
    display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 18px; align-items: start;
    animation: obReveal 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .ob-panel {
    background: #141414; border: 1px solid #262626; border-radius: 24px;
    padding: 24px; display: flex; flex-direction: column; gap: 20px;
    box-shadow: 0 24px 60px rgba(0,0,0,.45);
  }
  .ob-preview {
    background: linear-gradient(160deg, #171e0f 0%, #121212 65%);
    border: 1px solid rgba(200,247,81,.32); border-radius: 24px;
    padding: 22px; display: flex; flex-direction: column; gap: 14px;
    position: sticky; top: 24px;
    box-shadow: 0 24px 60px rgba(0,0,0,.45);
  }
  .ob-section-lbl {
    display: flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 800;
    color: #cfcfcf; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 9px;
  }
  .ob-section-lbl svg { color: #c8f751; flex-shrink: 0; }

  .ob-year-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .ob-choice-btn {
    padding: 12px 10px; border-radius: 12px; border: 1.5px solid #282828; background: #0f0f0f;
    color: #d4d4d4; font-family: inherit; font-size: 14px; font-weight: 700; cursor: pointer;
    transition: all .15s ease; text-align: center;
  }
  .ob-choice-btn:hover { border-color: #444; color: #fff; }
  .ob-choice-btn.active { border-color: #c8f751; background: rgba(200,247,81,.12); color: #c8f751; }

  .ob-class-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .ob-class-btn {
    padding: 12px 12px; border-radius: 12px; border: 1.5px solid #282828; background: #0f0f0f;
    color: #f4f4f4; font-family: inherit; cursor: pointer; transition: all .15s ease; text-align: left;
  }
  .ob-class-btn:hover { border-color: #444; }
  .ob-class-btn.active { border-color: #c8f751; background: rgba(200,247,81,.1); }
  .ob-class-btn b { display: block; font-size: 13px; font-weight: 800; }
  .ob-class-btn span { display: block; font-size: 11px; color: #8c8c8c; margin-top: 2px; }
  .ob-class-btn.active b { color: #c8f751; }

  /* Search-only Top 4 College Picker */
  .ob-search-wrap { position: relative; }
  .ob-college-search {
    display: flex; align-items: center; gap: 9px; padding: 11px 13px;
    border-radius: 13px; border: 1.5px solid #2a2a2a; background: #0b0b0b;
    transition: border-color .16s ease, box-shadow .16s ease;
  }
  .ob-college-search:focus-within { border-color: #c8f751; box-shadow: 0 0 0 3px rgba(200,247,81,.1); }
  .ob-college-search input { flex: 1; background: transparent; border: none; outline: none; color: #f4f4f4; font-family: inherit; font-size: 13.5px; min-width: 0; }
  .ob-college-search input::placeholder { color: #666; }

  .ob-results-pop {
    position: absolute; left: 0; right: 0; top: calc(100% + 7px); z-index: 30;
    background: #121212; border: 1px solid #2e2e2e; border-radius: 15px;
    box-shadow: 0 20px 44px rgba(0,0,0,.72); overflow: hidden;
    animation: obPop .18s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .ob-results-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 8px 11px; border-bottom: 1px solid #202020; background: #161616;
  }
  .ob-type-pills { display: flex; gap: 5px; }
  .ob-type-pill {
    padding: 3px 9px; border-radius: 99px; border: 1px solid #2c2c2c;
    background: #0f0f0f; color: #9a9a9a; font-size: 10.5px; font-weight: 700; cursor: pointer; font-family: inherit;
  }
  .ob-type-pill.active { background: #c8f751; color: #0b0b0b; border-color: #c8f751; }
  .ob-college-item {
    width: 100%; padding: 11px 13px; text-align: left; background: transparent; border: none;
    border-bottom: 1px solid #1e1e1e; color: #e5e5e5; cursor: pointer; font-family: inherit;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    transition: background .14s ease, padding-left .14s ease;
  }
  .ob-college-item:last-child { border-bottom: none; }
  .ob-college-item:hover { background: rgba(200,247,81,.08); padding-left: 16px; }

  .ob-selected-college {
    margin-top: 10px; padding: 13px 14px; border-radius: 14px;
    background: linear-gradient(155deg, rgba(200,247,81,.1), #111111);
    border: 1px solid rgba(200,247,81,.36);
    animation: obPop .22s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .ob-branch-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
  .ob-branch-chip {
    padding: 5px 10px; border-radius: 99px; border: 1px solid #2e2e2e;
    background: #141414; color: #d4d4d4; font-size: 11px; font-weight: 700; cursor: pointer; font-family: inherit;
    transition: all .14s ease;
  }
  .ob-branch-chip:hover { border-color: #c8f751; color: #fff; }
  .ob-branch-chip.active { background: #c8f751; color: #0b0b0b; border-color: #c8f751; }

  .ob-rank-pills { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; }
  .ob-rank-pill {
    padding: 7px 12px; border-radius: 99px; border: 1px solid #2a2a2a;
    background: #0f0f0f; color: #b5b5b5; font-size: 12px; font-weight: 700; cursor: pointer; transition: all .15s ease;
  }
  .ob-rank-pill:hover { border-color: #555; color: #fff; }
  .ob-rank-pill.active { background: #c8f751; border-color: #c8f751; color: #0b0b0b; }
  .ob-rank-input {
    width: 100%; padding: 11px 14px; border-radius: 12px; border: 1.5px solid #2a2a2a;
    background: #0b0b0b; color: #f4f4f4; font-family: 'Outfit', sans-serif; font-size: 18px; font-weight: 700; outline: none;
  }
  .ob-rank-input:focus { border-color: #c8f751; box-shadow: 0 0 0 3px rgba(200,247,81,.1); }

  .ob-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 8px; border-top: 1px solid #222; }
  .ob-btn-primary {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    padding: 13px 24px; border-radius: 12px; border: none; background: #c8f751; color: #0b0b0b;
    font-family: inherit; font-size: 14px; font-weight: 800; cursor: pointer; transition: all .16s ease;
  }
  .ob-btn-primary:hover:not(:disabled) { background: #daff74; transform: translateY(-1px); }
  .ob-btn-primary:disabled { opacity: .6; cursor: wait; }
  .ob-btn-ghost {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    padding: 11px 16px; border-radius: 12px; border: 1px solid #2c2c2c; background: #191919;
    color: #cfcfcf; font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
  }
  .ob-btn-ghost:hover { border-color: #444; color: #fff; }

  .ob-stat-box {
    background: rgba(255,255,255,0.03); border: 1px solid #262626; border-radius: 13px;
    padding: 12px 13px;
  }
  .ob-foot { margin-top: 20px; text-align: center; color: #666; font-size: 11.5px; }

  @media (max-width: 880px) {
    .ob-step2-grid { grid-template-columns: 1fr; }
    .ob-preview { position: static; order: -1; padding: 18px; }
    .ob-preview-mascot { display: none; }
  }
  @media (max-width: 680px) {
    .ob-page { padding: 18px 14px 32px; align-items: flex-start; }
    .ob-cards { grid-template-columns: 1fr; gap: 14px; }
    .ob-card { padding: 20px 18px; border-radius: 20px; }
    .ob-art-img { height: 108px; }
    .ob-panel { padding: 18px 16px; border-radius: 20px; gap: 18px; }
    .ob-class-row { grid-template-columns: 1fr; }
    .ob-actions { flex-direction: column-reverse; }
    .ob-btn-primary, .ob-btn-ghost { width: 100%; }
  }
  @media (max-width: 420px) {
    .ob-year-row { gap: 6px; }
    .ob-choice-btn { padding: 10px 6px; font-size: 13px; }
    .ob-results-pop { border-radius: 12px; }
    .ob-college-item { padding: 10px 11px; }
    .ob-rank-input { font-size: 16px; }
  }
`;

export default function OnboardingPage({ user, onGoalUpdated }) {
  const navigate = useNavigate();
  const searchWrapRef = useRef(null);

  const [step, setStep] = useState(1);
  const [choice, setChoice] = useState("tg");
  const [examYear, setExamYear] = useState("2026");
  const [currentClass, setCurrentClass] = useState("12th");
  const [targetRank, setTargetRank] = useState("5000");

  // Search-only Top 4 Target College Picker
  const [collegesData, setCollegesData] = useState([]);
  const [collegesLoading, setCollegesLoading] = useState(false);
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeTypeFilter, setCollegeTypeFilter] = useState("All");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [pendingCollegeName, setPendingCollegeName] = useState("");

  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    const allowSwitch = new URLSearchParams(window.location.search).get("switch") === "1";
    const localDone = (() => {
      try { return localStorage.getItem(`eamcet_onboarded_${user.uid}`) === "1"; } catch (_) { return false; }
    })();

    (async () => {
      try {
        const profile = await db.get(`users/${user.uid}`);
        const alreadyDone = Boolean(
          localDone ||
          profile?.onboardingCompleted === true ||
          profile?.onboardingChoice ||
          (Array.isArray(profile?.sessions) && profile.sessions.length > 0)
        );
        if (alreadyDone && !allowSwitch) {
          try { localStorage.setItem(`eamcet_onboarded_${user.uid}`, "1"); } catch (_) {}
          if (profile?.onboardingChoice === "ap") goToApp("/coming-soon");
          else goToApp("/dashboard");
          return;
        }
        if (profile?.onboardingChoice) setChoice(profile.onboardingChoice);
        if (profile?.examYear) setExamYear(String(profile.examYear));
        if (profile?.currentClass) setCurrentClass(String(profile.currentClass));
        if (profile?.targetRank) setTargetRank(String(profile.targetRank));
        if (profile?.targetCollege) setPendingCollegeName(String(profile.targetCollege));
        if (profile?.targetBranch) setSelectedBranch(String(profile.targetBranch));
        if (allowSwitch) setStep(2);
      } catch (_) {}
      setChecking(false);
    })();
  }, [user, navigate]);

  // Lazy-load 177 colleges only on Step 2
  useEffect(() => {
    if (step !== 2 || collegesData.length > 0) return;
    let alive = true;
    setCollegesLoading(true);
    import("../data/predictorData.js")
      .then((mod) => {
        if (!alive) return;
        const list = Array.isArray(mod.COLLEGES) ? mod.COLLEGES : [];
        setCollegesData(list);
        if (pendingCollegeName) {
          const hit = list.find((c) => c.name === pendingCollegeName);
          if (hit) setSelectedCollege(hit);
        }
      })
      .catch(() => {})
      .finally(() => { if (alive) setCollegesLoading(false); });
    return () => { alive = false; };
  }, [step, collegesData.length, pendingCollegeName]);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Only show TOP 4 matching colleges while actively typing a query
  const topSearchMatches = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return collegesData
      .filter((c) => (collegeTypeFilter === "All" ? true : String(c.type || "").toLowerCase() === collegeTypeFilter.toLowerCase()))
      .map((c) => {
        const hay = `${c.name} ${c.place || ""}`.toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return null;
        const nameLow = c.name.toLowerCase();
        const startsBoost = nameLow.startsWith(q) ? 0 : nameLow.includes(q) ? 1 : 2;
        const bestCutoff = Object.values(c.branches || {})
          .map((m) => getCollegeBranchCutoff(m))
          .filter(Boolean)
          .sort((a, b) => a - b)[0] || 999999;
        return { col: c, startsBoost, bestCutoff };
      })
      .filter(Boolean)
      .sort((a, b) => a.startsBoost - b.startsBoost || a.bestCutoff - b.bestCutoff)
      .slice(0, 4);
  }, [collegesData, collegeSearch, collegeTypeFilter]);

  const selectedCollegeBranches = useMemo(() => {
    if (!selectedCollege?.branches) return [];
    return Object.entries(selectedCollege.branches)
      .map(([code, map]) => ({ code, cutoff: getCollegeBranchCutoff(map) }))
      .sort((a, b) => (a.cutoff || 999999) - (b.cutoff || 999999));
  }, [selectedCollege]);

  const selectedBranchCutoff = useMemo(() => {
    if (!selectedCollege?.branches) return null;
    if (selectedBranch && selectedCollege.branches[selectedBranch]) {
      return getCollegeBranchCutoff(selectedCollege.branches[selectedBranch]);
    }
    return selectedCollegeBranches[0]?.cutoff || null;
  }, [selectedCollege, selectedBranch, selectedCollegeBranches]);

  const pickCollege = (col) => {
    setSelectedCollege(col);
    const branches = Object.entries(col.branches || {})
      .map(([code, map]) => ({ code, cutoff: getCollegeBranchCutoff(map) }))
      .sort((a, b) => (a.cutoff || 999999) - (b.cutoff || 999999));
    const defaultBranch = branches.find((b) => b.code === "CSE") || branches[0] || null;
    setSelectedBranch(defaultBranch?.code || "");
    if (defaultBranch?.cutoff) setTargetRank(String(defaultBranch.cutoff));
    setCollegeSearch("");
    setDropdownOpen(false);
    setError("");
  };

  const selectExam = (c) => {
    setChoice(c);
    setStep(2);
  };

  const finishOnboarding = async () => {
    if (!user || saving) return;
    setError("");
    const parsedRank = Number(String(targetRank).replace(/[^\d]/g, ""));
    if (!parsedRank || parsedRank < 1 || parsedRank > 300000) {
      setError("Please enter a realistic target rank between 1 and 3,00,000.");
      return;
    }

    const payload = {
      onboardingChoice: choice,
      onboardingCompleted: true,
      examTarget: choice === "tg" ? "Telangana EAMCET" : "AP EAMCET",
      examYear: String(examYear),
      currentClass: String(currentClass),
      targetRank: parsedRank,
      targetCollege: selectedCollege?.name || "",
      targetBranch: selectedCollege ? (selectedBranch || "") : "",
      targetCollegePlace: selectedCollege?.place || "",
      targetCollegeCutoff: selectedCollege ? (selectedBranchCutoff || parsedRank) : 0,
      onboardedAt: Date.now(),
    };

    setSaving(true);
    try {
      await db.update(`users/${user.uid}`, payload);
      try { localStorage.setItem(`eamcet_onboarded_${user.uid}`, "1"); } catch (_) {}
      if (onGoalUpdated) await onGoalUpdated(payload);
    } catch (e) {
      console.error("[Onboarding] Save failed:", e);
      setSaving(false);
      setError("Could not save your preferences. Please check your connection and try again.");
      return;
    }

    if (choice === "tg") goToApp("/dashboard");
    else goToApp("/coming-soon");
  };

  if (!user || checking) return null;

  const parsedTargetRank = Math.max(1, Number(String(targetRank).replace(/[^\d]/g, "")) || 5000);
  const targetMarks = estimateScoreForRank(parsedTargetRank);
  const targetPct = Math.round((targetMarks / 160) * 100);
  const showResults = dropdownOpen && collegeSearch.trim().length > 0;

  return (
    <div className="ob-page">
      <style>{STYLES}</style>
      <div className="ob-glow ob-glow-1" />
      <div className="ob-glow ob-glow-2" />
      <div className="ob-grid" />

      <div className="ob-wrap">
        <div className="ob-top">
          <div className="ob-brand">
            <img src="/logo-white.png" alt="EAMCET Pro" />
            <span>EAMCET<b>PRO</b></span>
          </div>

          <div className="ob-steps">
            <button
              type="button"
              className={`ob-step-pill ${step === 1 ? "active" : "done"}`}
              onClick={() => step > 1 && setStep(1)}
              style={{ border: step > 1 ? undefined : undefined, cursor: step > 1 ? "pointer" : "default" }}
            >
              {step > 1 ? <CheckCircle2 size={13} /> : <Sparkles size={13} />} 1 · Exam Track
            </button>
            <div className="ob-step-line">
              <i style={{ width: step === 2 ? "100%" : "0%" }} />
            </div>
            <span className={`ob-step-pill ${step === 2 ? "active" : ""}`}>
              <Trophy size={13} /> 2 · Dream Goal
            </span>
          </div>

          {step === 1 ? (
            <>
              <h1 className="ob-title">Which exam are you <span>preparing for?</span></h1>
              <p className="ob-sub">
                A 20-second setup shown once after sign-up — we&apos;ll lock in your mock papers, cutoffs, and live rank goal.
              </p>
            </>
          ) : (
            <>
              <h1 className="ob-title">Set your <span>dream college</span></h1>
              <p className="ob-sub">
                Pick your target seat for{" "}
                <strong style={{ color: choice === "tg" ? "#c8f751" : "#7dd3fc" }}>
                  {choice === "tg" ? "Telangana EAMCET" : "AP EAMCET"}
                </strong>{" "}
                so your Dashboard &amp; Progress push you toward it every day.
              </p>
            </>
          )}
        </div>

        {step === 1 ? (
          <div className="ob-cards">
            <div
              className={`ob-card ${choice === "tg" ? "selected" : ""}`}
              onClick={() => selectExam("tg")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && selectExam("tg")}
            >
              <div className="ob-card-art">
                <div>
                  <span className="ob-flag">TS · LIVE</span>
                  <h3>Telangana EAMCET</h3>
                </div>
                <img className="ob-art-img" src="/mascots/onboarding-tg.png" alt="Eamy holding Charminar for Telangana EAMCET" />
              </div>
              <p>TS EAMCET / EAPCET — full-length PYQ mocks, 2024 cutoffs, and 177 colleges mapped.</p>
              <ul className="ob-list">
                <li><CheckCircle2 size={14} /> 27+ official engineering shifts</li>
                <li><CheckCircle2 size={14} /> Exact category college predictor + PDF</li>
                <li><CheckCircle2 size={14} /> Study planner, videos &amp; PDF library</li>
              </ul>
              <div className="ob-cta">
                Continue with Telangana <ArrowRight size={15} />
              </div>
            </div>

            <div
              className={`ob-card ap ${choice === "ap" ? "selected" : ""}`}
              onClick={() => selectExam("ap")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && selectExam("ap")}
            >
              <div className="ob-card-art">
                <div>
                  <span className="ob-flag">AP · SOON</span>
                  <h3>AP EAMCET</h3>
                </div>
                <img className="ob-art-img" src="/mascots/onboarding-ap.png" alt="Eamy representing Andhra Pradesh EAMCET" />
              </div>
              <p>Andhra Pradesh EAMCET / EAPCET — mock shifts and cutoff data launching soon.</p>
              <ul className="ob-list">
                <li><CheckCircle2 size={14} /> Mock tests in progress</li>
                <li><CheckCircle2 size={14} /> Cutoff data being mapped</li>
                <li><CheckCircle2 size={14} /> Early access notification</li>
              </ul>
              <div className="ob-cta">
                Continue with Andhra Pradesh <ArrowRight size={15} />
              </div>
            </div>
          </div>
        ) : (
          <div className="ob-step2-grid">
            {/* Left Form Panel */}
            <div className="ob-panel">
              <div>
                <div className="ob-section-lbl"><Calendar size={14} /> Exam Year</div>
                <div className="ob-year-row">
                  {EXAM_YEARS.map((y) => (
                    <button
                      key={y}
                      type="button"
                      className={`ob-choice-btn ob-num ${examYear === y ? "active" : ""}`}
                      onClick={() => setExamYear(y)}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="ob-section-lbl"><GraduationCap size={14} /> Current Stage</div>
                <div className="ob-class-row">
                  {CLASS_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`ob-class-btn ${currentClass === c.id ? "active" : ""}`}
                      onClick={() => setCurrentClass(c.id)}
                    >
                      <b>{c.label}</b>
                      <span>{c.note}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Search-Only Top 4 Target College Picker */}
              <div>
                <div className="ob-section-lbl"><Building2 size={14} /> Target Dream College</div>
                <div className="ob-search-wrap" ref={searchWrapRef}>
                  <div className="ob-college-search">
                    <Search size={15} color="#7f7f7f" style={{ flexShrink: 0 }} />
                    <input
                      placeholder="Type to search 177 colleges (e.g. JNTUH, CBIT, VNR)…"
                      value={collegeSearch}
                      onFocus={() => setDropdownOpen(true)}
                      onChange={(e) => {
                        setCollegeSearch(e.target.value);
                        setDropdownOpen(true);
                      }}
                    />
                    {collegesLoading && <Loader2 size={14} color="#c8f751" style={{ animation: "obSpin 1s linear infinite", flexShrink: 0 }} />}
                    {collegeSearch && (
                      <button
                        type="button"
                        onClick={() => setCollegeSearch("")}
                        style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 0, display: "flex" }}
                        aria-label="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {/* Dropdown appears ONLY while user is searching — capped at Top 4 */}
                  {showResults && (
                    <div className="ob-results-pop">
                      <div className="ob-results-head">
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#7f7f7f" }}>
                          Top {topSearchMatches.length} {topSearchMatches.length === 1 ? "match" : "matches"}
                        </span>
                        <div className="ob-type-pills">
                          {["All", "Govt", "Private"].map((t) => (
                            <button
                              key={t}
                              type="button"
                              className={`ob-type-pill ${collegeTypeFilter === t ? "active" : ""}`}
                              onClick={() => setCollegeTypeFilter(t)}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      {collegesLoading ? (
                        <div style={{ padding: 16, textAlign: "center", fontSize: 12.5, color: "#8c8c8c" }}>
                          Loading colleges…
                        </div>
                      ) : topSearchMatches.length === 0 ? (
                        <div style={{ padding: 16, textAlign: "center", fontSize: 12.5, color: "#8c8c8c" }}>
                          No matches for &ldquo;{collegeSearch}&rdquo;. Try another keyword or city.
                        </div>
                      ) : (
                        topSearchMatches.map(({ col, bestCutoff }) => (
                          <button
                            key={col.name}
                            type="button"
                            className="ob-college-item"
                            onClick={() => pickCollege(col)}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#f4f4f4", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {col.name}
                              </div>
                              <div style={{ fontSize: 11, color: "#7f7f7f", marginTop: 2 }}>
                                {col.place || "TS"} · {col.type || "College"}
                              </div>
                            </div>
                            {bestCutoff < 999999 && (
                              <span className="ob-num" style={{ fontSize: 11, fontWeight: 700, color: "#c8f751", flexShrink: 0 }}>
                                ~{bestCutoff.toLocaleString("en-IN")}
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {!selectedCollege && !collegeSearch && (
                  <div style={{ fontSize: 11.5, color: "#6f6f6f", marginTop: 7 }}>
                    Optional — search above to lock your dream college &amp; branch cutoff.
                  </div>
                )}

                {selectedCollege && (
                  <div className="ob-selected-college">
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: "#c8f751", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 3 }}>
                          Selected Dream College
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 800, color: "#fff", lineHeight: 1.3 }}>
                          {selectedCollege.name}
                        </div>
                        <div style={{ fontSize: 11, color: "#9a9a9a", marginTop: 2 }}>
                          {selectedCollege.place || "Telangana"} · {selectedCollege.type || "Engineering"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setSelectedCollege(null); setSelectedBranch(""); }}
                        style={{
                          background: "rgba(255,255,255,0.06)", border: "1px solid #2e2e2e",
                          color: "#bbb", borderRadius: 8, padding: 5, cursor: "pointer", display: "flex", flexShrink: 0,
                        }}
                        aria-label="Remove selected college"
                        title="Remove college"
                      >
                        <X size={13} />
                      </button>
                    </div>

                    {selectedCollegeBranches.length > 0 && (
                      <div className="ob-branch-row">
                        {selectedCollegeBranches.slice(0, 10).map((b) => (
                          <button
                            key={b.code}
                            type="button"
                            className={`ob-branch-chip ob-num ${selectedBranch === b.code ? "active" : ""}`}
                            onClick={() => {
                              setSelectedBranch(b.code);
                              if (b.cutoff) setTargetRank(String(b.cutoff));
                            }}
                          >
                            {b.code}{b.cutoff ? ` · ${b.cutoff >= 1000 ? `${Math.round(b.cutoff / 1000)}k` : b.cutoff}` : ""}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="ob-section-lbl"><Trophy size={14} /> Target State Rank</div>
                <div className="ob-rank-pills">
                  {RANK_PRESETS.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      className={`ob-rank-pill ob-num ${Number(targetRank) === r.value ? "active" : ""}`}
                      onClick={() => { setTargetRank(String(r.value)); setError(""); }}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="300000"
                  placeholder="Type exact target rank (e.g. 2500)"
                  className="ob-rank-input"
                  value={targetRank}
                  onChange={(e) => { setTargetRank(e.target.value); setError(""); }}
                />
              </div>

              {error && (
                <div style={{ background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.35)", color: "#fca5a5", borderRadius: 10, padding: "10px 12px", fontSize: 12.5, fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <div className="ob-actions">
                <button type="button" className="ob-btn-ghost" onClick={() => setStep(1)}>
                  <ArrowLeft size={15} /> Back
                </button>
                <button type="button" className="ob-btn-primary" disabled={saving} onClick={finishOnboarding}>
                  {saving ? (
                    <><Loader2 size={16} style={{ animation: "obSpin 1s linear infinite" }} /> Saving…</>
                  ) : (
                    <>Lock My Goal &amp; Start <ArrowRight size={16} /></>
                  )}
                </button>
              </div>
            </div>

            {/* Right Live Goal Preview Card */}
            <aside className="ob-preview">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 10.5, fontWeight: 800, color: "#c8f751", textTransform: "uppercase", letterSpacing: "0.09em" }}>
                  <Flame size={13} /> Live Goal Blueprint
                </span>
                <span className="ob-num" style={{ fontSize: 11, fontWeight: 700, color: "#a3a3a3", background: "rgba(255,255,255,0.06)", padding: "3px 9px", borderRadius: 99 }}>
                  {examYear} · {currentClass === "drop" ? "Dropper" : currentClass}
                </span>
              </div>

              <div>
                <div style={{ fontSize: 11, color: "#8c8c8c", marginBottom: 4 }}>Target Seat</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#f6f6f6", lineHeight: 1.25 }}>
                  {selectedCollege ? shortenCollegeName(selectedCollege.name) : `State Rank #${parsedTargetRank.toLocaleString("en-IN")}`}
                </div>
                <div style={{ fontSize: 12, color: "#9a9a9a", marginTop: 4 }}>
                  {selectedCollege
                    ? `${selectedBranch || "Any Branch"} · ${selectedCollege.place || "TS"}`
                    : `${choice === "tg" ? "Telangana EAMCET" : "AP EAMCET"} Engineering`}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div className="ob-stat-box">
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase" }}>Target Rank</div>
                  <div className="ob-num" style={{ fontSize: 22, fontWeight: 800, color: "#c8f751", marginTop: 3 }}>
                    #{parsedTargetRank.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="ob-stat-box">
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase" }}>Marks Needed</div>
                  <div className="ob-num" style={{ fontSize: 22, fontWeight: 800, color: "#7dd3fc", marginTop: 3 }}>
                    ~{targetMarks}<span style={{ fontSize: 12, color: "#777" }}>/160</span>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#9a9a9a", marginBottom: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#d4d4d4", fontWeight: 700 }}>
                    <Target size={12} color="#c8f751" /> Required Accuracy
                  </span>
                  <span className="ob-num" style={{ color: "#c8f751", fontWeight: 800 }}>{targetPct}%</span>
                </div>
                <div style={{ height: 7, background: "#232323", borderRadius: 99, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${targetPct}%`, background: "linear-gradient(90deg, #a3e635, #c8f751)", borderRadius: 99, transition: "width 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }} />
                </div>
              </div>

              <div className="ob-preview-mascot" style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4, paddingTop: 12, borderTop: "1px solid #242424" }}>
                <img
                  src={choice === "tg" ? "/mascots/onboarding-tg.png" : "/mascots/onboarding-ap.png"}
                  alt="Eamy cheering for your goal"
                  style={{ height: 68, width: "auto", objectFit: "contain", flexShrink: 0 }}
                />
                <div style={{ fontSize: 12, color: "#a3a3a3", lineHeight: 1.5 }}>
                  Your Dashboard &amp; Progress page will track this exact cutoff and push you closer after every mock test.
                </div>
              </div>
            </aside>
          </div>
        )}

        <p className="ob-foot">
          <MapPin size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
          You can update your goal anytime from your Dashboard.
        </p>
      </div>
    </div>
  );
}
