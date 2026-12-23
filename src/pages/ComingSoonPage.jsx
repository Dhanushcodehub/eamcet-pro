import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/firebase.js";
import { goToApp } from "../lib/utils.js";
import { MascotSticker, MascotStyles } from "../components/MascotSticker.jsx";
import { ArrowRight, Rocket, Clock, Sparkles } from "lucide-react";

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap');
  .cs-page { min-height: 100vh; min-height: 100dvh; background: #0a0a0a; color: #f5f5f5; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; display: flex; align-items: center; justify-content: center; padding: 32px 20px; position: relative; overflow: hidden; text-align: center; }
  .cs-page * { box-sizing: border-box; }
  .cs-glow { position: absolute; border-radius: 50%; filter: blur(90px); pointer-events: none; }
  .cs-glow-1 { width: 560px; height: 560px; background: rgba(125,211,252,.14); top: -200px; left: 50%; transform: translateX(-50%); }
  .cs-glow-2 { width: 420px; height: 420px; background: rgba(200,247,81,.10); bottom: -180px; right: -120px; }
  .cs-grid { position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px); background-size: 44px 44px; mask-image: radial-gradient(ellipse at center, black 30%, transparent 78%); }
  .cs-wrap { position: relative; z-index: 2; width: 100%; max-width: 620px; }
  .cs-badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(125,211,252,.1); border: 1px solid rgba(125,211,252,.28); color: #7dd3fc; font-weight: 700; font-size: 12.5px; padding: 6px 14px; border-radius: 99px; margin-bottom: 20px; }
  .cs-title { font-size: clamp(30px, 5vw, 52px); font-weight: 800; letter-spacing: -0.03em; margin: 0 0 14px; color: #f5f5f5; line-height: 1.08; }
  .cs-title span { color: #7dd3fc; }
  .cs-sub { color: #9a9a9a; font-size: 16px; line-height: 1.65; margin: 0 0 28px; }
  .cs-fun { background: #141414; border: 1px solid #262626; border-radius: 18px; padding: 18px 20px; margin: 0 0 28px; color: #d4d4d4; font-size: 14.5px; line-height: 1.6; }
  .cs-fun strong { color: #c8f751; }
  .cs-card { display: flex; align-items: center; justify-content: center; margin: 0 0 28px; }
  .cs-btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; padding: 14px 24px; background: #c8f751; color: #0b0b0b; border: 0; border-radius: 14px; font-family: inherit; font-size: 15px; font-weight: 800; cursor: pointer; box-shadow: 0 12px 30px rgba(200,247,81,.2); transition: all .18s ease; }
  .cs-btn:hover:not(:disabled) { background: #d6ff66; transform: translateY(-1px); }
  .cs-btn:disabled { opacity: .6; cursor: not-allowed; }
  .cs-ghost { display: inline-flex; align-items: center; gap: 8px; margin-top: 16px; background: none; border: 0; color: #8c8c8c; font-family: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; }
  .cs-ghost:hover { color: #f5f5f5; }
  .cs-foot { margin-top: 24px; color: #6f6f6f; font-size: 12.5px; }
  .cs-spin { animation: csSpin .8s linear infinite; }
  @keyframes csSpin { to { transform: rotate(360deg); } }
`;

export default function ComingSoonPage({ user }) {
  const navigate = useNavigate();
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    // Ensure AP choice is stored.
    (async () => {
      try {
        const profile = await db.get(`users/${user.uid}`);
        if (!profile?.onboardingChoice) {
          await db.update(`users/${user.uid}`, { onboardingChoice: "ap", examTarget: "AP EAMCET", onboardedAt: Date.now() });
        }
      } catch (_) {}
    })();
  }, [user, navigate]);

  const switchToTg = async () => {
    if (!user || switching) return;
    setSwitching(true);
    try {
      await db.update(`users/${user.uid}`, {
        onboardingChoice: "tg",
        examTarget: "Telangana EAMCET",
        onboardedAt: Date.now(),
      });
    } catch (_) {}
    goToApp("/dashboard");
  };

  if (!user) return null;

  return (
    <div className="cs-page">
      <MascotStyles />
      <style>{STYLES}</style>
      <div className="cs-glow cs-glow-1" />
      <div className="cs-glow cs-glow-2" />
      <div className="cs-grid" />

      <div className="cs-wrap">
        <div className="cs-badge"><Clock size={14} /> AP EAMCET — Coming Soon</div>

        <div className="cs-card">
          <MascotSticker name="loading" size={150} alt="Eamy working hard" />
        </div>

        <h1 className="cs-title">AP EAMCET prep is <span>on its way.</span></h1>
        <p className="cs-sub">
          We are building full-length mocks, cutoff data and a college predictor for Andhra Pradesh EAMCET.
          Hang tight — it lands soon.
        </p>

        <div className="cs-fun">
          <strong>Heads up:</strong> This page is for the legends planning to crack AP EAMCET with
          one night of batting. If that is not you, switch to Telangana EAMCET and start practicing today.
        </div>

        <button className="cs-btn" onClick={switchToTg} disabled={switching}>
          {switching ? "Switching…" : "Choose Telangana EAMCET instead"} <ArrowRight size={16} />
        </button>

        <div>
          <button className="cs-ghost" onClick={() => navigate("/onboarding?switch=1")}>
            <Rocket size={14} /> Pick a different exam
          </button>
        </div>

        <p className="cs-foot">
          <Sparkles size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
          We will notify you the moment AP EAMCET goes live.
        </p>
      </div>
    </div>
  );
}
