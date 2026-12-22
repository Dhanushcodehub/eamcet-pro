import { useState, useEffect } from "react";
import { FLASHCARDS } from "../data/flashcards.js";
import { cachedCustomFlashcards, fetchCustomFlashcards, mergeFlashcards } from "../lib/siteStore.js";
import { MascotSticker } from "../components/MascotSticker.jsx";
import {
  Atom, FlaskConical, Compass, ChevronLeft, ChevronRight,
  RotateCcw, Check, BookOpen, Brain, Trophy, Layers, Play, Lock, Zap,
  Sparkles, ArrowRight
} from "lucide-react";

const C = {
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
};

const SUBJECT_META = {
  Physics:     { color: "#c8f751", icon: <Atom size={16} />,         tint: "rgba(200,247,81,0.12)",  soft: "rgba(200,247,81,0.06)" },
  Chemistry:   { color: "#7dd3fc", icon: <FlaskConical size={16} />, tint: "rgba(125,211,252,0.12)", soft: "rgba(125,211,252,0.06)" },
  Mathematics: { color: "#fbbf77", icon: <Compass size={16} />,      tint: "rgba(251,191,119,0.12)", soft: "rgba(251,191,119,0.06)" },
};

function FlashcardsPage({ plan = 'free', onUpgrade }) {
  const isPro = plan === 'pro' || plan === 'annual';
  const [view, setView]               = useState("selection");
  const [subject, setSubject]         = useState("Physics");
  const [chapterIdx, setChapterIdx]   = useState(0);
  const [cardIdx, setCardIdx]         = useState(0);
  const [flipped, setFlipped]         = useState(false);
  const [known, setKnown]             = useState({});
  const [showGate, setShowGate]       = useState(false);
  const [customDecks, setCustomDecks] = useState(cachedCustomFlashcards);

  useEffect(() => {
    let alive = true;
    fetchCustomFlashcards()
      .then((decks) => { if (alive && decks) setCustomDecks(decks); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const allFlashcards = mergeFlashcards(FLASHCARDS, customDecks);
  const chapters = allFlashcards[subject] || [];
  const chapter  = chapters[chapterIdx];
  const cards    = chapter?.cards || [];
  const card     = cards[cardIdx];
  const meta     = SUBJECT_META[subject];

  useEffect(() => { setCardIdx(0); setFlipped(false); }, [subject, chapterIdx]);
  useEffect(() => { setFlipped(false); }, [cardIdx]);

  const key          = (s, ci, ki) => `${s}-${ci}-${ki}`;
  const getKnownCount = (s, ci, cList) => cList.filter((_, i) => known[key(s, ci, i)] === true).length;
  const knownCount   = view === "cards" ? getKnownCount(subject, chapterIdx, cards) : 0;
  const progress     = cards.length ? Math.round((knownCount / cards.length) * 100) : 0;

  const totalCards   = chapters.reduce((n, ch) => n + ch.cards.length, 0);
  const totalKnown   = chapters.reduce((n, ch, i) => n + getKnownCount(subject, i, ch.cards), 0);
  const subjectPct   = totalCards ? Math.round((totalKnown / totalCards) * 100) : 0;

  const markKnown = (val) => {
    setKnown(prev => ({ ...prev, [key(subject, chapterIdx, cardIdx)]: val }));
    if (cardIdx < cards.length - 1) { setTimeout(() => setCardIdx(c => c + 1), 300); }
  };

  const resetChapter = () => {
    const newKnown = { ...known };
    cards.forEach((_, i) => delete newKnown[key(subject, chapterIdx, i)]);
    setKnown(newKnown);
    setCardIdx(0);
    setFlipped(false);
  };

  const handleSubjectSelect = (s) => {
    setSubject(s);
    setShowGate(false);
  };

  const handleChapterSelect = (i) => {
    const half = Math.ceil((allFlashcards[subject] || []).length / 2);
    if (!isPro && i >= half) {
      setShowGate(true);
      return;
    }
    setChapterIdx(i);
    setView("cards");
  };

  // Keyboard shortcuts while studying
  useEffect(() => {
    if (view !== "cards") return;
    const onKey = (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); setFlipped(f => !f); }
      else if (e.key === "ArrowRight") setCardIdx(c => Math.min(cards.length - 1, c + 1));
      else if (e.key === "ArrowLeft")  setCardIdx(c => Math.max(0, c - 1));
      else if (e.key === "1") { e.preventDefault(); markKnown(false); }
      else if (e.key === "2") { e.preventDefault(); markKnown(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, cardIdx, cards.length, subject, chapterIdx, flipped]);

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", flexDirection: "column", height: "100%", color: C.text }}>
      <style>{`
        @keyframes fcFadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fcGatePop { from{opacity:0;transform:scale(0.92) translateY(16px)} to{opacity:1;transform:scale(1) translateY(0)} }
        @keyframes fcGlow { 0%,100%{opacity:0.55} 50%{opacity:0.9} }
        @keyframes fcNudge { 0%,100%{transform:translateX(0)} 50%{transform:translateX(3px)} }

        .fc-fade  { animation: fcFadeUp 0.36s cubic-bezier(0.22,1,0.36,1) both; }

        .subject-tab {
          padding: 10px 18px; border-radius: 30px; cursor: pointer;
          font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13px; font-weight: 700;
          transition: all 0.2s cubic-bezier(0.22,1,0.36,1); display: flex; align-items: center; gap: 8px; flex-shrink: 0;
          background: ${C.cardSoft}; border: 1px solid ${C.border}; color: ${C.muted};
        }
        .subject-tab:hover { border-color: #3d3d3d; color: ${C.text}; transform: translateY(-1px); }
        .subject-tab.active { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; box-shadow: 0 8px 24px -8px rgba(200,247,81,0.55); }
        .subject-tab.active:hover { transform: translateY(-1px); }

        .chapter-card {
          position: relative; overflow: hidden;
          padding: 18px; background: linear-gradient(160deg, #1c1c1c, #161616);
          border: 1px solid ${C.border}; border-radius: 20px; cursor: pointer;
          transition: transform 0.24s cubic-bezier(0.22,1,0.36,1), border-color 0.24s, box-shadow 0.24s;
          display: flex; flex-direction: column;
        }
        .chapter-card::before {
          content:''; position:absolute; inset:0; pointer-events:none; opacity:0;
          background: radial-gradient(360px circle at 100% 0%, rgba(200,247,81,0.10), transparent 62%);
          transition: opacity 0.3s;
        }
        .chapter-card:hover { border-color: #3a3a3a; transform: translateY(-4px); box-shadow: 0 18px 40px -18px rgba(0,0,0,0.85); }
        .chapter-card:hover::before { opacity: 1; }
        .chapter-card.locked { opacity: 0.72; }
        .chapter-card.locked:hover { transform: translateY(-2px); }

        .ch-num {
          font-family: 'Space Grotesk', sans-serif; font-size: 11px; font-weight: 700;
          letter-spacing: 0.08em; color: ${C.faint};
        }
        .chapter-card:hover .ch-num { color: #9a9a9a; }

        .ch-arrow {
          width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          background: #232323; border: 1px solid ${C.border}; color: ${C.muted};
          transition: all 0.2s cubic-bezier(0.22,1,0.36,1);
        }
        .chapter-card:hover .ch-arrow { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; transform: translateX(2px); }

        .fc-scroll-hide::-webkit-scrollbar { display: none; }
        .fc-scroll-hide { -ms-overflow-style: none; scrollbar-width: none; }

        /* ---------- Study deck ---------- */
        .fc-stage { position: relative; width: 100%; max-width: 560px; margin: 0 auto; perspective: 1800px; }

        .deck-layer {
          position: absolute; left: 50%; border-radius: 26px;
          background: #171717; border: 1px solid #232323;
          transform: translateX(-50%);
          transition: all 0.4s cubic-bezier(0.22,1,0.36,1);
        }
        .deck-layer.l1 { width: 92%; height: 100%; top: 8px; opacity: 0.75; }
        .deck-layer.l2 { width: 84%; height: 100%; top: 16px; opacity: 0.45; }

        .fc-flip-inner {
          position: relative; width: 100%;
          transform-style: preserve-3d;
          transition: transform 0.62s cubic-bezier(0.22,1,0.36,1);
          cursor: pointer;
        }
        .fc-flip-inner.is-flipped { transform: rotateY(180deg); }

        .fc-face {
          position: relative; width: 100%;
          height: clamp(330px, 56vh, 520px);
          border-radius: 26px; padding: 44px 34px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
          backface-visibility: hidden; -webkit-backface-visibility: hidden;
          overflow: hidden; user-select: none;
        }
        .fc-face-front {
          background: linear-gradient(165deg, #202020 0%, #131313 62%, #101010 100%);
          border: 1px solid ${C.border};
          box-shadow: 0 24px 60px -24px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.04);
        }
        .fc-face-back {
          position: absolute; inset: 0; transform: rotateY(180deg);
          background: linear-gradient(160deg, #d6ff6d 0%, ${C.lime} 45%, #a8e033 100%);
          border: 1px solid #d9ff8a;
          box-shadow: 0 26px 70px -20px rgba(200,247,81,0.35), inset 0 1px 0 rgba(255,255,255,0.35);
        }

        .fc-orbit {
          position: absolute; border-radius: 50%; pointer-events: none;
          background: radial-gradient(circle, rgba(200,247,81,0.16), transparent 68%);
          animation: fcGlow 7s ease-in-out infinite;
        }
        .fc-grid-lines {
          position: absolute; inset: 0; pointer-events: none; opacity: 0.5;
          background-image: linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
          background-size: 46px 46px;
          mask-image: radial-gradient(circle at 50% 40%, black, transparent 78%);
          -webkit-mask-image: radial-gradient(circle at 50% 40%, black, transparent 78%);
        }

        .fc-label {
          position: absolute; top: 20px; left: 24px;
          display: flex; align-items: center; gap: 6px;
          font-size: 9.5px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
        }
        .fc-index {
          position: absolute; top: 18px; right: 22px;
          font-family: 'Space Grotesk', sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
        }

        .nav-arrow {
          width: 46px; height: 46px; border-radius: 50%; border: 1px solid ${C.border};
          background: ${C.cardSoft}; display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: all 0.18s; color: ${C.text}; flex-shrink: 0;
        }
        .nav-arrow:hover:not(:disabled) { background: #222; border-color: #3d3d3d; transform: scale(1.05); }
        .nav-arrow:disabled { opacity: 0.28; cursor: not-allowed; }

        .action-btn {
          flex: 1; padding: 15px 0; border-radius: 15px; font-weight: 800;
          font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13.5px; cursor: pointer;
          transition: all 0.18s cubic-bezier(0.22,1,0.36,1); display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .action-btn:hover { transform: translateY(-2px); }

        .pip { height: 8px; border-radius: 4px; transition: all 0.24s cubic-bezier(0.4, 0, 0.2, 1); flex-shrink: 0; cursor: pointer; }
        .pip:hover { opacity: 0.8; }

        .icon-btn {
          width: 42px; height: 42px; border-radius: 12px; border: 1px solid ${C.border};
          background: ${C.cardSoft}; color: ${C.muted}; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s; flex-shrink: 0;
        }
        .icon-btn:hover { border-color: #3d3d3d; color: ${C.text}; }

        .fc-key {
          display: inline-flex; align-items: center; justify-content: center;
          min-width: 20px; height: 20px; padding: 0 5px; border-radius: 5px;
          background: #1c1c1c; border: 1px solid #2e2e2e; color: ${C.faint};
          font-family: 'Space Grotesk', sans-serif; font-size: 10px; font-weight: 600;
        }

        /* Pro gate overlay */
        .fc-gate-overlay {
          position: fixed; inset: 0; z-index: 9999;
          background: rgba(8,8,8,0.72);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          display: flex; align-items: center; justify-content: center; padding: 20px;
        }
        .fc-gate-box {
          background: ${C.card}; border: 1px solid #2e2e2e; border-radius: 22px;
          max-width: 400px; width: 100%;
          overflow: hidden; box-shadow: 0 40px 80px -16px rgba(0,0,0,0.7);
          animation: fcGatePop 0.3s cubic-bezier(0.16,1,0.3,1);
        }

        @media (max-width: 900px) {
          .fc-grid { grid-template-columns: 1fr 1fr !important; gap: 12px !important; }
          .fc-face { height: clamp(300px, 54vh, 460px); padding: 38px 26px; border-radius: 22px; }
          .deck-layer { border-radius: 22px; }
          .fc-question { font-size: 18px !important; }
          .fc-answer { font-size: 15.5px !important; }
        }
        @media (max-width: 600px) {
          .fc-grid { grid-template-columns: 1fr !important; gap: 12px !important; }
          .chapter-card { padding: 16px; border-radius: 18px; }
          .fc-face { height: clamp(280px, 48vh, 380px); padding: 34px 20px; border-radius: 20px; }
          .deck-layer { border-radius: 20px; }
          .fc-stage { max-width: 100%; }
          .fc-question { font-size: 16.5px !important; line-height: 1.55 !important; }
          .fc-answer { font-size: 14px !important; line-height: 1.6 !important; }
          .hide-mobile { display: none !important; }
          .action-btn { padding: 13px 0; font-size: 12.5px; border-radius: 13px; }
          .nav-arrow { width: 42px; height: 42px; }
          .fc-label { top: 16px; left: 18px; font-size: 9px; }
          .fc-index { top: 15px; right: 18px; font-size: 10px; }
          .fc-stats { grid-template-columns: repeat(3, 1fr) !important; }
        }
      `}</style>

      {/* Pro Gate Modal */}
      {showGate && (
        <div className="fc-gate-overlay" onClick={() => setShowGate(false)}>
          <div className="fc-gate-box" onClick={e => e.stopPropagation()}>
            <div style={{ padding: '26px 26px 0' }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: C.lime, color: '#0b0b0b', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Lock size={22} />
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(200,247,81,0.12)', color: C.lime, border: '1px solid rgba(200,247,81,0.25)', borderRadius: 8, padding: '3px 9px', fontSize: 10, fontWeight: 800, marginBottom: 10, letterSpacing: '0.06em' }}>
                <Zap size={9} fill="currentColor" /> PRO FEATURE
              </div>
              <h2 style={{ color: C.text, fontSize: 19, fontWeight: 800, margin: '0 0 7px', letterSpacing: -0.4 }}>Advanced Flashcards</h2>
              <p style={{ color: C.muted, fontSize: 12.5, lineHeight: 1.6, margin: 0 }}>Upgrade to unlock all chapters and study smarter.</p>
            </div>
            <div style={{ padding: '22px 26px 26px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  'All chapters for every subject',
                  'Unlimited flashcards & study sessions',
                  'Unlimited paper access',
                  'Deep analytics & rank predictor',
                ].map((f, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, fontWeight: 500, color: '#d8d8d8' }}>
                    <div style={{ width: 20, height: 20, borderRadius: 6, background: 'rgba(200,247,81,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Check size={11} color={C.lime} strokeWidth={3} />
                    </div>
                    {f}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 22 }}>
                <button
                  onClick={() => { setShowGate(false); if (onUpgrade) onUpgrade(); }}
                  style={{ width: '100%', padding: '13px 20px', background: C.lime, color: '#0b0b0b', border: 'none', borderRadius: 12, fontFamily: 'Plus Jakarta Sans,sans-serif', fontSize: 13.5, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s' }}
                >
                  <Zap size={15} /> Upgrade to Pro — ₹99/month
                </button>
                <button
                  onClick={() => setShowGate(false)}
                  style={{ background: 'none', border: 'none', color: C.faint, fontSize: 12.5, cursor: 'pointer', fontFamily: 'Plus Jakarta Sans,sans-serif', fontWeight: 600, padding: '8px 0' }}
                >
                  Maybe later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {view === "selection" ? (
        <div className="fc-fade" style={{ width: "100%", maxWidth: 1100, margin: "0 auto", paddingBottom: 40 }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 22, flexWrap: "wrap" }}>
            <MascotSticker name="doubts" size={72} alt="Eamy raising hand for doubts and recall" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1 style={{ margin: 0, color: C.text, fontSize: 23, fontWeight: 800, letterSpacing: -0.7 }}>
                Flashcards
              </h1>
              <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 12.5 }}>
                Flip, recall, repeat — master every formula.
              </p>
            </div>
            <div className="hide-mobile" style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 13px", borderRadius: 99, background: "rgba(200,247,81,0.08)", border: "1px solid rgba(200,247,81,0.2)", color: C.lime, fontSize: 11.5, fontWeight: 700 }}>
              <Sparkles size={13} /> {subjectPct}% mastered
            </div>
          </div>

          {/* Stats */}
          <div className="fc-stats" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 22 }}>
            {[
              { label: "Chapters", value: chapters.length, accent: meta.color },
              { label: "Cards",    value: totalCards,      accent: C.text },
              { label: "Mastered", value: `${subjectPct}%`, accent: meta.color },
            ].map((s, i) => (
              <div key={i} style={{
                padding: "14px 16px", borderRadius: 16,
                background: "linear-gradient(160deg, #1b1b1b, #151515)",
                border: `1px solid ${C.border}`,
                display: "flex", flexDirection: "column", gap: 4,
              }}>
                <span style={{ fontSize: 10.5, color: C.faint, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em" }}>{s.label}</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700, color: s.accent, lineHeight: 1.1 }}>{s.value}</span>
              </div>
            ))}
          </div>

          {/* Subject navigation */}
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 12, marginBottom: 18 }} className="fc-scroll-hide">
            {Object.keys(FLASHCARDS).map(s => {
              const m = SUBJECT_META[s];
              const isActive = s === subject;
              return (
                <button key={s} onClick={() => handleSubjectSelect(s)}
                  className={`subject-tab ${isActive ? 'active' : ''}`}>
                  <span style={{ color: isActive ? '#0b0b0b' : m.color }}>{m.icon}</span>
                  {s}
                </button>
              );
            })}
          </div>

          {/* Section label */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: C.muted }}>
              <Layers size={14} color={meta.color} />
              {subject} chapters
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.faint, fontWeight: 600 }}>
              {totalKnown}/{totalCards} cards mastered
            </div>
          </div>

          {/* Chapter cards */}
          <div className="fc-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
            {chapters.map((ch, i) => {
              const half = Math.ceil(chapters.length / 2);
              const isLocked = !isPro && i >= half;
              const chKnown = getKnownCount(subject, i, ch.cards);
              const chTotal = ch.cards.length;
              const chProg = chTotal > 0 ? Math.round((chKnown / chTotal) * 100) : 0;
              const isDone = chProg === 100 && chTotal > 0;

              return (
                <div key={i} className={`chapter-card ${isLocked ? 'locked' : ''}`} onClick={() => handleChapterSelect(i)}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
                    <span className="ch-num">{String(i + 1).padStart(2, "0")}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {isDone && (
                        <span style={{ display: "flex", alignItems: "center", gap: 4, background: meta.tint, color: meta.color, border: `1px solid ${meta.color}44`, borderRadius: 99, padding: "2px 8px", fontSize: 9, fontWeight: 800, letterSpacing: "0.05em" }}>
                          <Trophy size={9} /> DONE
                        </span>
                      )}
                      {isLocked && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: 'rgba(200,247,81,0.12)', color: C.lime, fontSize: 8.5, fontWeight: 800, padding: '2px 7px', borderRadius: 99, border: '1px solid rgba(200,247,81,0.25)', letterSpacing: 0.4 }}>
                          <Lock size={8} /> PRO
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 style={{ margin: 0, fontSize: 15, color: C.text, fontWeight: 700, lineHeight: 1.4, minHeight: 42 }}>
                    {ch.chapter}
                  </h3>

                  <div style={{ marginTop: "auto", paddingTop: 18 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 9 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: C.muted }}>
                        {chKnown}/{chTotal} mastered
                      </span>
                      {isLocked && (
                        <span style={{ fontSize: 10, color: C.faint, fontWeight: 600 }}>Unlock with Pro</span>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        position: "relative", flex: 1, height: 30, borderRadius: 9,
                        background: "#1b1b1b", border: `1px solid ${C.border}`, overflow: "hidden",
                      }}>
                        <div style={{
                          position: "absolute", inset: 0, pointerEvents: "none",
                          backgroundImage: "repeating-linear-gradient(90deg, transparent 0, transparent calc(25% - 1px), rgba(255,255,255,0.06) calc(25% - 1px), rgba(255,255,255,0.06) 25%)",
                        }} />
                        <div style={{
                          position: "relative", height: "100%", width: `${chProg > 0 ? Math.max(chProg, 3) : 0}%`, borderRadius: 9,
                          background: isLocked
                            ? "linear-gradient(90deg, #4a4a4aaa, #3a3a3a)"
                            : `linear-gradient(90deg, ${meta.color}aa, ${meta.color})`,
                          boxShadow: chProg > 0 ? `0 4px 16px ${isLocked ? "#00000066" : `${meta.color}55`}` : "none",
                          transition: "width 0.9s cubic-bezier(0.4,0,0.2,1)",
                        }} />
                      </div>
                      <span style={{
                        fontFamily: "'Space Grotesk',sans-serif", fontSize: 13, fontWeight: 700,
                        color: chProg > 0 && !isLocked ? meta.color : C.faint,
                        minWidth: 34, textAlign: "right", flexShrink: 0,
                      }}>
                        {chProg}%
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                      <span style={{ fontSize: 10.5, color: C.faint, fontWeight: 600 }}>
                        {chProg === 0 ? `${chTotal} cards to go` : chProg === 100 ? "Ready to review" : "Keep going"}
                      </span>
                      <div className="ch-arrow">
                        {isLocked ? <Lock size={12} /> : <Play size={11} fill="currentColor" />}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Cards view */
        <div className="fc-fade" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%", animationDelay: "0.06s" }}>

          {/* Header & progress */}
          <div style={{ width: "100%", maxWidth: 560, display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <button onClick={() => setView("selection")} title="Back to chapters" className="icon-btn">
              <ChevronLeft size={19} />
            </button>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: meta.color, background: meta.tint, border: `1px solid ${meta.color}33`, padding: "2px 7px", borderRadius: 6 }}>
                  {meta.icon && <span style={{ display: "flex", transform: "scale(0.62)", width: 11, height: 11, alignItems: "center", justifyContent: "center" }}>{meta.icon}</span>}
                  {subject}
                </span>
                <span style={{ fontSize: 10.5, color: C.faint, fontWeight: 600 }}>Chapter {chapterIdx + 1} of {chapters.length}</span>
              </div>
              <div style={{ color: C.text, fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chapter.chapter}</div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 11, fontWeight: 700, color: C.muted, padding: "0 10px", height: 42, display: "flex", alignItems: "center", borderRadius: 12, background: C.cardSoft, border: `1px solid ${C.border}` }}>
                {knownCount}/{cards.length}
              </span>
              <button onClick={resetChapter} title="Reset chapter"
                style={{ padding: "0 12px", height: 42, borderRadius: 12, border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", gap: 6, fontWeight: 600, transition: "all 0.15s", flexShrink: 0 }}>
                <RotateCcw size={13} /> <span className="hide-mobile" style={{ display: "inline-block" }}>Reset</span>
              </button>
            </div>
          </div>

          {/* Thin progress rail */}
          <div style={{ width: "100%", maxWidth: 560, height: 3, background: "#232323", borderRadius: 2, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ height: "100%", width: `${progress}%`, background: `linear-gradient(90deg, ${meta.color}88, ${meta.color})`, borderRadius: 2, transition: "width 0.5s cubic-bezier(0.22,1,0.36,1)" }} />
          </div>

          {/* The deck */}
          <div className="fc-stage" style={{ marginBottom: 22 }}>
            <div className="deck-layer l2" />
            <div className="deck-layer l1" />

            <div className={`fc-flip-inner ${flipped ? "is-flipped" : ""}`}
              onClick={() => setFlipped(f => !f)}
              key={`${subject}-${chapterIdx}-${cardIdx}`}>

              {/* Front — question */}
              <div className="fc-face fc-face-front">
                <div className="fc-grid-lines" />
                <div className="fc-orbit" style={{ width: 260, height: 260, top: -90, right: -80 }} />
                <div className="fc-orbit" style={{ width: 150, height: 150, bottom: -60, left: -40, animationDelay: "1.6s" }} />

                <div className="fc-label" style={{ color: C.faint }}>
                  <BookOpen size={12} /> Question
                </div>
                <div className="fc-index" style={{ color: C.faint }}>
                  {String(cardIdx + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}
                </div>

                <p className="fc-question" style={{ margin: 0, color: C.text, fontSize: 20, fontWeight: 600, lineHeight: 1.6, zIndex: 1, maxWidth: 440 }}>
                  {card.front}
                </p>

                <div style={{ position: "absolute", bottom: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: C.faint, fontWeight: 700, letterSpacing: "0.02em" }}>
                  <ChevronRight size={13} style={{ animation: "fcNudge 2s ease-in-out infinite" }} /> Tap to reveal answer
                </div>
              </div>

              {/* Back — answer */}
              <div className="fc-face fc-face-back">
                <div style={{ position: "absolute", top: -70, right: -70, width: 220, height: 220, borderRadius: "50%", background: "rgba(11,11,11,0.05)", pointerEvents: "none" }} />
                <div style={{ position: "absolute", bottom: -50, left: -50, width: 160, height: 160, borderRadius: "50%", background: "rgba(11,11,11,0.04)", pointerEvents: "none" }} />

                <div className="fc-label" style={{ color: "rgba(11,11,11,0.62)" }}>
                  <Check size={12} strokeWidth={3} /> Answer
                </div>
                <div className="fc-index" style={{ color: "rgba(11,11,11,0.5)" }}>
                  {String(cardIdx + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}
                </div>

                <p className="fc-answer" style={{ margin: 0, color: "#0b0b0b", fontSize: 17, fontWeight: 500, lineHeight: 1.7, zIndex: 1, maxWidth: 450 }}>
                  {card.back}
                </p>

                <div style={{ position: "absolute", bottom: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: "rgba(11,11,11,0.5)", fontWeight: 700 }}>
                  <RotateCcw size={12} /> Tap to flip back
                </div>
              </div>
            </div>
          </div>

          {/* Pips */}
          <div style={{ width: "100%", maxWidth: 560, display: "flex", alignItems: "center", gap: 5, marginBottom: 18, justifyContent: "center", flexWrap: "wrap", padding: "0 12px" }}>
            {cards.map((_, i) => {
              const k = known[key(subject, chapterIdx, i)];
              return (
                <div key={i} className="pip"
                  onClick={() => { setCardIdx(i); setFlipped(false); }}
                  style={{
                    width: i === cardIdx ? 28 : 14,
                    background: k === true ? meta.color : k === false ? "#f08787" : i === cardIdx ? C.text : "#2f2f2f",
                    height: i === cardIdx ? 8 : 6,
                  }} />
              );
            })}
          </div>

          {/* Controls */}
          <div style={{ width: "100%", maxWidth: 560 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button className="nav-arrow" disabled={cardIdx === 0} onClick={() => setCardIdx(c => c - 1)}>
                <ChevronLeft size={22} />
              </button>

              <div style={{ flex: 1, display: "flex", gap: 10 }}>
                {flipped ? (
                  <>
                    <button className="action-btn" onClick={() => markKnown(false)}
                      style={{ background: "rgba(240,135,135,0.1)", color: "#f08787", border: "1px solid rgba(240,135,135,0.28)" }}>
                      <RotateCcw size={15} /> Review
                    </button>
                    <button className="action-btn" onClick={() => markKnown(true)}
                      style={{ background: C.lime, color: "#0b0b0b", border: `1px solid ${C.lime}`, boxShadow: "0 12px 28px -14px rgba(200,247,81,0.8)" }}>
                      <Check size={17} strokeWidth={3} /> Got it
                    </button>
                  </>
                ) : (
                  <button className="action-btn" onClick={() => setFlipped(true)}
                    style={{ background: "#242424", color: C.text, border: `1px solid #333` }}>
                    Show answer <ArrowRight size={15} />
                  </button>
                )}
              </div>

              <button className="nav-arrow" disabled={cardIdx === cards.length - 1} onClick={() => setCardIdx(c => c + 1)}>
                <ChevronRight size={22} />
              </button>
            </div>

            {/* Keyboard hints */}
            <div className="hide-mobile" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginTop: 16, fontSize: 10.5, color: C.faint, fontWeight: 600 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span className="fc-key">Space</span> flip</span>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span className="fc-key">←</span><span className="fc-key">→</span> navigate</span>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span className="fc-key">2</span> got it</span>
            </div>
          </div>

          {/* Chapter complete */}
          {progress === 100 && (
            <div className="fc-fade" style={{ width: "100%", maxWidth: 560, marginTop: 20, padding: "16px 20px", background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.3)", borderRadius: 16, display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", background: C.lime, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Trophy size={19} color="#0b0b0b" />
              </div>
              <div>
                <div style={{ color: C.lime, fontSize: 14, fontWeight: 800 }}>Chapter mastered</div>
                <div style={{ color: C.muted, fontSize: 11.5, marginTop: 3 }}>
                  All {cards.length} cards done.{' '}
                  <span style={{ cursor: "pointer", textDecoration: "underline", marginLeft: 4, fontWeight: 700, color: C.text }}
                    onClick={() => { setView("selection"); }}>
                    Back to chapters
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-4px); }
          60% { transform: translateY(-2px); }
        }
      `}</style>
    </div>
  );
}

export default FlashcardsPage;
