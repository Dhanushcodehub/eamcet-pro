import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/firebase.js";
import { goToApp } from "../lib/utils.js";
import { MascotSticker, MascotStyles } from "../components/MascotSticker.jsx";
import { ArrowRight, MapPin, Sparkles, CheckCircle2 } from "lucide-react";

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap');
  .ob-page { min-height: 100vh; min-height: 100dvh; background: #0a0a0a; color: #f5f5f5; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; display: flex; align-items: center; justify-content: center; padding: 32px 20px; position: relative; overflow: hidden; }
  .ob-page * { box-sizing: border-box; }
  .ob-glow { position: absolute; border-radius: 50%; filter: blur(90px); pointer-events: none; }
  .ob-glow-1 { width: 520px; height: 520px; background: rgba(200,247,81,.16); top: -180px; left: -160px; }
  .ob-glow-2 { width: 460px; height: 460px; background: rgba(125,211,252,.10); bottom: -200px; right: -140px; }
  .ob-grid { position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px); background-size: 44px 44px; mask-image: radial-gradient(ellipse at center, black 30%, transparent 78%); }
  .ob-wrap { position: relative; z-index: 2; width: 100%; max-width: 920px; text-align: center; }
  .ob-badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(200,247,81,.1); border: 1px solid rgba(200,247,81,.28); color: #c8f751; font-weight: 700; font-size: 12.5px; padding: 6px 14px; border-radius: 99px; margin-bottom: 18px; }
  .ob-title { font-size: clamp(28px, 4vw, 44px); font-weight: 800; letter-spacing: -0.03em; margin: 0 0 12px; color: #f5f5f5; }
  .ob-title span { color: #c8f751; }
  .ob-sub { color: #9a9a9a; font-size: 16px; max-width: 560px; margin: 0 auto 36px; line-height: 1.6; }
  .ob-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  @media (max-width: 640px) { .ob-cards { grid-template-columns: 1fr; } }
  .ob-card { position: relative; background: #141414; border: 1px solid #262626; border-radius: 24px; padding: 28px 24px; text-align: left; cursor: pointer; transition: all .2s ease; overflow: hidden; }
  .ob-card:hover { border-color: rgba(200,247,81,.45); transform: translateY(-4px); box-shadow: 0 20px 50px rgba(0,0,0,.5), 0 0 40px rgba(200,247,81,.08); }
  .ob-card.ap:hover { border-color: rgba(125,211,252,.45); box-shadow: 0 20px 50px rgba(0,0,0,.5), 0 0 40px rgba(125,211,252,.08); }
  .ob-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
  .ob-flag { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; background: rgba(200,247,81,.1); border: 1px solid rgba(200,247,81,.25); color: #c8f751; font-weight: 800; font-size: 13px; font-family: 'Space Grotesk',sans-serif; }
  .ob-card.ap .ob-flag { background: rgba(125,211,252,.1); border-color: rgba(125,211,252,.25); color: #7dd3fc; }
  .ob-card h3 { margin: 0 0 6px; font-size: 20px; font-weight: 800; color: #f5f5f5; }
  .ob-card p { margin: 0 0 16px; color: #8c8c8c; font-size: 14px; line-height: 1.6; }
  .ob-list { list-style: none; padding: 0; margin: 0 0 18px; display: flex; flex-direction: column; gap: 8px; }
  .ob-list li { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #d4d4d4; }
  .ob-list li svg { color: #c8f751; flex-shrink: 0; }
  .ob-card.ap .ob-list li svg { color: #7dd3fc; }
  .ob-cta { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; font-size: 14px; color: #c8f751; }
  .ob-card.ap .ob-cta { color: #7dd3fc; }
  .ob-foot { margin-top: 28px; color: #6f6f6f; font-size: 12.5px; }
  .ob-spin { animation: obSpin .8s linear infinite; }
  @keyframes obSpin { to { transform: rotate(360deg); } }
`;

export default function OnboardingPage({ user }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(null); // 'tg' | 'ap' | null

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    // If already onboarded, bounce to the right place.
    (async () => {
      try {
        const profile = await db.get(`users/${user.uid}`);
        if (profile?.onboardingChoice === "tg") goToApp("/dashboard");
        else if (profile?.onboardingChoice === "ap") goToApp("/coming-soon");
      } catch (_) {}
    })();
  }, [user, navigate]);

  const choose = async (choice) => {
    if (!user || saving) return;
    setSaving(choice);
    try {
      await db.update(`users/${user.uid}`, {
        onboardingChoice: choice,
        examTarget: choice === "tg" ? "Telangana EAMCET" : "AP EAMCET",
        onboardedAt: Date.now(),
      });
    } catch (_) {}
    if (choice === "tg") goToApp("/dashboard");
    else goToApp("/coming-soon");
  };

  if (!user) return null;

  return (
    <div className="ob-page">
      <MascotStyles />
      <style>{STYLES}</style>
      <div className="ob-glow ob-glow-1" />
      <div className="ob-glow ob-glow-2" />
      <div className="ob-grid" />

      <div className="ob-wrap">
        <div className="ob-badge"><Sparkles size={14} /> Welcome to EAMCET Pro</div>
        <h1 className="ob-title">Which exam are you <span>preparing for?</span></h1>
        <p className="ob-sub">Pick your target exam so we can tailor papers, cutoffs and the college predictor to you.</p>

        <div className="ob-cards">
          <div className="ob-card" onClick={() => choose("tg")} role="button" tabIndex={0}>
            <div className="ob-card-top">
              <div className="ob-flag">TG</div>
              <MascotSticker name="hero" size={64} alt="Eamy" />
            </div>
            <h3>Telangana EAMCET</h3>
            <p>TS EAMCET — full-length mocks, 2024 cutoffs and 177 colleges mapped.</p>
            <ul className="ob-list">
              <li><CheckCircle2 size={14} /> 25+ official shifts</li>
              <li><CheckCircle2 size={14} /> Rank &amp; college predictor</li>
              <li><CheckCircle2 size={14} /> Live now</li>
            </ul>
            <div className="ob-cta">
              {saving === "tg" ? "Opening…" : "Choose Telangana"} <ArrowRight size={15} />
            </div>
          </div>

          <div className="ob-card ap" onClick={() => choose("ap")} role="button" tabIndex={0}>
            <div className="ob-card-top">
              <div className="ob-flag">AP</div>
              <MascotSticker name="loading" size={64} alt="Eamy" />
            </div>
            <h3>AP EAMCET</h3>
            <p>Andhra Pradesh EAMCET — papers and predictor coming soon.</p>
            <ul className="ob-list">
              <li><CheckCircle2 size={14} /> Mock tests in progress</li>
              <li><CheckCircle2 size={14} /> Cutoff data being mapped</li>
              <li><CheckCircle2 size={14} /> Notify me when ready</li>
            </ul>
            <div className="ob-cta">
              {saving === "ap" ? "Opening…" : "Choose Andhra Pradesh"} <ArrowRight size={15} />
            </div>
          </div>
        </div>

        <p className="ob-foot">
          <MapPin size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
          You can switch your choice anytime from your account.
        </p>
      </div>
    </div>
  );
}
