import { useState, useEffect } from "react";
import { FileText, Timer, BookOpen, Lock, Zap, ArrowRight } from "lucide-react";
import { PAPER_SETS } from "../data/paperSets.js";
import { isPaperAvailable, cachedPaperOverrides, fetchPaperOverrides } from "../lib/adminStore.js";
import { cachedCustomPapers, fetchCustomPapers, mergePapers } from "../lib/papersStore.js";
import { MascotSticker } from "../components/MascotSticker.jsx";

const FREE_PAPER_LIMIT = 3;

const C = {
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
};

function PapersPage({ sessions, onStart, plan = 'free', onUpgrade }) {
  const [filter, setFilter] = useState("All");
  const [overrides, setOverrides] = useState(cachedPaperOverrides);
  const [customPapers, setCustomPapers] = useState(cachedCustomPapers);

  // Refresh the admin's live/hidden paper settings & custom PYQ papers from the database.
  useEffect(() => {
    let alive = true;
    Promise.all([fetchPaperOverrides(), fetchCustomPapers()])
      .then(([o, c]) => {
        if (!alive) return;
        setOverrides(o || {});
        setCustomPapers(Array.isArray(c) ? c : []);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const isPro = plan === 'pro' || plan === 'annual';
  const allPapers = mergePapers(PAPER_SETS, customPapers);
  const dynamicYears = [...new Set(allPapers.map((p) => String(p.year)))].sort((a, b) => Number(b) - Number(a));
  const years = ["All", ...dynamicYears];
  const solved = new Set(sessions.map(s => s.paperId));
  const visiblePapers = allPapers.filter((p) => isPaperAvailable(p, overrides));
  const filtered = filter === "All" ? visiblePapers : visiblePapers.filter(p => p.year === filter);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyAttempts = sessions.filter(s => String(s.date || '').startsWith(currentMonth)).length;

  return (
    <main style={{ color: C.text, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
      <style>{`
        .papers-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px; }
        .paper-card {
          background: ${C.card}; border: 1px solid ${C.border}; border-radius: 18px;
          padding: 18px; position: relative; overflow: hidden;
          display: flex; flex-direction: column; gap: 14px;
          transition: border-color 0.2s, transform 0.2s;
        }
        .paper-card:hover { border-color: #3a3a3a; transform: translateY(-2px); }
        .paper-card.locked:hover { transform: none; }
        .paper-start {
          width: 100%; padding: 11px; border: none; border-radius: 10px;
          background: ${C.lime}; color: #0b0b0b; font-family: 'Plus Jakarta Sans',sans-serif;
          font-size: 13px; font-weight: 800; cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 6px;
          transition: background 0.2s, transform 0.2s;
        }
        .paper-start:hover { background: #d6ff63; }
        .paper-start.done { background: #232323; color: ${C.text}; }
        .year-pill {
          font-size: 9.5px; font-weight: 700; padding: 3px 9px; border-radius: 99px;
          background: rgba(200,247,81,0.13); color: ${C.lime}; border: 1px solid rgba(200,247,81,0.22);
        }
        .shift-pill {
          font-size: 9.5px; font-weight: 600; padding: 3px 9px; border-radius: 99px;
          background: #232323; color: ${C.muted}; border: 1px solid #2e2e2e;
        }
        .done-pill {
          font-size: 9.5px; font-weight: 700; padding: 3px 9px; border-radius: 99px;
          background: rgba(200,247,81,0.13); color: ${C.lime};
        }
        .year-filter {
          padding: 7px 16px; border-radius: 99px; border: 1px solid #2b2b2b;
          background: transparent; color: ${C.muted}; font-size: 12px; font-weight: 600;
          cursor: pointer; font-family: 'Plus Jakarta Sans',sans-serif; transition: all 0.15s;
        }
        .year-filter:hover { border-color: #444; color: ${C.text}; }
        .year-filter.active { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; font-weight: 800; }
        .locked-veil {
          position: absolute; inset: 0; z-index: 2; border-radius: 18px;
          background: rgba(17,17,17,0.94); backdrop-filter: blur(2px);
          -webkit-backdrop-filter: blur(2px);
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 11px;
        }
        .free-banner {
          display: flex; align-items: center; gap: 10px; flex-wrap: nowrap;
          background: rgba(200,247,81,0.07); border: 1px solid rgba(200,247,81,0.22);
          border-radius: 12px; padding: 9px 14px;
        }
        .free-banner-text { font-size: 11.5px; color: #d8d8d8; font-weight: 600; white-space: nowrap; }
        @media (max-width: 900px) {
          .papers-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
          .paper-card { border-radius: 16px; padding: 16px; }
          .locked-veil { border-radius: 16px; }
        }
        @media (max-width: 560px) {
          .papers-grid { grid-template-columns: 1fr; }
          .free-banner { width: 100%; justify-content: space-between; padding: 9px 12px; }
        }
        .unlock-btn {
          display: flex; align-items: center; gap: 6px;
          background: ${C.lime}; color: #0b0b0b; border: none; border-radius: 9px;
          padding: 8px 15px; font-size: 11.5px; font-weight: 800; cursor: pointer;
          font-family: 'Plus Jakarta Sans',sans-serif; transition: background 0.2s;
        }
        .unlock-btn:hover { background: #d6ff63; }
      `}</style>

      {/* Header */}
      <div style={{ position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, marginBottom: 20, paddingRight: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'relative', zIndex: 1 }}>
          <MascotSticker name="hero" size={72} alt="Eamy holding question paper" />
          <div>
            <h1 style={{ margin: "0 0 5px", color: C.text, fontSize: 23, fontWeight: 800, letterSpacing: -0.7 }}>Previous Year Papers</h1>
            <p style={{ margin: 0, color: C.muted, fontSize: 12.5 }}>Practice official TG EAMCET papers from past years</p>
          </div>
        </div>
        {!isPro && (
          <div className="free-banner">
            <Lock size={13} color={C.lime} style={{ flexShrink: 0 }} />
            <span className="free-banner-text">
              Free plan: {Math.min(monthlyAttempts, FREE_PAPER_LIMIT)}/{FREE_PAPER_LIMIT} papers this month
            </span>
            <button onClick={onUpgrade} className="unlock-btn">
              <Zap size={11} /> Unlock All
            </button>
          </div>
        )}
      </div>

      {/* Filter pills */}
      <div style={{ display: "flex", gap: 7, marginBottom: 20, flexWrap: "wrap" }}>
        {years.map(y => (
          <button key={y} className={`year-filter ${filter === y ? 'active' : ''}`} onClick={() => setFilter(y)}>
            {y}
          </button>
        ))}
      </div>

      <div className="papers-grid">
        {filtered.map((paper) => {
          const done = solved.has(paper.id);
          const paperSessions = sessions.filter(s => s.paperId === paper.id);
          const best = paperSessions.length ? Math.max(...paperSessions.map(s => Math.round((s.correct / s.total) * 100))) : null;
          // Free access is a monthly allowance, not a permanent first-three list.
          const isLocked = !isPro && monthlyAttempts >= FREE_PAPER_LIMIT;

          return (
            <div key={paper.id} className={`paper-card ${isLocked ? 'locked' : ''}`} style={{ opacity: isLocked ? 0.85 : 1 }}>
              {isLocked && (
                <div className="locked-veil">
                  <Lock size={22} color={C.lime} />
                  <p style={{ margin: 0, fontSize: 12.5, color: C.text, fontWeight: 700 }}>Pro only</p>
                  <button onClick={onUpgrade} className="unlock-btn">
                    <Zap size={12} /> Upgrade to Pro
                  </button>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", gap: 6, marginBottom: 9, flexWrap: "wrap" }}>
                    <span className="year-pill">{paper.year}</span>
                    <span className="shift-pill">{paper.shift}</span>
                    {done && <span className="done-pill">Done</span>}
                  </div>
                  <h3 style={{ margin: 0, color: C.text, fontSize: 14, fontWeight: 600, lineHeight: 1.45 }}>{paper.label}</h3>
                </div>
                {best !== null && (
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 17, fontWeight: 700, color: C.lime, fontFamily: "'Space Grotesk',sans-serif" }}>{best}%</div>
                    <div style={{ fontSize: 9, color: C.faint }}>Best</div>
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <span style={{ color: C.muted, fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                  <FileText size={11} /> {paper.questions} Qs
                </span>
                <span style={{ color: C.muted, fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                  <Timer size={11} /> {paper.duration} min
                </span>
                <span style={{ color: C.muted, fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                  <BookOpen size={11} /> {paper.subjects.length} subjects
                </span>
              </div>

              <button
                className={`paper-start ${done ? 'done' : ''}`}
                disabled={isLocked}
                onClick={() => !isLocked && onStart(paper)}
                style={isLocked ? { cursor: 'not-allowed', opacity: 0.6 } : {}}
              >
                {isLocked ? <><Lock size={13} /> Pro only</> : done ? <>Retake <ArrowRight size={13} /></> : <>Start <ArrowRight size={13} /></>}
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}

export default PapersPage;
