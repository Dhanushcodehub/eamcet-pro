import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/firebase.js";
import { goToApp } from "../lib/utils.js";
import { estimateScoreForRank, getCollegeBranchCutoff } from "../lib/goalTarget.js";
import {
  ArrowRight, ArrowLeft, MapPin, Sparkles, CheckCircle2,
  Calendar, GraduationCap, Trophy, Loader2, Search, X, Building2, Target,
} from "lucide-react";

const EXAM_YEARS = ["2026", "2027", "2028"];
const CLASS_OPTIONS = [
  { id: "11th", label: "11th Class", note: "Building strong foundations" },
  { id: "12th", label: "12th Class", note: "Boards + EAMCET together" },
  { id: "drop", label: "Drop Year", note: "Full-time rank push" },
];
const RANK_PRESETS = [
  { value: 1000, label: "Under 1,000" },
  { value: 5000, label: "Under 5,000" },
  { value: 10000, label: "Under 10,000" },
  { value: 25000, label: "Under 25,000" },
  { value: 50000, label: "Under 50,000" },
];

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Anton&family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .ob-page { min-height: 100vh; min-height: 100dvh; background: #0a0a0a; color: #f5f5f5; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; display: flex; align-items: center; justify-content: center; padding: 28px 18px; position: relative; overflow-x: hidden; }
  .ob-page * { box-sizing: border-box; }
  .ob-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .ob-glow { position: absolute; border-radius: 50%; filter: blur(90px); pointer-events: none; }
  .ob-glow-1 { width: 520px; height: 520px; background: rgba(200,247,81,.15); top: -180px; left: -160px; }
  .ob-glow-2 { width: 460px; height: 460px; background: rgba(125,211,252,.10); bottom: -200px; right: -140px; }
  .ob-grid { position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(rgba(255,255,255,.024) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.024) 1px, transparent 1px); background-size: 44px 44px; mask-image: radial-gradient(ellipse at center, black 30%, transparent 78%); }
  .ob-wrap { position: relative; z-index: 2; width: 100%; max-width: 920px; text-align: center; }
  .ob-brand { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 18px; }
  .ob-brand img { height: 24px; width: auto; display: block; }
  .ob-brand span { font-family: 'Anton', sans-serif; font-size: 24px; line-height: 1; letter-spacing: 0.03em; color: #fff; text-transform: uppercase; }
  .ob-brand span b { color: #c8f751; font-weight: 400; }
  .ob-steps { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 20px; }
  .ob-step-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 99px; font-size: 11.5px; font-weight: 700; border: 1px solid #262626; background: #141414; color: #7a7a7a; }
  .ob-step-pill.active { border-color: rgba(200,247,81,.45); background: rgba(200,247,81,.1); color: #c8f751; }
  .ob-step-pill.done { border-color: rgba(74,222,128,.35); background: rgba(74,222,128,.1); color: #4ade80; }
  .ob-title { font-size: clamp(26px, 4vw, 42px); font-weight: 800; letter-spacing: -0.03em; margin: 0 0 10px; color: #f5f5f5; line-height: 1.1; }
  .ob-title span { color: #c8f751; }
  .ob-sub { color: #9a9a9a; font-size: 15px; max-width: 560px; margin: 0 auto 30px; line-height: 1.6; }

  /* Step 1 cards */
  .ob-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .ob-card {
    position: relative; background: #141414; border: 1.5px solid #262626; border-radius: 24px;
    padding: 24px 22px; text-align: left; cursor: pointer; transition: all .2s ease; overflow: hidden;
    display: flex; flex-direction: column; gap: 10px;
  }
  .ob-card:hover { border-color: rgba(200,247,81,.55); transform: translateY(-3px); box-shadow: 0 20px 48px rgba(0,0,0,.5); }
  .ob-card.selected { border-color: #c8f751; background: linear-gradient(160deg, #1b2210 0%, #141414 70%); box-shadow: 0 0 0 3px rgba(200,247,81,.14); }
  .ob-card.ap:hover { border-color: rgba(125,211,252,.55); }
  .ob-card.ap.selected { border-color: #7dd3fc; background: linear-gradient(160deg, #101e26 0%, #141414 70%); box-shadow: 0 0 0 3px rgba(125,211,252,.14); }
  .ob-card-art { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 4px; }
  .ob-art-img { height: 138px; width: auto; max-width: 48%; object-fit: contain; display: block; flex-shrink: 0; filter: drop-shadow(0 12px 24px rgba(0,0,0,.45)); }
  .ob-flag { display: inline-flex; align-items: center; justify-content: center; padding: 6px 14px; border-radius: 10px; background: rgba(200,247,81,.12); border: 1px solid rgba(200,247,81,.3); color: #c8f751; font-weight: 800; font-size: 13px; }
  .ob-card.ap .ob-flag { background: rgba(125,211,252,.12); border-color: rgba(125,211,252,.3); color: #7dd3fc; }
  .ob-card h3 { margin: 0; font-size: 21px; font-weight: 800; color: #f5f5f5; }
  .ob-card p { margin: 0; color: #8c8c8c; font-size: 13.5px; line-height: 1.55; }
  .ob-list { list-style: none; padding: 0; margin: 4px 0 6px; display: flex; flex-direction: column; gap: 7px; }
  .ob-list li { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #d4d4d4; }
  .ob-list li svg { color: #c8f751; flex-shrink: 0; }
  .ob-card.ap .ob-list li svg { color: #7dd3fc; }
  .ob-cta { margin-top: auto; display: inline-flex; align-items: center; gap: 7px; font-weight: 800; font-size: 13.5px; color: #c8f751; padding-top: 6px; }
  .ob-card.ap .ob-cta { color: #7dd3fc; }

  /* Step 2 panel */
  @keyframes obReveal { from { opacity: 0; transform: translateY(14px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes obPop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .ob-panel { background: #141414; border: 1px solid #262626; border-radius: 24px; padding: 28px; text-align: left; display: grid; gap: 22px; max-width: 720px; margin: 0 auto; box-shadow: 0 28px 60px rgba(0,0,0,.5); animation: obReveal 0.36s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .ob-cards { animation: obReveal 0.36s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .ob-section-lbl { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 800; color: #cfcfcf; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }
  .ob-section-lbl svg { color: #c8f751; }
  .ob-year-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .ob-choice-btn { padding: 14px 12px; border-radius: 14px; border: 1.5px solid #2a2a2a; background: #0f0f0f; color: #d4d4d4; font-family: inherit; font-size: 14px; font-weight: 700; cursor: pointer; transition: all .15s; text-align: center; }
  .ob-choice-btn:hover { border-color: #444; color: #fff; }
  .ob-choice-btn.active { border-color: #c8f751; background: rgba(200,247,81,.12); color: #c8f751; }
  .ob-class-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .ob-class-btn { padding: 14px; border-radius: 14px; border: 1.5px solid #2a2a2a; background: #0f0f0f; color: #f4f4f4; font-family: inherit; cursor: pointer; transition: all .15s; text-align: left; }
  .ob-class-btn:hover { border-color: #444; }
  .ob-class-btn.active { border-color: #c8f751; background: rgba(200,247,81,.1); }
  .ob-class-btn b { display: block; font-size: 14px; font-weight: 800; }
  .ob-class-btn span { display: block; font-size: 11.5px; color: #8c8c8c; margin-top: 3px; }
  .ob-class-btn.active b { color: #c8f751; }
  .ob-rank-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .ob-rank-pill { padding: 8px 13px; border-radius: 99px; border: 1px solid #2c2c2c; background: #0f0f0f; color: #b5b5b5; font-size: 12.5px; font-weight: 700; cursor: pointer; transition: all .15s; }
  .ob-rank-pill:hover { border-color: #555; color: #fff; }
  .ob-rank-pill.active { background: #c8f751; border-color: #c8f751; color: #0b0b0b; }
  .ob-rank-input { width: 100%; padding: 12px 14px; border-radius: 12px; border: 1.5px solid #2a2a2a; background: #0c0c0c; color: #f4f4f4; font-family: 'Outfit', sans-serif; font-size: 18px; font-weight: 700; outline: none; }
  .ob-rank-input:focus { border-color: #c8f751; }
  .ob-college-search { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 12px; border: 1.5px solid #2a2a2a; background: #0c0c0c; }
  .ob-college-search:focus-within { border-color: #c8f751; }
  .ob-college-search input { flex: 1; background: transparent; border: none; outline: none; color: #f4f4f4; font-family: inherit; font-size: 13.5px; min-width: 0; }
  .ob-type-pills { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
  .ob-type-pill { padding: 5px 11px; border-radius: 99px; border: 1px solid #2a2a2a; background: #0f0f0f; color: #9a9a9a; font-size: 11.5px; font-weight: 700; cursor: pointer; font-family: inherit; }
  .ob-type-pill.active { background: #c8f751; color: #0b0b0b; border-color: #c8f751; }
  .ob-college-list-wrap { position: relative; margin-top: 10px; border: 1px solid #262626; border-radius: 14px; background: #0d0d0d; overflow: hidden; }
  .ob-college-list-wrap::after { content: ''; position: absolute; left: 0; right: 10px; bottom: 0; height: 28px; background: linear-gradient(to bottom, transparent, #0d0d0d); pointer-events: none; }
  .ob-college-list { max-height: 248px; overflow-y: auto; scroll-behavior: smooth; display: flex; flex-direction: column; padding: 4px 0 18px; scrollbar-width: thin; scrollbar-color: #343434 #0d0d0d; }
  .ob-college-list::-webkit-scrollbar { width: 6px; }
  .ob-college-list::-webkit-scrollbar-track { background: #0d0d0d; }
  .ob-college-list::-webkit-scrollbar-thumb { background: #343434; border-radius: 99px; border: 1px solid #0d0d0d; }
  .ob-college-list::-webkit-scrollbar-thumb:hover { background: #c8f751; }
  .ob-college-item { padding: 11px 14px; text-align: left; background: transparent; border: none; border-bottom: 1px solid #181818; color: #e5e5e5; cursor: pointer; font-family: inherit; display: flex; align-items: center; justify-content: space-between; gap: 10px; transition: background 0.16s ease, padding-left 0.16s ease; }
  .ob-college-item:last-child { border-bottom: none; }
  .ob-college-item:hover { background: #161616; padding-left: 18px; }
  .ob-college-item.selected { background: rgba(200,247,81,0.1); border-left: 3px solid #c8f751; padding-left: 13px; }
  .ob-selected-college { margin-top: 10px; padding: 13px 14px; border-radius: 14px; background: linear-gradient(150deg, #192110, #121212); border: 1px solid rgba(200,247,81,0.38); animation: obPop 0.25s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .ob-branch-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .ob-branch-chip { padding: 5px 10px; border-radius: 99px; border: 1px solid #2e2e2e; background: #141414; color: #d4d4d4; font-size: 11.5px; font-weight: 700; cursor: pointer; font-family: inherit; }
  .ob-branch-chip.active { background: #c8f751; color: #0b0b0b; border-color: #c8f751; }
  .ob-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 6px; border-top: 1px solid #222; flex-wrap: wrap; }
  .ob-btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 13px 26px; border-radius: 12px; border: none; background: #c8f751; color: #0b0b0b; font-family: inherit; font-size: 14.5px; font-weight: 800; cursor: pointer; transition: all .16s; }
  .ob-btn-primary:hover:not(:disabled) { background: #daff74; transform: translateY(-1px); }
  .ob-btn-primary:disabled { opacity: .6; cursor: wait; }
  .ob-btn-ghost { display: inline-flex; align-items: center; gap: 6px; padding: 11px 16px; border-radius: 12px; border: 1px solid #2c2c2c; background: #191919; color: #cfcfcf; font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
  .ob-btn-ghost:hover { border-color: #444; color: #fff; }
  .ob-foot { margin-top: 22px; color: #6f6f6f; font-size: 12px; }
  @keyframes obSpin { to { transform: rotate(360deg); } }
  @media (max-width: 680px) {
    .ob-cards { grid-template-columns: 1fr; }
    .ob-class-row { grid-template-columns: 1fr; }
    .ob-panel { padding: 20px 16px; }
    .ob-art-img { height: 118px; }
    .ob-actions { flex-direction: column-reverse; }
    .ob-btn-primary, .ob-btn-ghost { width: 100%; justify-content: center; }
  }
`;

export default function OnboardingPage({ user, onGoalUpdated }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = Exam track | 2 = Year / Class / Target College / Rank
  const [choice, setChoice] = useState("tg");
  const [examYear, setExamYear] = useState("2026");
  const [currentClass, setCurrentClass] = useState("12th");
  const [targetRank, setTargetRank] = useState("5000");

  // Target College & Branch (from the 177-college predictor dataset)
  const [collegesData, setCollegesData] = useState([]);
  const [collegesLoading, setCollegesLoading] = useState(false);
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeTypeFilter, setCollegeTypeFilter] = useState("All");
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
        // Pre-fill existing values when switching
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

  // Lazy-load the 177-college list only when user opens Step 2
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

  const filteredColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    return collegesData
      .filter((c) => (collegeTypeFilter === "All" ? true : String(c.type || "").toLowerCase() === collegeTypeFilter.toLowerCase()))
      .filter((c) => !q || `${c.name} ${c.place || ""}`.toLowerCase().includes(q))
      .slice(0, 40);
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
    if (defaultBranch?.cutoff) {
      setTargetRank(String(defaultBranch.cutoff));
    }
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
      // Mark locally ONLY after Firestore write succeeds so onboarding data is guaranteed in DB.
      try { localStorage.setItem(`eamcet_onboarded_${user.uid}`, "1"); } catch (_) {}
      if (onGoalUpdated) await onGoalUpdated(payload);
    } catch (e) {
      console.error("[Onboarding] Save failed:", e);
      setSaving(false);
      setError("Could not save your preferences to the database. Please check your connection and try again.");
      return;
    }

    if (choice === "tg") goToApp("/dashboard");
    else goToApp("/coming-soon");
  };

  if (!user || checking) return null;

  return (
    <div className="ob-page">
      <style>{STYLES}</style>
      <div className="ob-glow ob-glow-1" />
      <div className="ob-glow ob-glow-2" />
      <div className="ob-grid" />

      <div className="ob-wrap">
        <div className="ob-brand">
          <img src="/logo-white.png" alt="EAMCET Pro" />
          <span>EAMCET<b>PRO</b></span>
        </div>

        <div className="ob-steps">
          <span className={`ob-step-pill ${step === 1 ? "active" : "done"}`}>
            {step > 1 ? <CheckCircle2 size={13} /> : <Sparkles size={13} />} 1 · Exam Track
          </span>
          <span style={{ width: 22, height: 1, background: "#2a2a2a" }} />
          <span className={`ob-step-pill ${step === 2 ? "active" : ""}`}>
            <Trophy size={13} /> 2 · Your Goal
          </span>
        </div>

        {step === 1 ? (
          <>
            <h1 className="ob-title">Which exam are you <span>preparing for?</span></h1>
            <p className="ob-sub">
              One quick setup — shown only once after sign-up — so we can tailor mock papers, cutoffs, and your rank roadmap.
            </p>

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
                    <h3 style={{ marginTop: 12 }}>Telangana EAMCET</h3>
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
                    <h3 style={{ marginTop: 12 }}>AP EAMCET</h3>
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
          </>
        ) : (
          <>
            <h1 className="ob-title">Personalize your <span>rank target</span></h1>
            <p className="ob-sub">
              Tell us where you are right now so we can shape your daily study targets for{" "}
              <strong style={{ color: choice === "tg" ? "#c8f751" : "#7dd3fc" }}>
                {choice === "tg" ? "Telangana EAMCET" : "AP EAMCET"}
              </strong>.
            </p>

            <div className="ob-panel">
              <div>
                <div className="ob-section-lbl"><Calendar size={14} /> Which year are you writing the exam?</div>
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
                <div className="ob-section-lbl"><GraduationCap size={14} /> Current class / stage</div>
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

              <div>
                <div className="ob-section-lbl"><Building2 size={14} /> Target Dream College (from 177 TS EAMCET colleges)</div>
                <div className="ob-college-search">
                  <Search size={15} color="#7f7f7f" />
                  <input
                    placeholder="Search college or city (e.g. JNTUH, CBIT, VNR, Hyderabad)…"
                    value={collegeSearch}
                    onChange={(e) => setCollegeSearch(e.target.value)}
                  />
                  {collegeSearch && (
                    <button type="button" onClick={() => setCollegeSearch("")} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 0, display: "flex" }} aria-label="Clear search">
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="ob-type-pills">
                  {["All", "Govt", "Private"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`ob-type-pill ${collegeTypeFilter === t ? "active" : ""}`}
                      onClick={() => setCollegeTypeFilter(t)}
                    >
                      {t === "All" ? `All (${collegesData.length || 177})` : t}
                    </button>
                  ))}
                  {selectedCollege && (
                    <button
                      type="button"
                      className="ob-type-pill"
                      style={{ marginLeft: "auto", color: "#f87171", borderColor: "rgba(248,113,113,0.3)" }}
                      onClick={() => { setSelectedCollege(null); setSelectedBranch(""); }}
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                {selectedCollege && (
                  <div className="ob-selected-college">
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 800, color: "#c8f751", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 3 }}>
                          Selected Dream College
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", lineHeight: 1.3 }}>{selectedCollege.name}</div>
                        <div style={{ fontSize: 11.5, color: "#9a9a9a", marginTop: 2 }}>
                          {selectedCollege.place || "Telangana"} · {selectedCollege.type || "Engineering"}
                        </div>
                      </div>
                      {selectedBranchCutoff && (
                        <div style={{ textAlign: "right" }}>
                          <div className="ob-num" style={{ fontSize: 12.5, fontWeight: 800, color: "#c8f751" }}>
                            Cutoff ~{selectedBranchCutoff.toLocaleString("en-IN")}
                          </div>
                          <div className="ob-num" style={{ fontSize: 11, color: "#a3a3a3", marginTop: 2 }}>
                            Need ~{estimateScoreForRank(selectedBranchCutoff)}/160 marks
                          </div>
                        </div>
                      )}
                    </div>

                    {selectedCollegeBranches.length > 0 && (
                      <div style={{ marginTop: 10 }}>
                        <div style={{ fontSize: 10.5, fontWeight: 700, color: "#8c8c8c", marginBottom: 5 }}>Pick target branch:</div>
                        <div className="ob-branch-row">
                          {selectedCollegeBranches.slice(0, 12).map((b) => (
                            <button
                              key={b.code}
                              type="button"
                              className={`ob-branch-chip ob-num ${selectedBranch === b.code ? "active" : ""}`}
                              onClick={() => {
                                setSelectedBranch(b.code);
                                if (b.cutoff) setTargetRank(String(b.cutoff));
                              }}
                            >
                              {b.code}{b.cutoff ? ` (${Math.round(b.cutoff / 1000) || "<1"}k)` : ""}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="ob-college-list-wrap">
                  <div className="ob-college-list">
                  {collegesLoading ? (
                    <div style={{ padding: 18, textAlign: "center", fontSize: 12.5, color: "#8c8c8c", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                      <Loader2 size={14} style={{ animation: "obSpin 1s linear infinite" }} /> Loading 177 colleges…
                    </div>
                  ) : filteredColleges.length === 0 ? (
                    <div style={{ padding: 18, textAlign: "center", fontSize: 12.5, color: "#8c8c8c" }}>
                      No colleges match &ldquo;{collegeSearch}&rdquo;. Try another name or city.
                    </div>
                  ) : (
                    filteredColleges.map((col) => {
                      const isSel = selectedCollege?.name === col.name;
                      const bestCutoff = Object.values(col.branches || {})
                        .map((m) => getCollegeBranchCutoff(m))
                        .filter(Boolean)
                        .sort((a, b) => a - b)[0];
                      return (
                        <button
                          key={col.name}
                          type="button"
                          className={`ob-college-item ${isSel ? "selected" : ""}`}
                          onClick={() => pickCollege(col)}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: isSel ? 800 : 600, color: isSel ? "#c8f751" : "#f0f0f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {col.name}
                            </div>
                            <div style={{ fontSize: 11, color: "#7f7f7f", marginTop: 2 }}>
                              {col.place || "TS"} · {col.type || "College"}
                            </div>
                          </div>
                          {bestCutoff && (
                            <span className="ob-num" style={{ fontSize: 11, fontWeight: 700, color: isSel ? "#c8f751" : "#9a9a9a", flexShrink: 0 }}>
                              ~{bestCutoff.toLocaleString("en-IN")}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                  </div>
                </div>
                {!collegesLoading && collegesData.length > 40 && !collegeSearch && (
                  <div style={{ fontSize: 11, color: "#6f6f6f", marginTop: 5 }}>
                    Showing first 40 of {collegesData.length} colleges — search above to find any college instantly.
                  </div>
                )}
              </div>

              <div>
                <div className="ob-section-lbl"><Trophy size={14} /> What is your target state rank?</div>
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
                  placeholder="Or type your exact target rank (e.g. 2500)"
                  className="ob-rank-input"
                  value={targetRank}
                  onChange={(e) => { setTargetRank(e.target.value); setError(""); }}
                />
                {Number(targetRank) > 0 && (
                  <div className="ob-num" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 12, color: "#c8f751", fontWeight: 700 }}>
                    <Target size={13} /> Aim for ~{estimateScoreForRank(Number(targetRank))}/160 marks in mock tests
                  </div>
                )}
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
                  {saving ? <><Loader2 size={16} style={{ animation: "obSpin 1s linear infinite" }} /> Saving…</> : <>Finish &amp; Start Preparing <ArrowRight size={16} /></>}
                </button>
              </div>
            </div>
          </>
        )}

        <p className="ob-foot">
          <MapPin size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
          Shown only once on your first sign-up.
        </p>
      </div>
    </div>
  );
}
