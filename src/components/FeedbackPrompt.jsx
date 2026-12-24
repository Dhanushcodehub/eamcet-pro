import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Star, X, ArrowRight, CheckCircle2, AlertTriangle,
  Sparkles, Gift, Send, ChevronLeft,
} from "lucide-react";
import { MascotSticker } from "./MascotSticker.jsx";
import {
  recordSessionVisit,
  addActiveSeconds,
  isFeedbackBlockedPath,
  isEligibleForFeedback,
  markFeedbackShown,
  markFeedbackDismissed,
  markFeedbackSubmitted,
} from "../lib/engagementTracker.js";
import { PROBLEM_CATEGORIES, submitFeedback } from "../lib/feedbackStore.js";
import { cachedSiteSettings, fetchSiteSettings } from "../lib/siteStore.js";

function getDeviceLabel() {
  if (typeof window === "undefined") return "Web";
  const w = window.innerWidth || 0;
  const ua = navigator.userAgent || "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || w < 768;
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Win/i.test(ua) ? "Windows" : /Mac/i.test(ua) ? "macOS" : "Web";
  return `${isMobile ? "Mobile" : "Desktop"} · ${os} (${w}px)`;
}

const STAR_LABELS = ["", "Needs work", "Fair", "Good", "Great!", "Love it!"];

export default function FeedbackPrompt({ user = null, plan = "free", sessionsCount = 0 }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("rating"); // "rating" | "review" | "problem" | "done"
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState(PROBLEM_CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [allowPublic, setAllowPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [doneType, setDoneType] = useState("review");
  const [settings, setSettings] = useState(cachedSiteSettings);

  // Count visit on mount and refresh live admin settings quietly.
  useEffect(() => {
    recordSessionVisit();
    let alive = true;
    fetchSiteSettings().then((s) => { if (alive && s) setSettings(s); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  // Prefill name/email when user is signed in.
  useEffect(() => {
    if (user?.name && !name) setName(user.name);
    if (user?.email && !email) setEmail(user.email);
  }, [user?.name, user?.email, name, email]);

  // Hard guard: immediately close if user enters /exam or any blocked page.
  useEffect(() => {
    if (isFeedbackBlockedPath(location.pathname) && open) {
      setOpen(false);
    }
  }, [location.pathname, open]);

  // Track active visible time & periodically check eligibility (never on blocked routes).
  useEffect(() => {
    if (isFeedbackBlockedPath(location.pathname)) return undefined;
    if (open) return undefined;

    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      addActiveSeconds(5);
    }, 5000);

    // Wait 9s on the current eligible page before considering showing the card.
    const checkTimer = window.setTimeout(() => {
      if (isEligibleForFeedback(location.pathname, { settings, sessionsCount })) {
        markFeedbackShown();
        setStep("rating");
        setError("");
        setOpen(true);
      }
    }, 9000);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(checkTimer);
    };
  }, [location.pathname, settings, sessionsCount, open]);

  const handleDismiss = useCallback(() => {
    setOpen(false);
    markFeedbackDismissed(settings?.feedbackDismissDays || 7);
  }, [settings?.feedbackDismissDays]);

  const handlePickStar = (value) => {
    setRating(value);
    setError("");
    if (value >= 4) setStep("review");
    else setStep("problem");
  };

  const handleSubmit = async (submitType) => {
    setError("");
    if (submitType === "problem" && message.trim().length < 5) {
      setError("Please share a short note about what went wrong.");
      return;
    }
    setSubmitting(true);
    try {
      await submitFeedback({
        type: submitType,
        rating: rating || (submitType === "review" ? 5 : 2),
        category: submitType === "problem" ? category : "Student Review",
        message: message.trim(),
        name: name.trim(),
        email: email.trim(),
        allowPublic: submitType === "review" ? allowPublic : false,
        pagePath: location.pathname,
        device: getDeviceLabel(),
        plan,
      });
      markFeedbackSubmitted({ type: submitType, rating });
      setDoneType(submitType);
      setStep("done");
    } catch (err) {
      setError(err?.message || "Could not send feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || isFeedbackBlockedPath(location.pathname)) return null;

  const activeStars = hoverRating || rating;

  return (
    <>
      <style>{`
        @keyframes fbSlideUp {
          from { opacity: 0; transform: translateY(18px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .fb-dock {
          position: fixed;
          right: 18px;
          bottom: 18px;
          width: min(356px, calc(100vw - 24px));
          z-index: 840;
          background: rgba(20, 20, 20, 0.97);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid #2c2c2c;
          border-radius: 20px;
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(200, 247, 81, 0.08);
          padding: 16px;
          color: #f4f4f4;
          font-family: 'Plus Jakarta Sans', sans-serif;
          animation: fbSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .fb-dock * { box-sizing: border-box; }
        @media (max-width: 900px) {
          .fb-dock {
            left: 12px;
            right: 12px;
            bottom: calc(88px + env(safe-area-inset-bottom));
            width: auto;
            max-width: 390px;
            margin-left: auto;
          }
        }
        .fb-star-btn {
          background: #1a1a1a;
          border: 1px solid #2a2a2a;
          border-radius: 11px;
          flex: 1;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #555;
          transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
        }
        .fb-star-btn:hover { transform: translateY(-2px); border-color: rgba(200, 247, 81, 0.45); }
        .fb-star-btn.active {
          background: rgba(200, 247, 81, 0.14);
          border-color: rgba(200, 247, 81, 0.55);
          color: #c8f751;
        }
        .fb-chip {
          border: 1px solid #2d2d2d;
          background: #1a1a1a;
          color: #bdbdbd;
          font-size: 11px;
          font-weight: 700;
          border-radius: 99px;
          padding: 5px 10px;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.14s ease;
        }
        .fb-chip:hover { border-color: #444; color: #fff; }
        .fb-chip.active {
          background: rgba(200, 247, 81, 0.15);
          border-color: rgba(200, 247, 81, 0.6);
          color: #c8f751;
        }
        .fb-input {
          width: 100%;
          background: #121212;
          border: 1px solid #2b2b2b;
          border-radius: 11px;
          color: #f4f4f4;
          font-family: inherit;
          font-size: 12.5px;
          padding: 9px 11px;
          outline: none;
          transition: border-color 0.15s ease;
        }
        .fb-input:focus { border-color: #c8f751; }
        .fb-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          background: #c8f751;
          color: #0b0b0b;
          border: none;
          border-radius: 11px;
          padding: 10px 14px;
          font-size: 12.5px;
          font-weight: 800;
          cursor: pointer;
          font-family: inherit;
          transition: background 0.15s ease, opacity 0.15s ease;
        }
        .fb-primary:hover { background: #d6ff68; }
        .fb-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .fb-ghost {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          background: transparent;
          color: #9a9a9a;
          border: 1px solid #2c2c2c;
          border-radius: 11px;
          padding: 9px 12px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
        }
        .fb-ghost:hover { color: #fff; border-color: #444; }
      `}</style>

      <aside className="fb-dock" role="region" aria-label="EAMCET Pro feedback">
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 12, flexShrink: 0,
              background: "radial-gradient(circle, rgba(200,247,81,0.18), rgba(20,20,20,0.4))",
              border: "1px solid rgba(200,247,81,0.28)",
              display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
            }}>
              <MascotSticker name={step === "problem" ? "doubts" : step === "done" ? "profile" : "notifications"} size={34} alt="Eamy feedback mascot" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#c8f751" }}>
                {step === "rating" ? "Quick Check" : step === "review" ? "Share Review" : step === "problem" ? "Report Problem" : "Thank You"}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: "#f6f6f6", lineHeight: 1.25 }}>
                {step === "rating"
                  ? "How’s EAMCET PRO going?"
                  : step === "review"
                    ? "Glad you’re enjoying it!"
                    : step === "problem"
                      ? "Sorry — help us fix it fast"
                      : "We got your feedback!"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close feedback popup"
            style={{
              background: "#1c1c1c", border: "1px solid #2a2a2a", borderRadius: 9,
              width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center",
              color: "#9a9a9a", cursor: "pointer", flexShrink: 0,
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Step 1: Star Rating */}
        {step === "rating" && (
          <>
            <p style={{ margin: "0 0 12px", fontSize: 12, color: "#a0a0a0", lineHeight: 1.5 }}>
              Takes 10 seconds — tell us what’s helping your prep or if anything feels broken.
            </p>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }} onMouseLeave={() => setHoverRating(0)}>
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`fb-star-btn ${activeStars >= v ? "active" : ""}`}
                  onMouseEnter={() => setHoverRating(v)}
                  onClick={() => handlePickStar(v)}
                  aria-label={`Rate ${v} out of 5 stars`}
                >
                  <Star size={18} fill={activeStars >= v ? "#c8f751" : "none"} />
                </button>
              ))}
            </div>
            <div style={{ minHeight: 16, textAlign: "center", fontSize: 11, fontWeight: 700, color: activeStars ? "#c8f751" : "#8c8c8c", marginBottom: 12 }}>
              {activeStars ? STAR_LABELS[activeStars] : "Tap a star to continue"}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <button
                type="button"
                className="fb-ghost"
                style={{ flex: 1, fontSize: 11.5, color: "#fbbf77", borderColor: "rgba(251,191,119,0.28)" }}
                onClick={() => { setRating(2); setStep("problem"); }}
              >
                <AlertTriangle size={12} /> Report problem
              </button>
              <button type="button" className="fb-ghost" onClick={handleDismiss} style={{ fontSize: 11.5 }}>
                Later
              </button>
            </div>
          </>
        )}

        {/* Step 2A: Happy Review (4–5★) */}
        {step === "review" && (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => { setRating(v); if (v < 4) setStep("problem"); }}
                  aria-label={`Change rating to ${v} stars`}
                  style={{ background: "none", border: "none", padding: 2, cursor: "pointer", color: v <= rating ? "#c8f751" : "#444" }}
                >
                  <Star size={16} fill={v <= rating ? "#c8f751" : "none"} />
                </button>
              ))}
              <span style={{ fontSize: 11, color: "#a0a0a0", marginLeft: 4, fontWeight: 700 }}>{STAR_LABELS[rating]}</span>
            </div>

            <textarea
              className="fb-input"
              rows={3}
              placeholder="What do you like most? (mock tests, predictor, planner…)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={800}
              style={{ resize: "none" }}
            />
            <input
              className="fb-input"
              placeholder="Your name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
            <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "#a8a8a8", cursor: "pointer" }}>
              <input type="checkbox" checked={allowPublic} onChange={(e) => setAllowPublic(e.target.checked)} />
              Allow EAMCET PRO to feature this review
            </label>
            {error && <div style={{ fontSize: 11.5, color: "#fca5a5" }}>{error}</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="fb-ghost" onClick={() => setStep("rating")} aria-label="Back">
                <ChevronLeft size={14} />
              </button>
              <button type="button" className="fb-primary" style={{ flex: 1 }} disabled={submitting} onClick={() => handleSubmit("review")}>
                {submitting ? "Sending…" : <>Send Review <Send size={13} /></>}
              </button>
            </div>
          </div>
        )}

        {/* Step 2B: Problem Report (1–3★) */}
        {step === "problem" && (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {PROBLEM_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`fb-chip ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <textarea
              className="fb-input"
              rows={3}
              placeholder="Tell us what happened so we can fix it…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1200}
              style={{ resize: "none" }}
            />
            <input
              className="fb-input"
              type="email"
              placeholder="Email for follow-up (optional)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={140}
            />
            <div style={{ fontSize: 10.5, color: "#8c8c8c", display: "flex", alignItems: "center", gap: 5 }}>
              <Sparkles size={11} color="#7dd3fc" /> Auto-attached: <code>{location.pathname}</code> · {getDeviceLabel().split(" (")[0]}
            </div>
            {error && <div style={{ fontSize: 11.5, color: "#fca5a5" }}>{error}</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="fb-ghost" onClick={() => setStep("rating")} aria-label="Back">
                <ChevronLeft size={14} />
              </button>
              <button type="button" className="fb-primary" style={{ flex: 1 }} disabled={submitting} onClick={() => handleSubmit("problem")}>
                {submitting ? "Sending…" : <>Send Report <ArrowRight size={13} /></>}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Done */}
        {step === "done" && (
          <div style={{ display: "grid", gap: 11 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.28)", borderRadius: 12, padding: "10px 12px", color: "#86efac", fontSize: 12, fontWeight: 600 }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              {doneType === "review"
                ? "Thanks for the love — it helps fellow aspirants!"
                : "Report received. Our team will check it soon."}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {doneType === "review" && (
                <button
                  type="button"
                  className="fb-primary"
                  style={{ flex: 1 }}
                  onClick={() => { setOpen(false); navigate("/refer"); }}
                >
                  <Gift size={13} /> Refer &amp; Earn Pro
                </button>
              )}
              <button type="button" className="fb-ghost" style={{ flex: doneType === "review" ? 0 : 1 }} onClick={() => setOpen(false)}>
                Done
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
