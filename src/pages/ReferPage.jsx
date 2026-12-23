import React, { useState, useEffect } from "react";
import SEO from "../components/SEO.jsx";
import { MascotSticker } from "../components/MascotSticker.jsx";
import {
  Copy, Gift, Users, CheckCircle2, Share2, MessageCircle,
  Zap, Target, Crown, Star, Loader2, ShieldCheck, AlertCircle,
} from "lucide-react";
import { db } from "../lib/firebase.js";
import { apiPost } from "../lib/api.js";
import { marketingUrl } from "../lib/utils.js";

const REWARDS = [
  { referrals: 1, totalDays: 7, reward: "1 Week Pro Free", color: "#fbbf24" },
  { referrals: 3, totalDays: 30, reward: "1 Month Pro Free", color: "#7dd3fc" },
  { referrals: 5, totalDays: 90, reward: "3 Months Pro Free", color: "#c084fc" },
  { referrals: 10, totalDays: 180, reward: "6 Months + Badge", color: "#c8f751" },
];

export default function ReferPage({ user, plan }) {
  const referralCode = user ? `EAMCET-${user.uid?.slice(0, 8).toUpperCase()}` : "EAMCET-SIGNIN";
  const referralLink = marketingUrl(`/signup?ref=${encodeURIComponent(referralCode)}`);

  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [claims, setClaims] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [applyCode, setApplyCode] = useState("");
  const [applyStatus, setApplyStatus] = useState("idle"); // idle | saving | ok | err
  const [applyMsg, setApplyMsg] = useState("");

  const loadStats = async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [userDoc, verifiedClaims] = await Promise.all([
        db.get(`users/${user.uid}`).catch(() => null),
        db.getWhere("referralClaims", "referrerUid", user.uid).catch(() => []),
      ]);
      setProfile(userDoc);
      setClaims(
        (Array.isArray(verifiedClaims) ? verifiedClaims : []).sort(
          (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [user?.uid]);

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2200);
    } catch (_) {}
  };

  const shareWhatsApp = () => {
    const msg = `Crack TS EAMCET with EAMCET Pro!\n\nSign up using my link and we both get FREE Pro access (+7 days bonus):\n${referralLink}\n\nReferral Code: *${referralCode}*`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const shareNative = () => {
    if (navigator.share) {
      navigator.share({
        title: "EAMCET Pro — Free Pro Referral",
        text: `Join EAMCET Pro with my code ${referralCode} and get 7 days of Pro free!`,
        url: referralLink,
      }).catch(() => {});
    } else {
      copyText(referralLink, setCopied);
    }
  };

  const handleApplyCode = async (e) => {
    e.preventDefault();
    if (!user) {
      setApplyStatus("err");
      setApplyMsg("Please sign in first to apply a friend's referral code.");
      return;
    }
    const clean = applyCode.trim().toUpperCase();
    if (!clean) return;
    setApplyStatus("saving");
    setApplyMsg("");
    try {
      const res = await apiPost("/api/referrals/claim", { code: clean });
      if (res?.alreadyClaimed) {
        setApplyStatus("err");
        setApplyMsg("A referral reward has already been claimed on your account.");
      } else {
        setApplyStatus("ok");
        setApplyMsg("Referral verified! +7 days of Pro access have been added to your account.");
        setApplyCode("");
        await loadStats();
      }
    } catch (err) {
      setApplyStatus("err");
      setApplyMsg(err?.message || "Could not apply referral code.");
    }
  };

  const referredCount = Math.max(claims.length, Number(profile?.referralCount) || 0);
  const earnedDays = Math.max(Number(profile?.referralRewardDays) || 0, (() => {
    let t = 0;
    for (const r of REWARDS) if (referredCount >= r.referrals) t = r.totalDays;
    return t;
  })());
  const nextMilestone = REWARDS.find((r) => r.referrals > referredCount);
  const progressPercent = nextMilestone ? Math.min(100, Math.round((referredCount / nextMilestone.referrals) * 100)) : 100;

  return (
    <div className="rf-page">
      <SEO
        title="Refer & Earn Free Pro"
        description="Invite friends to EAMCET Pro and automatically earn verified free Pro days when they join and verify their account."
        path="/refer"
      />
      <style>{`
        .rf-page { font-family: 'Plus Jakarta Sans', sans-serif; min-height: 100vh; background: #0b0b0b; color: #f4f4f4; padding: 28px 20px 80px; }
        .rf-page * { box-sizing: border-box; }
        .rf-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
        .rf-wrap { max-width: 980px; margin: 0 auto; display: grid; gap: 22px; }
        .rf-hero { background: linear-gradient(145deg, #171d0e 0%, #141414 60%, #10161d 100%); border: 1px solid #2a301f; border-radius: 24px; padding: 34px 28px; text-align: center; }
        .rf-badge { display: inline-flex; align-items: center; gap: 7px; background: rgba(200,247,81,.12); border: 1px solid rgba(200,247,81,.3); color: #c8f751; font-size: 12px; font-weight: 800; padding: 5px 14px; border-radius: 99px; margin-bottom: 16px; text-transform: uppercase; letter-spacing: .06em; }
        .rf-hero h1 { margin: 0 0 10px; font-size: clamp(28px, 4.5vw, 44px); font-weight: 800; letter-spacing: -0.03em; color: #fff; }
        .rf-hero h1 span { color: #c8f751; }
        .rf-hero p { margin: 0 auto 26px; max-width: 560px; color: #9a9a9a; font-size: 15px; line-height: 1.65; }
        .rf-share-card { max-width: 660px; margin: 0 auto; background: #0f0f0f; border: 1px solid #272727; border-radius: 18px; padding: 20px; text-align: left; display: grid; gap: 12px; }
        .rf-row { display: flex; gap: 10px; align-items: center; background: #161616; border: 1px solid #2a2a2a; border-radius: 12px; padding: 8px 8px 8px 14px; }
        .rf-btn-lime { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 16px; border-radius: 10px; border: none; background: #c8f751; color: #0b0b0b; font-family: inherit; font-size: 13px; font-weight: 800; cursor: pointer; white-space: nowrap; }
        .rf-btn-lime:hover { background: #daff75; }
        .rf-btn-lime:disabled { opacity: .6; cursor: wait; }
        .rf-btn-ghost { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 11px 16px; border-radius: 12px; border: 1px solid #2b2b2b; background: #181818; color: #f4f4f4; font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
        .rf-btn-ghost:hover { border-color: #c8f751; }
        .rf-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .rf-stat { background: #141414; border: 1px solid #252525; border-radius: 18px; padding: 20px; text-align: center; }
        .rf-stat-val { font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums; font-size: 32px; font-weight: 800; line-height: 1; }
        .rf-stat-lbl { font-size: 11.5px; color: #8c8c8c; font-weight: 700; margin-top: 6px; text-transform: uppercase; letter-spacing: .06em; }
        .rf-card { background: #141414; border: 1px solid #252525; border-radius: 20px; padding: 22px; }
        .rf-milestones { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
        .rf-ms { background: #191919; border: 1px solid #292929; border-radius: 16px; padding: 18px 14px; text-align: center; }
        .rf-ms.unlocked { border-color: #c8f751; background: rgba(200,247,81,.07); }
        .rf-bar { height: 12px; background: #1f1f1f; border-radius: 99px; overflow: hidden; margin-top: 12px; }
        .rf-bar-fill { height: 100%; background: linear-gradient(90deg, #8fd414, #c8f751); border-radius: 99px; transition: width .5s ease; }
        .rf-input { flex: 1; padding: 11px 14px; border-radius: 11px; border: 1px solid #2c2c2c; background: #0c0c0c; color: #f4f4f4; font-family: 'Outfit', sans-serif; font-size: 14px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; outline: none; }
        .rf-input:focus { border-color: #c8f751; }
        @media (max-width: 780px) {
          .rf-milestones { grid-template-columns: repeat(2, 1fr); }
          .rf-stats { grid-template-columns: 1fr; }
          .rf-row { flex-direction: column; align-items: stretch; padding: 12px; }
        }
      `}</style>

      <div className="rf-wrap">
        <section className="rf-hero">
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
            <MascotSticker name="refer" size={116} alt="Eamy holding a gift box with confetti" />
          </div>
          <div className="rf-badge"><Gift size={14} /> Server-Verified Refer &amp; Earn</div>
          <h1>Invite Friends. <span>Both Get Free Pro.</span></h1>
          <p>
            Share your personal invite link. The moment a friend verifies their email, they automatically get <strong>+7 days Pro</strong> and your milestone bonus unlocks server-side!
          </p>

          <div className="rf-share-card">
            <div style={{ fontSize: 11, fontWeight: 800, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: ".08em" }}>Your Invite Link</div>
            <div className="rf-row">
              <div style={{ flex: 1, fontSize: 13, color: "#d4d4d4", wordBreak: "break-all" }}>{referralLink}</div>
              <button type="button" className="rf-btn-lime" onClick={() => copyText(referralLink, setCopied)}>
                {copied ? <><CheckCircle2 size={14} /> Copied!</> : <><Copy size={14} /> Copy Link</>}
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", background: "rgba(200,247,81,.06)", border: "1px dashed rgba(200,247,81,.35)", borderRadius: 12, padding: "11px 16px" }}>
              <div>
                <div style={{ fontSize: 10.5, color: "#8c8c8c", fontWeight: 700, textTransform: "uppercase" }}>Your Code</div>
                <div className="rf-num" style={{ fontSize: 20, fontWeight: 800, color: "#c8f751", letterSpacing: "0.08em" }}>{referralCode}</div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="rf-btn-ghost" onClick={() => copyText(referralCode, setCodeCopied)}>
                  {codeCopied ? <><CheckCircle2 size={14} color="#c8f751" /> Copied</> : <><Copy size={14} /> Copy Code</>}
                </button>
                <button type="button" className="rf-btn-ghost" style={{ color: "#4ade80", borderColor: "rgba(74,222,128,.35)" }} onClick={shareWhatsApp}>
                  <MessageCircle size={14} /> WhatsApp
                </button>
                <button type="button" className="rf-btn-ghost" onClick={shareNative}>
                  <Share2 size={14} /> Share
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Real Verified Stats */}
        <div className="rf-stats">
          <div className="rf-stat">
            <div className="rf-stat-val" style={{ color: "#c8f751" }}>{referredCount}</div>
            <div className="rf-stat-lbl">Verified Referrals</div>
          </div>
          <div className="rf-stat">
            <div className="rf-stat-val" style={{ color: "#7dd3fc" }}>{earnedDays}d</div>
            <div className="rf-stat-lbl">Pro Days Earned</div>
          </div>
          <div className="rf-stat">
            <div className="rf-stat-val" style={{ color: "#4ade80", textTransform: "uppercase", fontSize: 22 }}>{plan || "free"}</div>
            <div className="rf-stat-lbl">Your Current Plan</div>
          </div>
        </div>

        {/* Milestone Progress */}
        <div className="rf-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Milestone Progress</h2>
            <span className="rf-num" style={{ fontSize: 13, color: "#c8f751", fontWeight: 700 }}>
              {nextMilestone ? `${referredCount} / ${nextMilestone.referrals} toward ${nextMilestone.reward}` : "Max milestone unlocked!"}
            </span>
          </div>
          <div className="rf-bar"><div className="rf-bar-fill" style={{ width: `${progressPercent}%` }} /></div>
          <div className="rf-milestones" style={{ marginTop: 16 }}>
            {REWARDS.map((r, i) => {
              const unlocked = referredCount >= r.referrals;
              const Icon = i === 0 ? Star : i === 1 ? Zap : i === 2 ? Target : Crown;
              return (
                <div key={r.referrals} className={`rf-ms ${unlocked ? "unlocked" : ""}`}>
                  <Icon size={22} color={r.color} style={{ marginBottom: 8 }} />
                  <div className="rf-num" style={{ fontSize: 12, color: unlocked ? "#c8f751" : "#8c8c8c", fontWeight: 800 }}>
                    {r.referrals} referral{r.referrals === 1 ? "" : "s"}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginTop: 4 }}>{r.reward}</div>
                  {unlocked && <div style={{ fontSize: 10.5, color: "#4ade80", fontWeight: 700, marginTop: 5 }}>✓ Unlocked</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Apply a Friend's Code */}
        {!profile?.referralCredited && (
          <div className="rf-card">
            <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800 }}>Have a friend&apos;s referral code?</h3>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#8c8c8c" }}>
              Enter it once below to instantly claim <strong>+7 days of Pro free</strong> (self-referrals blocked server-side).
            </p>
            <form onSubmit={handleApplyCode} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                className="rf-input"
                placeholder="EAMCET-XXXXXXXX"
                value={applyCode}
                onChange={(e) => setApplyCode(e.target.value)}
              />
              <button type="submit" className="rf-btn-lime" disabled={applyStatus === "saving"}>
                {applyStatus === "saving" ? <><Loader2 size={14} /> Claiming…</> : "Claim +7 Days Pro"}
              </button>
            </form>
            {applyMsg && (
              <div style={{ marginTop: 10, fontSize: 12.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 7, color: applyStatus === "ok" ? "#4ade80" : "#fca5a5" }}>
                {applyStatus === "ok" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />} {applyMsg}
              </div>
            )}
          </div>
        )}

        {/* Verified Friends List */}
        <div className="rf-card">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Users size={17} color="#c8f751" />
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Friends Who Joined ({claims.length})</h3>
          </div>
          {loading ? (
            <div style={{ color: "#8c8c8c", fontSize: 13 }}>Loading verified referrals…</div>
          ) : claims.length === 0 ? (
            <div style={{ color: "#8c8c8c", fontSize: 13 }}>No verified referrals yet. Share your link above to start earning free Pro days!</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {claims.map((c) => (
                <div key={c.id || c.refereeUid} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "#191919", border: "1px solid #282828", borderRadius: 12, padding: "11px 14px" }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff" }}>{c.refereeName || "Student"}</div>
                    <div style={{ fontSize: 11.5, color: "#8c8c8c" }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "Verified"}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#4ade80", background: "rgba(74,222,128,.12)", padding: "3px 10px", borderRadius: 99, display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <ShieldCheck size={12} /> +{c.referrerDeltaDays || 0}d bonus
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
