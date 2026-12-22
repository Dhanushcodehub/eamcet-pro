import { useState, useEffect, useRef } from "react";
import { PenTool, Timer, Flag, Check, X, SkipForward, Zap, FileText } from "lucide-react";
import { QUESTION_BANK } from "../data/index.js";
import { fetchPaperQuestions } from "../lib/papersStore.js";

const C = {
  bg: "#0f0f0f",
  soft: "#141414",
  card: "#191919",
  border: "#272727",
  lime: "#c8f751",
  limeDim: "rgba(200,247,81,0.10)",
  limeBorder: "rgba(200,247,81,0.35)",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
  danger: "#f87171",
  warn: "#f5b544",
};

function ExamPage({ paper, onSubmit, onExit }) {
  const [remoteBank, setRemoteBank] = useState(() => (paper.custom ? null : QUESTION_BANK[paper.id] || null));
  const [loadingBank, setLoadingBank] = useState(() => Boolean(paper.custom || !QUESTION_BANK[paper.id]));
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(paper.duration * 60);
  const [showConfirm, setShowConfirm] = useState(false);
  const [flagged, setFlagged] = useState(new Set());
  const timerRef = useRef();

  useEffect(() => {
    let alive = true;
    // Always check Firestore for custom/overridden questions so edits in /admin go live immediately.
    fetchPaperQuestions(paper.id, QUESTION_BANK)
      .then((bank) => {
        if (!alive) return;
        setRemoteBank(bank || QUESTION_BANK[paper.id] || null);
      })
      .finally(() => {
        if (alive) setLoadingBank(false);
      });
    return () => { alive = false; };
  }, [paper.id]);

  const activeBank = remoteBank || QUESTION_BANK[paper.id] || {};
  const allQs = paper.subjects.flatMap(subj =>
    (activeBank[subj] || []).map(q => ({ ...q, subject: subj }))
  );

  const handleSubmit = () => {
    clearInterval(timerRef.current);
    let correct = 0;
    const subjectBreakdown = {};
    const questionResults = allQs.map(q => {
      const subj = q.subject;
      if (!subjectBreakdown[subj]) subjectBreakdown[subj] = { correct: 0, total: 0, wrong: 0, skipped: 0 };
      subjectBreakdown[subj].total++;
      const userAns = answers[q.id];
      const isCorrect = userAns === q.ans;
      if (userAns === undefined) subjectBreakdown[subj].skipped++;
      else if (isCorrect) { correct++; subjectBreakdown[subj].correct++; }
      else subjectBreakdown[subj].wrong++;
      return { ...q, userAnswer: userAns, isCorrect, subject: subj };
    });
    onSubmit({
      correct, total: allQs.length, subjectBreakdown, questionResults,
      timeTaken: paper.duration * 60 - timeLeft, paperLabel: paper.label,
    });
  };

  useEffect(() => {
    if (allQs.length === 0) return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current); handleSubmit(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [allQs.length]);

  // Loading remote questions for a custom/updated paper
  if (loadingBank && allQs.length === 0) {
    return (
      <main style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, color: C.muted }}>
        <div style={{ width: 32, height: 32, border: "3px solid #262626", borderTopColor: C.lime, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <style>{"@keyframes spin { to { transform: rotate(360deg); } }"}</style>
        <span>Loading {paper.label}…</span>
      </main>
    );
  }

  // Guard: no questions yet
  if (allQs.length === 0) {
    return (
      <main style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 32, textAlign: "center" }}>
        <h1 style={{ position: 'absolute', width: '1px', height: '1px', padding: '0', margin: '-1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', border: '0' }}>TS EAMCET Mock Test Practice - {paper.label}</h1>
        <div style={{ width:64, height:64, borderRadius:18, background: C.limeDim, border: `1px solid ${C.limeBorder}`, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:8 }}>
          <FileText size={30} color={C.lime} />
        </div>
        <h2 style={{ margin: 0, color: C.text, fontSize: 22, fontWeight: 700 }}>Questions Coming Soon</h2>
        <p style={{ margin: 0, color: C.muted, fontSize: 14, maxWidth: 380, lineHeight: 1.6 }}>
          The question set for <strong style={{ color: C.text }}>{paper.label}</strong> hasn't been added yet. Check back later!
        </p>
        <button onClick={onExit} style={{ marginTop: 8, padding: "11px 28px", background: C.lime, border: "none", borderRadius: 10, color: "#0b0b0b", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
          ← Back to Papers
        </button>
      </main>
    );
  }

  const q = allQs[current];
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const answered = Object.keys(answers).length;
  const isLow = timeLeft < 600;
  const progress = Math.round((answered / allQs.length) * 100);

  const subjectColors = { Physics: "#7dafff", Chemistry: "#4ade80", Mathematics: "#f5b544", Biology: "#f472b6" };
  const diffColors = {
    Easy:   { bg: "rgba(74,222,128,0.10)", color: "#4ade80" },
    Medium: { bg: "rgba(245,181,68,0.10)", color: "#f5b544" },
    Hard:   { bg: "rgba(248,113,113,0.10)", color: "#f87171" },
  };

  return (
    <main style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", flexDirection: "column" }}>
      <h1 style={{ position: 'absolute', width: '1px', height: '1px', padding: '0', margin: '-1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', border: '0' }}>TS EAMCET Live Mock Test - {paper.label}</h1>
      <style>{`
        * { box-sizing: border-box; }

        .exam-layout { display: flex; flex: 1; overflow: hidden; }
        .exam-main   { flex: 1; padding: 36px 44px; overflow-y: auto; }
        .exam-side   { width: 272px; background: ${C.soft}; border-left: 1px solid ${C.border}; padding: 24px 18px; overflow-y: auto; flex-shrink: 0; }

        .opt-btn { display: flex; align-items: flex-start; gap: 14px; width: 100%; text-align: left; padding: 16px 20px; border-radius: 14px; font-size: 14px; line-height: 1.55; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: all 0.18s ease; border: 1.5px solid ${C.border}; background: ${C.card}; color: ${C.text}; }
        .opt-btn:hover { border-color: ${C.limeBorder}; background: #1e1e1e; transform: translateX(3px); }
        .opt-btn.selected { border-color: ${C.lime}; background: ${C.limeDim}; color: ${C.text}; }

        .q-nav-btn { aspect-ratio: 1; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; font-family: 'Space Grotesk', sans-serif; border: 1.5px solid transparent; transition: all 0.15s; }
        .q-nav-btn:hover { transform: scale(1.08); }

        .exam-progress-bar { height: 3px; background: ${C.border}; }
        .exam-progress-fill { height: 100%; background: linear-gradient(90deg, ${C.lime}, #a8d43a); border-radius: 99px; transition: width 0.4s ease; }

        .exam-submit { transition: transform 0.15s, box-shadow 0.15s; }
        .exam-submit:hover { transform: translateY(-1px); box-shadow: 0 8px 22px rgba(200,247,81,0.25); }

        @media (max-width: 900px) {
          .exam-layout { flex-direction: column; overflow-y: auto; overflow-x: hidden; }
          .exam-main   { padding: 20px 16px; overflow: visible; flex: none; }
          .exam-side   { width: 100%; border-left: none; border-top: 1px solid ${C.border}; order: 2; flex: none; height: auto; }
        }
        @media (max-width: 600px) {
          .exam-main { padding: 16px 12px; }
          .opt-btn { font-size: 13px; padding: 13px 15px; gap: 10px; }
          .exam-header { flex-direction: column !important; align-items: flex-start !important; height: auto !important; padding: 14px 16px !important; gap: 12px !important; }
          .exam-header-right { width: 100% !important; justify-content: space-between !important; }
          .q-nav-actions { flex-wrap: wrap !important; gap: 8px !important; }
        }
      `}</style>

      {/* Top Header */}
      <div className="exam-header" style={{ background: C.soft, borderBottom: `1px solid ${C.border}`, padding: "0 28px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 62, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: C.lime, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <PenTool size={16} color="#0b0b0b" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: C.text, fontSize: 14, fontWeight: 700, letterSpacing: -0.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{paper.label}</div>
            <div style={{ color: C.muted, fontSize: 11, marginTop: 1 }}>
              {answered} of {allQs.length} answered
              {flagged.size > 0 && <span style={{ marginLeft: 8, color: C.warn }}>• {flagged.size} flagged</span>}
            </div>
          </div>
        </div>

        <div className="exam-header-right" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 18px", borderRadius: 12, border: `1.5px solid ${isLow ? "rgba(248,113,113,0.45)" : C.border}`, background: isLow ? "rgba(248,113,113,0.08)" : "#0f0f0f" }}>
            <Timer size={15} color={isLow ? C.danger : C.lime} />
            <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 19, fontWeight: 700, color: isLow ? C.danger : C.lime, letterSpacing: 1 }}>
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
          </div>
          <button onClick={() => setShowConfirm(true)} className="exam-submit" style={{ padding: "9px 22px", background: C.lime, border: "none", borderRadius: 10, color: "#0b0b0b", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", letterSpacing: 0.2, whiteSpace: "nowrap" }}>Submit</button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="exam-progress-bar">
        <div className="exam-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="exam-layout">
        {/* Question Panel */}
        <div className="exam-main">
          {/* Breadcrumb badges */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 22, flexWrap: "wrap" }}>
            <span style={{ background: `${subjectColors[q?.subject] || C.lime}14`, color: subjectColors[q?.subject] || C.lime, fontSize: 11, fontWeight: 700, padding: "4px 12px", borderRadius: 20, border: `1px solid ${subjectColors[q?.subject] || C.lime}33`, letterSpacing: 0.3 }}>{q?.subject}</span>
            {q?.topic && <span style={{ background: C.card, color: C.muted, fontSize: 11, padding: "4px 12px", borderRadius: 20, border: `1px solid ${C.border}` }}>{q.topic}</span>}
            {q?.difficulty && <span style={{ background: diffColors[q.difficulty]?.bg, color: diffColors[q.difficulty]?.color, fontSize: 11, fontWeight: 700, padding: "4px 12px", borderRadius: 20, border: `1px solid ${diffColors[q.difficulty]?.color}33` }}>{q.difficulty}</span>}
            <button onClick={() => setFlagged(f => { const n = new Set(f); n.has(q.id) ? n.delete(q.id) : n.add(q.id); return n; })}
              style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, background: flagged.has(q?.id) ? "rgba(245,181,68,0.10)" : "transparent", border: `1.5px solid ${flagged.has(q?.id) ? "rgba(245,181,68,0.45)" : C.border}`, borderRadius: 8, color: flagged.has(q?.id) ? C.warn : C.muted, fontSize: 12, fontWeight: 600, padding: "5px 13px", cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", transition: "all 0.15s" }}>
              <Flag size={13} /> {flagged.has(q?.id) ? "Flagged" : "Flag"}
            </button>
          </div>

          <div style={{ marginBottom: 6, color: C.faint, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8 }}>
            Question {current + 1} / {allQs.length}
          </div>
          <p style={{ color: C.text, fontSize: 17, lineHeight: 1.75, fontWeight: 500, marginBottom: 30, marginTop: 0 }}>{q?.q}</p>

          {/* Options */}
          <div style={{ display: "flex", flexDirection: "column", gap: 11, marginBottom: 36 }}>
            {q?.options.map((opt, i) => {
              const selected = answers[q.id] === i;
              return (
                <button key={i} className={`opt-btn${selected ? " selected" : ""}`} onClick={() => setAnswers(a => ({ ...a, [q.id]: i }))}>
                  <span style={{ minWidth: 28, height: 28, borderRadius: "50%", flexShrink: 0, marginTop: 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: selected ? C.lime : "#202020", border: selected ? "none" : `1.5px solid ${C.border}`, color: selected ? "#0b0b0b" : C.muted, transition: "all 0.18s" }}>
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span style={{ flex: 1 }}>{opt}</span>
                  {selected && <Check size={16} color={C.lime} style={{ flexShrink: 0, marginTop: 3 }} />}
                </button>
              );
            })}
          </div>

          {/* Navigation */}
          <div className="q-nav-actions" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button onClick={() => setCurrent(c => Math.max(0, c - 1))} disabled={current === 0}
              style={{ padding: "10px 22px", border: `1.5px solid ${C.border}`, borderRadius: 10, background: "transparent", color: current === 0 ? C.faint : C.text, cursor: current === 0 ? "not-allowed" : "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 13, fontWeight: 600, transition: "all 0.15s" }}>
              ← Prev
            </button>

            {answers[q?.id] !== undefined && (
              <button onClick={() => setAnswers(a => { const n = { ...a }; delete n[q.id]; return n; })}
                style={{ padding: "10px 18px", border: "1.5px solid rgba(248,113,113,0.3)", borderRadius: 10, background: "rgba(248,113,113,0.07)", color: C.danger, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 12, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                <X size={13} /> Clear
              </button>
            )}

            <div style={{ flex: 1 }} />

            <button onClick={() => setCurrent(c => Math.min(allQs.length - 1, c + 1))} disabled={current === allQs.length - 1}
              style={{ padding: "10px 18px", border: `1.5px solid ${C.border}`, borderRadius: 10, background: "transparent", color: C.muted, cursor: current === allQs.length - 1 ? "not-allowed" : "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
              Skip <SkipForward size={13} />
            </button>

            <button onClick={() => setCurrent(c => Math.min(allQs.length - 1, c + 1))} disabled={current === allQs.length - 1}
              style={{ padding: "10px 26px", border: "none", borderRadius: 10, background: current === allQs.length - 1 ? "#2a2a2a" : C.lime, color: current === allQs.length - 1 ? C.faint : "#0b0b0b", cursor: current === allQs.length - 1 ? "not-allowed" : "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 13, fontWeight: 800, transition: "all 0.15s" }}>
              Next →
            </button>
          </div>
        </div>

        {/* Right Sidebar: Question Map */}
        <div className="exam-side">
          {/* Mini stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 20 }}>
            {[
              { label: "Done", value: answered, color: C.lime },
              { label: "Left", value: allQs.length - answered, color: C.muted },
              { label: "Flagged", value: flagged.size, color: C.warn },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 8px", textAlign: "center" }}>
                <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 18, fontWeight: 700, color }}>{value}</div>
                <div style={{ fontSize: 10, color: C.muted, marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>

          <p style={{ color: C.faint, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Question Map</p>

          {["Physics", "Chemistry", "Mathematics", "Biology"].map(subj => {
            const subjQs = allQs.map((q2, i) => ({ ...q2, globalIndex: i })).filter(q2 => q2.subject === subj);
            if (subjQs.length === 0) return null;
            const subjColor = subjectColors[subj] || C.lime;
            return (
              <div key={subj} style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: subjColor, flexShrink: 0 }} />
                  <span style={{ color: subjColor, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{subj}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(32px, 1fr))", gap: 6 }}>
                  {subjQs.map((q2) => {
                    const i = q2.globalIndex;
                    const done = answers[q2.id] !== undefined;
                    const isCur = i === current;
                    const isFlag = flagged.has(q2.id);
                    return (
                      <button key={i} onClick={() => setCurrent(i)} className="q-nav-btn"
                        style={{ background: isCur ? C.lime : isFlag ? "rgba(245,181,68,0.16)" : done ? "rgba(200,247,81,0.12)" : C.card, border: isCur ? `2px solid ${C.lime}` : isFlag ? "1.5px solid rgba(245,181,68,0.45)" : done ? "1.5px solid rgba(200,247,81,0.35)" : `1.5px solid ${C.border}`, color: isCur ? "#0b0b0b" : isFlag ? C.warn : done ? C.lime : C.muted, padding: "7px 0" }}>
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Legend */}
          <div style={{ marginTop: 20, padding: "14px 12px", background: C.card, borderRadius: 10, border: `1px solid ${C.border}` }}>
            {[
              { bg: C.lime, label: "Current" },
              { bg: "rgba(200,247,81,0.12)", label: "Answered" },
              { bg: "rgba(245,181,68,0.16)", label: "Flagged" },
              { bg: "#242424", label: "Unattempted" },
            ].map(({ bg, label }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                <div style={{ width: 12, height: 12, borderRadius: 4, background: bg, border: `1px solid ${C.border}`, flexShrink: 0 }} />
                <span style={{ color: C.muted, fontSize: 10 }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Submit Confirm Modal */}
      {showConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: "36px 32px", width: 400, maxWidth: "100%", textAlign: "center", boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: C.limeDim, border: `1px solid ${C.limeBorder}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
              <Zap size={24} color={C.lime} />
            </div>
            <h3 style={{ color: C.text, margin: "0 0 8px", fontSize: 20, fontWeight: 700 }}>Submit Paper?</h3>
            <p style={{ color: C.muted, fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
              You've answered <span style={{ color: C.lime, fontWeight: 700 }}>{answered}</span> of <span style={{ color: C.text, fontWeight: 700 }}>{allQs.length}</span> questions.
              {allQs.length - answered > 0 && <> <span style={{ color: C.danger, fontWeight: 700 }}>{allQs.length - answered}</span> left unattempted.</>}
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowConfirm(false)}
                style={{ flex: 1, padding: "12px 0", border: `1.5px solid ${C.border}`, borderRadius: 12, background: "transparent", color: C.text, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 14, fontWeight: 600, transition: "background 0.15s" }}
                onMouseEnter={(e) => e.currentTarget.style.background = "#202020"}
                onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                Keep Going
              </button>
              <button onClick={handleSubmit}
                style={{ flex: 1, padding: "12px 0", background: C.lime, border: "none", borderRadius: 12, color: "#0b0b0b", fontWeight: 800, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 14, boxShadow: "0 8px 24px rgba(200,247,81,0.22)" }}>
                Submit Now →
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default ExamPage;
