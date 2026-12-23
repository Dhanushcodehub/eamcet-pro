import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/firebase.js";
import { goToApp } from "../lib/utils.js";
import {
  ArrowRight, ArrowLeft, MapPin, Sparkles, CheckCircle2,
  Calendar, GraduationCap, Trophy, Loader2,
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
  .ob-panel { background: #141414; border: 1px solid #262626; border-radius: 24px; padding: 28px; text-align: left; display: grid; gap: 24px; max-width: 720px; margin: 0 auto; box-shadow: 0 28px 60px rgba(0,0,0,.5); }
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

export default function OnboardingPage({ user }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = Exam track | 2 = Year / Class / Target Rank
  const [choice, setChoice] = useState("tg");
  const [examYear, setExamYear] = useState("2026");
  const [currentClass, setCurrentClass] = useState("12th");
  const [targetRank, setTargetRank] = useState("5000");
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
      } catch (_) {}
      setChecking(false);
    })();
  }, [user, navigate]);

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

    setSaving(true);
    try {
      await db.update(`users/${user.uid}`, {
        onboardingChoice: choice,
        onboardingCompleted: true,
        examTarget: choice === "tg" ? "Telangana EAMCET" : "AP EAMCET",
        examYear: String(examYear),
        currentClass: String(currentClass),
        targetRank: parsedRank,
        onboardedAt: Date.now(),
      });
      // Mark locally ONLY after Firestore write succeeds so onboarding data is guaranteed in DB.
      try { localStorage.setItem(`eamcet_onboarded_${user.uid}`, "1"); } catch (_) {}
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
