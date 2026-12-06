import { useState, useEffect } from "react";
import { FLASHCARDS } from "../data/flashcards.js";
import {
  Atom, FlaskConical, Compass, ChevronLeft, ChevronRight,
  RotateCcw, Check, BookOpen, Brain, Trophy, Layers, Play, Lock, Zap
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
  Physics:     { color: "#c8f751", icon: <Atom size={16} />,         tint: "rgba(200,247,81,0.12)" },
  Chemistry:   { color: "#7dd3fc", icon: <FlaskConical size={16} />, tint: "rgba(125,211,252,0.12)" },
  Mathematics: { color: "#fbbf77", icon: <Compass size={16} />,      tint: "rgba(251,191,119,0.12)" },
};

// First half of chapters are free for all subjects, second half requires Pro

function FlashcardsPage({ plan = 'free', onUpgrade }) {
  const isPro = plan === 'pro' || plan === 'annual';
  const [view, setView]               = useState("selection");
  const [subject, setSubject]         = useState("Physics");
  const [chapterIdx, setChapterIdx]   = useState(0);
  const [cardIdx, setCardIdx]         = useState(0);
  const [flipped, setFlipped]         = useState(false);
  const [known, setKnown]             = useState({});
  const [showGate, setShowGate]       = useState(false);

  const chapters = FLASHCARDS[subject];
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
    const half = Math.ceil(FLASHCARDS[subject].length / 2);
    if (!isPro && i >= half) {
      setShowGate(true);
      return;
    }
    setChapterIdx(i);
    setView("cards");
  };

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", flexDirection: "column", height: "100%", color: C.text }}>
      <style>{`
        @keyframes fcFadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes flipIn  { from{opacity:0;transform:rotateY(-90deg) scale(0.95)} to{opacity:1;transform:rotateY(0deg) scale(1)} }
        @keyframes fcGatePop { from{opacity:0;transform:scale(0.92) translateY(16px)} to{opacity:1;transform:scale(1) translateY(0)} }

        .fc-fade  { animation: fcFadeUp 0.32s ease both; }
        .fc-flip  { animation: flipIn 0.28s ease both; }

        .subject-tab {
          padding: 9px 18px; border-radius: 30px; cursor: pointer;
          font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13px; font-weight: 700;
          transition: all 0.18s; display: flex; align-items: center; gap: 8px; flex-shrink: 0;
          background: ${C.cardSoft}; border: 1px solid ${C.border}; color: ${C.muted};
        }
        .subject-tab:hover { border-color: #3d3d3d; color: ${C.text}; }
        .subject-tab.active { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; }

        .chapter-card {
          padding: 18px; background: ${C.card}; border: 1px solid ${C.border};
          border-radius: 18px; cursor: pointer; transition: all 0.22s;
          display: flex; flex-direction: column;
        }
        .chapter-card:hover { border-color: #3d3d3d; transform: translateY(-3px); }
        .chapter-card.locked { opacity: 0.7; }

        .fc-scroll-hide::-webkit-scrollbar { display: none; }
        .fc-scroll-hide { -ms-overflow-style: none; scrollbar-width: none; }

        .fc-card-wrap { perspective: 1200px; width: 100%; max-width: 520px; margin: 0 auto; }
        .fc-card {
          height: 62vh; min-height: 400px; max-height: 600px;
          border-radius: 26px; padding: 40px 32px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
          cursor: pointer; transition: box-shadow 0.25s, transform 0.25s; user-select: none;
          position: relative; overflow: hidden;
        }
        .fc-card:hover { transform: translateY(-4px); }

        .nav-arrow {
          width: 42px; height: 42px; border-radius: 50%; border: 1px solid ${C.border};
          background: ${C.cardSoft}; display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: all 0.15s; color: ${C.text}; flex-shrink: 0;
        }
        .nav-arrow:hover:not(:disabled) { background: #222; border-color: #3d3d3d; }
        .nav-arrow:disabled { opacity: 0.3; cursor: not-allowed; }

        .action-btn {
          flex: 1; padding: 13px 0; border-radius: 14px; font-weight: 800;
          font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13.5px; cursor: pointer;
          transition: all 0.18s; display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .action-btn:hover { transform: translateY(-2px); }

        .pip { width: 8px; height: 8px; border-radius: 50%; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); flex-shrink: 0; cursor: pointer; }
        .pip:hover { transform: scale(1.5); }

        .icon-btn {
          width: 40px; height: 40px; border-radius: 11px; border: 1px solid ${C.border};
          background: ${C.cardSoft}; color: ${C.muted}; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s; flex-shrink: 0;
        }
        .icon-btn:hover { border-color: #3d3d3d; color: ${C.text}; }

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
          .fc-card { height: 58vh; min-height: 360px; padding: 30px 24px; border-radius: 20px; }
          .fc-card-question { font-size: 18px !important; }
        }
        @media (max-width: 600px) {
          .fc-grid { grid-template-columns: 1fr !important; gap: 12px !important; }
          .chapter-card { padding: 16px; border-radius: 16px; }
          .fc-card { height: 56vh; min-height: 320px; padding: 26px 18px; }
          .fc-card-question { font-size: 16px !important; }
          .fc-card-answer { font-size: 14px !important; }
          .hide-mobile { display: none !important; }
          .action-btn { padding: 12px 0; font-size: 12.5px; }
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
                  <Zap size={15} /> Upgrade to Pro — ₹199/month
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
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
            <div style={{ width: 44, height: 44, borderRadius: 13, background: C.lime, display: "flex", alignItems: "center", justifyContent: "center", color: "#0b0b0b", flexShrink: 0 }}>
              <Brain size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ margin: 0, color: C.text, fontSize: 23, fontWeight: 800, letterSpacing: -0.7 }}>Flashcards</h1>
              <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 12.5 }}>
                Pick a chapter and tap through cards to revise.
              </p>
            </div>
          </div>

          {/* Subject navigation */}
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 12, marginBottom: 20 }} className="fc-scroll-hide">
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
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 18 }}>
                    <h3 style={{ margin: 0, fontSize: 15, color: C.text, fontWeight: 700, lineHeight: 1.4, flex: 1 }}>
                      {ch.chapter}
                      {isLocked && (
                        <span style={{ marginLeft: 8, display: 'inline-flex', alignItems: 'center', gap: 3, background: 'rgba(200,247,81,0.12)', color: C.lime, fontSize: 8.5, fontWeight: 800, padding: '2px 7px', borderRadius: 99, border: '1px solid rgba(200,247,81,0.25)', verticalAlign: 'middle', letterSpacing: 0.4 }}>
                          <Lock size={8} /> PRO
                        </span>
                      )}
                    </h3>
                    <div style={{
                      width: 28, height: 28, borderRadius: 9,
                      background: isDone ? meta.tint : '#232323',
                      border: `1px solid ${isDone ? meta.color + '44' : C.border}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: isDone ? meta.color : C.faint, flexShrink: 0,
                    }}>
                      {isDone ? <Trophy size={13} /> : <Layers size={13} />}
                    </div>
                  </div>

                  <div style={{ flex: 1, minHeight: 8 }} />

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, fontWeight: 600, color: C.muted, marginBottom: 8 }}>
                      <span>{chKnown} of {chTotal} mastered</span>
                      <span style={{ color: chProg > 0 ? meta.color : C.faint }}>{chProg}%</span>
                    </div>
                    <div style={{ width: "100%", height: 5, background: "#262626", borderRadius: 3, overflow: "hidden", marginBottom: 14 }}>
                      <div style={{ width: `${chProg}%`, height: "100%", background: meta.color, borderRadius: 3 }} />
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 11, color: C.faint, fontWeight: 500 }}>{chTotal} cards</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, color: meta.color, fontSize: 12, fontWeight: 700 }}>
                        {chProg === 0 ? "Start" : chProg === 100 ? "Review" : "Continue"} <Play size={11} fill="currentColor" />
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
        <div className="fc-fade" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%", animationDelay: "0.1s" }}>

          {/* Header & progress */}
          <div style={{ width: "100%", maxWidth: 520, display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <button onClick={() => setView("selection")} title="Back to chapters" className="icon-btn">
              <ChevronLeft size={19} />
            </button>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: C.text, fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chapter.chapter}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                <div style={{ flex: 1, height: 4, background: "#262626", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${progress}%`, background: meta.color, borderRadius: 2, transition: "width 0.4s ease" }} />
                </div>
                <span style={{ fontSize: 10, color: C.faint, fontWeight: 700, fontFamily: "'Space Mono',monospace" }}>{knownCount}/{cards.length}</span>
              </div>
            </div>

            <button onClick={resetChapter} title="Reset chapter"
              style={{ padding: "0 12px", height: 40, borderRadius: 11, border: `1px solid ${C.border}`, background: C.cardSoft, color: C.muted, cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", gap: 6, fontWeight: 600, transition: "all 0.15s", flexShrink: 0 }}>
              <RotateCcw size={13} /> <span className="hide-mobile" style={{ display: "inline-block" }}>Reset</span>
            </button>
          </div>

          {/* The card */}
          <div className="fc-card-wrap" style={{ marginBottom: 20 }}>
            <div className="fc-card fc-flip" key={`${subject}-${chapterIdx}-${cardIdx}-${flipped}`}
              onClick={() => setFlipped(f => !f)}
              style={{
                background: flipped ? C.lime : "linear-gradient(160deg, #1e1e1e, #121212)",
                border: `1px solid ${flipped ? C.lime : C.border}`,
                boxShadow: flipped ? "0 20px 50px rgba(200,247,81,0.14)" : "0 14px 36px rgba(0,0,0,0.45)",
              }}>

              <div style={{ position: "absolute", top: -40, right: -40, width: 180, height: 180, borderRadius: "50%", background: flipped ? "rgba(11,11,11,0.06)" : "rgba(200,247,81,0.05)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: -20, left: -20, width: 100, height: 100, borderRadius: "50%", background: flipped ? "rgba(11,11,11,0.04)" : "rgba(255,255,255,0.02)", pointerEvents: "none" }} />

              <div style={{ position: "absolute", top: 18, left: 22, fontSize: 9.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1.4, color: flipped ? "rgba(11,11,11,0.6)" : C.faint, display: "flex", alignItems: "center", gap: 6 }}>
                {flipped ? <Check size={12} /> : <BookOpen size={12} />}
                {flipped ? "Answer" : "Question"} · {cardIdx + 1}/{cards.length}
              </div>

              {!flipped ? (
                <p className="fc-card-question" style={{ margin: 0, color: C.text, fontSize: 20, fontWeight: 600, lineHeight: 1.6, zIndex: 1 }}>
                  {card.front}
                </p>
              ) : (
                <div style={{ width: "100%", zIndex: 1 }}>
                  <p className="fc-card-answer" style={{ margin: 0, color: "#0b0b0b", fontSize: 17, fontWeight: 500, lineHeight: 1.7 }}>
                    {card.back}
                  </p>
                </div>
              )}

              {!flipped && (
                <div style={{ position: "absolute", bottom: 18, fontSize: 10.5, color: C.faint, display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                  <ChevronRight size={13} style={{ animation: 'bounce 2s infinite' }} /> Tap to flip
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div style={{ width: "100%", maxWidth: 520 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 18, justifyContent: "center", flexWrap: "wrap", padding: "0 12px", maxHeight: 40, overflow: "hidden" }}>
              {cards.map((_, i) => {
                const k = known[key(subject, chapterIdx, i)];
                return (
                  <div key={i} className="pip"
                    onClick={() => { setCardIdx(i); setFlipped(false); }}
                    style={{
                      width: i === cardIdx ? 26 : 8,
                      borderRadius: i === cardIdx ? 4 : "50%",
                      background: k === true ? meta.color : k === false ? "#f08787" : i === cardIdx ? C.text : "#333"
                    }} />
                );
              })}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button className="nav-arrow" disabled={cardIdx === 0} onClick={() => setCardIdx(c => c - 1)}>
                <ChevronLeft size={22} />
              </button>

              <div style={{ flex: 1, display: "flex", gap: 10 }}>
                {flipped ? (
                  <>
                    <button className="action-btn" onClick={() => markKnown(false)}
                      style={{ background: "rgba(240,135,135,0.12)", color: "#f08787", border: "1px solid rgba(240,135,135,0.3)" }}>
                      <RotateCcw size={15} /> Review
                    </button>
                    <button className="action-btn" onClick={() => markKnown(true)}
                      style={{ background: C.lime, color: "#0b0b0b", border: `1px solid ${C.lime}` }}>
                      <Check size={17} /> Got it
                    </button>
                  </>
                ) : (
                  <button className="action-btn" onClick={() => setFlipped(true)}
                    style={{ background: "#232323", color: C.text, border: `1px solid #333` }}>
                    Show answer
                  </button>
                )}
              </div>

              <button className="nav-arrow" disabled={cardIdx === cards.length - 1} onClick={() => setCardIdx(c => c + 1)}>
                <ChevronRight size={22} />
              </button>
            </div>
          </div>

          {/* Chapter complete */}
          {progress === 100 && (
            <div className="fc-fade" style={{ width: "100%", maxWidth: 520, marginTop: 20, padding: "16px 20px", background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.3)", borderRadius: 16, display: "flex", alignItems: "center", gap: 14 }}>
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
