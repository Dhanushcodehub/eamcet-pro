import {
  Flame, CheckCircle, FileText, Star, TrendingUp, BarChart2,
  Target, Award, Trophy, Zap, Atom, FlaskConical, Compass,
  ArrowUpRight, ArrowDownRight, Lock, Sparkles, CalendarDays, ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MascotSticker, DoodleChart } from "../components/MascotSticker.jsx";
import GoalTargetCard from "../components/GoalTargetCard.jsx";

function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function sessionRatio(s) {
  const total = Number(s?.total) || 0;
  const correct = Number(s?.correct) || 0;
  return total > 0 ? correct / total : 0;
}

const C = {
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  limeSoft: "rgba(200,247,81,0.12)",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
  sky: "#7dd3fc",
  amber: "#fbbf77",
  rose: "#f08787",
};

// ─── Accuracy ring ─────────────────────────────────────────────────────────────
function AccuracyRing({ value }) {
  const r = 62;
  const circ = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(100, value));
  return (
    <div style={{ position: "relative", width: 168, height: 168, flexShrink: 0 }}>
      <svg width="168" height="168" viewBox="0 0 168 168" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="84" cy="84" r={r} fill="none" stroke="#262626" strokeWidth="12" />
        <circle
          cx="84" cy="84" r={r} fill="none" stroke={C.lime} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ - (circ * shown) / 100}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)", filter: "drop-shadow(0 0 8px rgba(200,247,81,0.35))" }}
        />
      </svg>
      <div style={{
        position: "absolute", inset: 0, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
      }}>
        <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 32, fontWeight: 700, color: C.text, lineHeight: 1 }}>
          {shown}%
        </div>
        <div style={{ fontSize: 10, color: C.faint, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginTop: 6 }}>
          Accuracy
        </div>
      </div>
    </div>
  );
}

// ─── Mini gauge ────────────────────────────────────────────────────────────────
function MiniGauge({ pct, color }) {
  const r = 17;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: 42, height: 42, flexShrink: 0 }}>
      <svg width="42" height="42" viewBox="0 0 42 42" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="21" cy="21" r={r} fill="none" stroke="#2a2a2a" strokeWidth="4" />
        <circle cx="21" cy="21" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ - (circ * Math.max(0, Math.min(100, pct))) / 100}
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.4,0,0.2,1)" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 10, fontWeight: 700, color }}>{Math.round(pct)}</span>
      </div>
    </div>
  );
}

function ProgressPage({ user, goal = null, sessions = [], streak = 0, accuracy = 0, onRequireAuth }) {
  const navigate = useNavigate();
  const safeSessions = Array.isArray(sessions) ? sessions.filter(Boolean) : [];
  // ── Weekly data (last 7 days, local timezone) ───────────────────────────────
  const weekly = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const str = toLocalDateStr(d);
    const daySessions = safeSessions.filter(s => s.date === str);
    const dayAcc = daySessions.length
      ? Math.round(daySessions.reduce((a, s) => a + sessionRatio(s), 0) / daySessions.length * 100)
      : 0;
    weekly.push({ day: d.toLocaleDateString("en", { weekday: "short" }), date: str, sessions: daySessions.length, accuracy: dayAcc, isToday: i === 0 });
  }
  const maxSessions = Math.max(...weekly.map(d => d.sessions), 1);

  // Previous 7 days, for momentum
  const prevDays = [];
  for (let i = 13; i >= 7; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    prevDays.push(toLocalDateStr(d));
  }
  const prevWeekCount = safeSessions.filter(s => prevDays.includes(s.date)).length;

  // ── Subject breakdown ───────────────────────────────────────────────────────
  const subjectScores = {};
  safeSessions.forEach(s => {
    if (s.subjectBreakdown) {
      Object.entries(s.subjectBreakdown).forEach(([subj, data]) => {
        if (!data || !Number(data.total)) return;
        if (!subjectScores[subj]) subjectScores[subj] = { correct: 0, total: 0 };
        subjectScores[subj].correct += Number(data.correct) || 0;
        subjectScores[subj].total  += Number(data.total) || 0;
      });
    }
  });
  const subjects = [
    { name: "Physics",     color: C.lime,  icon: <Atom size={14} /> },
    { name: "Chemistry",   color: C.sky,   icon: <FlaskConical size={14} /> },
    { name: "Mathematics", color: C.amber, icon: <Compass size={14} /> },
  ];

  // ── Derived stats ───────────────────────────────────────────────────────────
  const totalPapers  = safeSessions.length;
  const bestScore    = totalPapers ? Math.max(...safeSessions.map(s => Math.round(sessionRatio(s) * 100))) : 0;
  const avgScore     = totalPapers ? Math.round(safeSessions.reduce((a, s) => a + sessionRatio(s), 0) / totalPapers * 100) : 0;
  const thisWeekCount = weekly.reduce((a, d) => a + d.sessions, 0);
  const momentum     = thisWeekCount - prevWeekCount;

  // ── Achievements ────────────────────────────────────────────────────────────
  const achievements = [
    { icon: <Zap size={19} />,      label: "First Paper",   desc: "Complete 1 paper",      unlocked: totalPapers >= 1,                          color: C.amber },
    { icon: <Flame size={19} />,    label: "3-Day Streak",  desc: "3 days in a row",       unlocked: streak >= 3,                               color: "#fb923c" },
    { icon: <FileText size={19} />, label: "5 Papers",      desc: "Solve 5 papers",        unlocked: totalPapers >= 5,                          color: C.sky },
    { icon: <Target size={19} />,   label: "80% Accuracy",  desc: "Reach 80% accuracy",    unlocked: accuracy >= 80,                            color: C.lime },
    { icon: <Flame size={19} />,    label: "7-Day Streak",  desc: "7 days in a row",       unlocked: streak >= 7,                               color: "#fb923c" },
    { icon: <Trophy size={19} />,   label: "Perfect Score", desc: "Score 100% on a paper", unlocked: safeSessions.some(s => (Number(s.total) || 0) > 0 && Number(s.correct) === Number(s.total)), color: C.lime },
    { icon: <Award size={19} />,    label: "30-Day Streak", desc: "30 days in a row",      unlocked: streak >= 30,                              color: "#f0a6d0" },
    { icon: <Star size={19} />,     label: "Top Scorer",    desc: "Score 90%+ on a paper", unlocked: bestScore >= 90,                           color: C.amber },
  ];
  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const nextAch = achievements.find(a => !a.unlocked);

  return (
    <div style={{ position: "relative", color: C.text, fontFamily: "'Plus Jakarta Sans',sans-serif", ...(user ? { minHeight: "80vh" } : { height: "calc(100vh - 100px)", overflow: "hidden" }) }}>
      {!user && (
        <div style={{
          position: "absolute", inset: -20, zIndex: 10,
          backdropFilter: "blur(7px)", WebkitBackdropFilter: "blur(7px)",
          backgroundColor: "rgba(15,15,15,0.72)",
          display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 24,
        }}>
          <div style={{
            background: C.card, padding: 34, borderRadius: 22, textAlign: "center",
            maxWidth: 380, border: `1px solid ${C.border}`, boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
          }}>
            <div style={{ width: 52, height: 52, borderRadius: 15, background: C.lime, color: "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
              <TrendingUp size={24} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, margin: "0 0 8px", letterSpacing: -0.4 }}>Unlock your insights</h2>
            <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.6, margin: "0 0 24px" }}>
              Sign in to see your weekly activity, subject accuracy and achievements.
            </p>
            <button onClick={onRequireAuth} style={{
              width: "100%", padding: "13px", borderRadius: 12, border: "none",
              background: C.lime, color: "#0b0b0b", fontSize: 14, fontWeight: 800,
              fontFamily: "'Plus Jakarta Sans',sans-serif", cursor: "pointer",
            }}>
              Sign in to view progress
            </button>
          </div>
        </div>
      )}

      <div style={{ filter: !user ? "blur(2px)" : "none", pointerEvents: !user ? "none" : "auto", userSelect: !user ? "none" : "auto" }}>
        <style>{`
          @keyframes pgFadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
          @keyframes pgGlow { 0%,100% { opacity:0.55; } 50% { opacity:1; } }
          .pg-fade { animation: pgFadeUp 0.38s ease both; }
          .pg-f1{animation-delay:.03s}.pg-f2{animation-delay:.08s}.pg-f3{animation-delay:.13s}
          .pg-f4{animation-delay:.18s}.pg-f5{animation-delay:.23s}

          .pg-grid-hero { display:grid; grid-template-columns: 1.35fr 1fr; gap:14px; margin-bottom:14px; }
          .pg-stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:14px; }
          .pg-mid-grid { display:grid; grid-template-columns:1.55fr 1fr; gap:14px; margin-bottom:14px; }
          .pg-ach-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
          .pg-bottom-grid { display:grid; grid-template-columns:1.55fr 1fr; gap:14px; }

          .pg-card {
            background:${C.card}; border:1px solid ${C.border}; border-radius:18px; padding:18px;
            position:relative; overflow:hidden;
          }
          .pg-stat {
            border-radius:16px; padding:15px 15px 14px; background:${C.cardSoft};
            border:1px solid ${C.border}; position:relative; overflow:hidden;
            transition:transform .2s, border-color .2s;
          }
          .pg-stat:hover { transform:translateY(-2px); border-color:#3a3a3a; }

          .pg-bar-col { flex:1; display:flex; flex-direction:column; align-items:center; cursor:default; position:relative; min-width:0; }
          .pg-bar-col:hover .pg-bar-fill { filter:brightness(1.15); }
          .pg-bar-col:hover .pg-tip { opacity:1; transform:translateX(-50%) translateY(0); }
          .pg-tip {
            position:absolute; bottom:calc(100% + 4px); left:50%; transform:translateX(-50%) translateY(5px);
            background:#0b0b0b; border:1px solid #333; border-radius:8px; padding:4px 9px;
            font-size:10.5px; color:${C.text}; white-space:nowrap; opacity:0;
            transition:opacity .18s, transform .18s; pointer-events:none; z-index:5;
          }

          .pg-ach {
            border-radius:14px; padding:14px 12px; text-align:center; position:relative; overflow:hidden;
            transition:transform .18s, border-color .18s, box-shadow .18s;
          }
          .pg-ach.unlocked:hover { transform:translateY(-3px); box-shadow:0 10px 26px rgba(0,0,0,0.5); }

          .pg-session {
            display:flex; align-items:center; gap:12px; padding:10px 12px;
            background:${C.cardSoft}; border:1px solid transparent; border-radius:12px;
            transition:border-color .15s, background .15s;
          }
          .pg-session:hover { border-color:#333; background:#181818; }

          .pg-hero-glow {
            position:absolute; top:-90px; right:-60px; width:260px; height:260px; border-radius:50%;
            background:radial-gradient(circle, rgba(200,247,81,0.18), transparent 70%);
            pointer-events:none; animation:pgGlow 6s ease-in-out infinite;
          }

          @media (max-width: 1100px) {
            .pg-grid-hero { grid-template-columns: 1fr; }
            .pg-mid-grid, .pg-bottom-grid { grid-template-columns: 1fr; }
          }
          @media (max-width: 900px) {
            .pg-stats-grid { grid-template-columns:repeat(2,1fr); gap:10px; }
            .pg-ach-grid { grid-template-columns:repeat(2,1fr); }
            .pg-card { padding:16px; border-radius:16px; }
          }
          @media (max-width: 520px) {
            .pg-ach-grid { grid-template-columns:repeat(2,1fr); gap:8px; }
            .pg-ach { padding:12px 8px; }
            .pg-stat { padding:13px; }
            .pg-hide-sm { display:none !important; }
          }
        `}</style>

        {/* Header */}
        <div className="pg-fade pg-f1" style={{ marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <DoodleChart size={48} />
            <div>
              <h1 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: C.text, letterSpacing: -0.7 }}>Your Progress</h1>
              <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 12.5 }}>
                {totalPapers > 0
                  ? `${totalPapers} paper${totalPapers !== 1 ? "s" : ""} solved · ${unlockedCount}/${achievements.length} achievements unlocked`
                  : "Start solving papers to track your progress"}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <MascotSticker name="profile" size={72} alt="Eamy giving thumbs up" />
            <div style={{ display: "flex", alignItems: "center", gap: 7, background: C.limeSoft, border: "1px solid rgba(200,247,81,0.25)", borderRadius: 99, padding: "6px 12px" }}>
              <Sparkles size={12} color={C.lime} />
              <span style={{ fontSize: 11, color: C.lime, fontWeight: 700 }}>
                {totalPapers === 0 ? "Fresh start" : avgScore >= 70 ? "Strong form" : avgScore >= 50 ? "Building up" : "Push harder"}
              </span>
            </div>
          </div>
        </div>

        {/* Goal Target Tracker */}
        {user && (
          <div className="pg-fade pg-f1" style={{ marginBottom: 14 }}>
            <GoalTargetCard
              goal={goal}
              sessions={safeSessions}
              accuracy={accuracy}
              onStartMock={() => navigate("/papers")}
              compact
            />
          </div>
        )}

        {/* Hero: accuracy ring + momentum */}
        <div className="pg-grid-hero pg-fade pg-f2">
          <div className="pg-card" style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
            <div className="pg-hero-glow" />
            <AccuracyRing value={accuracy} />
            <div style={{ flex: 1, minWidth: 190, position: "relative", zIndex: 1 }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint, marginBottom: 8 }}>
                Exam readiness
              </div>
              <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: -0.6, lineHeight: 1.25, color: C.text, marginBottom: 10 }}>
                {accuracy >= 80 ? "You're exam ready" : accuracy >= 60 ? "Close to ready" : accuracy >= 40 ? "Getting there" : "Room to grow"}
              </div>
              <p style={{ margin: "0 0 14px", color: C.muted, fontSize: 12, lineHeight: 1.6 }}>
                {totalPapers === 0
                  ? "Solve your first paper to start measuring accuracy and subject strength."
                  : `Average score ${avgScore}% across ${totalPapers} paper${totalPapers !== 1 ? "s" : ""}. ${accuracy >= 70 ? "Keep this pace into the exam." : "Focus on your weakest subject to lift this fastest."}`}
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "#232323", border: `1px solid #2e2e2e`, borderRadius: 99, padding: "5px 10px", fontSize: 10.5, color: "#d8d8d8", fontWeight: 600 }}>
                  <Flame size={11} color={C.lime} /> {streak} day streak
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "#232323", border: `1px solid #2e2e2e`, borderRadius: 99, padding: "5px 10px", fontSize: 10.5, color: "#d8d8d8", fontWeight: 600 }}>
                  <Trophy size={11} color={C.lime} /> Best {bestScore}%
                </span>
              </div>
            </div>
          </div>

          <div className="pg-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint }}>This week</div>
              <CalendarDays size={14} color={C.faint} />
            </div>

            <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 34, fontWeight: 700, color: C.text, lineHeight: 1 }}>
                {thisWeekCount}
              </div>
              <div style={{ paddingBottom: 3 }}>
                <div style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>papers</div>
                <div style={{ fontSize: 10, color: C.faint }}>last 7 days</div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
              <span style={{ fontSize: 11, color: C.muted }}>vs previous week</span>
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 800,
                color: momentum > 0 ? C.lime : momentum < 0 ? C.rose : C.muted,
                background: momentum > 0 ? C.limeSoft : momentum < 0 ? "rgba(240,135,135,0.12)" : "#232323",
                border: `1px solid ${momentum > 0 ? "rgba(200,247,81,0.25)" : momentum < 0 ? "rgba(240,135,135,0.28)" : "#2e2e2e"}`,
                borderRadius: 99, padding: "3px 9px",
              }}>
                {momentum > 0 ? <ArrowUpRight size={12} /> : momentum < 0 ? <ArrowDownRight size={12} /> : null}
                {momentum === 0 ? "Same" : `${momentum > 0 ? "+" : ""}${momentum}`}
              </span>
            </div>

            {/* Mini sparkline */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 40 }}>
              {weekly.map((d, i) => (
                <div key={i} style={{
                  flex: 1, height: `${d.sessions ? Math.max(22, (d.sessions / maxSessions) * 100) : 8}%`,
                  background: d.sessions ? (d.isToday ? C.lime : "#3a3a3a") : "#242424",
                  borderRadius: 3,
                }} />
              ))}
            </div>
          </div>
        </div>

        {/* Stat tiles */}
        <div className="pg-stats-grid pg-fade pg-f3">
          {[
            { icon: <Flame size={16} />, value: streak, label: "Day streak", sub: streak >= 3 ? "On fire" : "Build it up", accent: "#fb923c" },
            { icon: <CheckCircle size={16} />, value: `${accuracy}%`, label: "Accuracy", sub: accuracy >= 70 ? "Excellent" : accuracy >= 50 ? "Keep going" : "Needs work", accent: C.lime },
            { icon: <FileText size={16} />, value: totalPapers, label: "Papers solved", sub: `${thisWeekCount} this week`, accent: C.sky },
            { icon: <Star size={16} />, value: `${bestScore}%`, label: "Best score", sub: "All time", accent: C.amber },
          ].map(({ icon, value, label, sub, accent }) => (
            <div key={label} className="pg-stat">
              <div style={{ position: "absolute", top: -18, right: -18, width: 66, height: 66, borderRadius: "50%", background: `${accent}10`, pointerEvents: "none" }} />
              <div style={{ width: 30, height: 30, borderRadius: 9, background: "#232323", color: accent, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
                {icon}
              </div>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: -1, lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 11.5, color: C.muted, marginTop: 5, fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 9.5, color: accent, marginTop: 4, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{sub}</div>
            </div>
          ))}
        </div>

        {/* Weekly chart + subject gauges */}
        <div className="pg-mid-grid pg-fade pg-f4">
          <div className="pg-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: "#232323", color: C.lime, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <TrendingUp size={15} />
                </div>
                <div>
                  <div style={{ color: C.text, fontSize: 13.5, fontWeight: 700 }}>Weekly activity</div>
                  <div style={{ color: C.faint, fontSize: 10.5 }}>Papers solved per day</div>
                </div>
              </div>
              <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 11, color: C.lime, background: C.limeSoft, border: "1px solid rgba(200,247,81,0.22)", borderRadius: 99, padding: "3px 9px" }}>
                {thisWeekCount} total
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 140 }}>
              {weekly.map((d, i) => {
                const heightPct = d.sessions > 0 ? Math.max(18, (d.sessions / maxSessions) * 100) : 0;
                return (
                  <div key={i} className="pg-bar-col">
                    <div className="pg-tip">
                      {d.sessions} paper{d.sessions !== 1 ? "s" : ""}{d.accuracy > 0 ? ` · ${d.accuracy}%` : ""}
                    </div>
                    <div style={{ fontSize: 10, color: d.sessions ? C.lime : C.faint, fontFamily: "'Space Grotesk',sans-serif", minHeight: 15, display: "flex", alignItems: "center", marginBottom: 4 }}>
                      {d.sessions > 0 ? d.sessions : ""}
                    </div>
                    <div style={{ width: "100%", flex: 1, display: "flex", alignItems: "flex-end", background: "#1e1e1e", borderRadius: 6, overflow: "hidden" }}>
                      <div className="pg-bar-fill" style={{
                        width: "100%",
                        height: d.sessions > 0 ? `${heightPct}%` : "3px",
                        background: d.isToday ? C.lime : d.sessions > 0 ? "linear-gradient(180deg,#4b5d22,#2f3b12)" : "#262626",
                        borderRadius: "6px 6px 0 0",
                        transition: "height 0.7s cubic-bezier(0.4,0,0.2,1)",
                        boxShadow: d.isToday ? "0 0 14px rgba(200,247,81,0.3)" : "none",
                      }} />
                    </div>
                    <div style={{ fontSize: 10.5, color: d.isToday ? C.lime : C.muted, marginTop: 7, fontWeight: d.isToday ? 800 : 500 }}>{d.day}</div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${C.border}`, display: "flex", gap: 16, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 9, height: 9, borderRadius: 2, background: C.lime }} />
                <span style={{ fontSize: 10, color: C.muted }}>Today</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 9, height: 9, borderRadius: 2, background: "#4b5d22" }} />
                <span style={{ fontSize: 10, color: C.muted }}>Past days</span>
              </div>
            </div>
          </div>

          <div className="pg-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 18 }}>
              <div style={{ width: 30, height: 30, borderRadius: 9, background: "#232323", color: C.lime, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <BarChart2 size={15} />
              </div>
              <div>
                <div style={{ color: C.text, fontSize: 13.5, fontWeight: 700 }}>Subject mastery</div>
                <div style={{ color: C.faint, fontSize: 10.5 }}>Cumulative accuracy</div>
              </div>
            </div>

            {!sessions.length ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, padding: "18px 0" }}>
                <BarChart2 size={26} color="#333" />
                <p style={{ color: C.faint, fontSize: 11.5, margin: 0, textAlign: "center" }}>Complete papers to see subject breakdown</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1, justifyContent: "center" }}>
                {subjects.map(({ name, color, icon }) => {
                  const data = subjectScores[name];
                  const pct = data ? Math.round((data.correct / data.total) * 100) : 0;
                  const has = !!data;
                  return (
                    <div key={name}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, gap: 8 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, color }}>
                          {icon}
                          <span style={{ color: C.text, fontSize: 12.5, fontWeight: 600 }}>{name}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {has && <span style={{ color: C.faint, fontSize: 9.5 }} className="pg-hide-sm">{data.correct}/{data.total}</span>}
                          <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 12.5, fontWeight: 700, color: has ? color : C.faint, minWidth: 34, textAlign: "right" }}>
                            {has ? `${pct}%` : "—"}
                          </span>
                        </div>
                      </div>
                      <div style={{ height: 7, background: "#262626", borderRadius: 5, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 5, boxShadow: has ? `0 0 10px ${color}55` : "none", transition: "width 1s cubic-bezier(0.4,0,0.2,1)" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sessions + achievements */}
        <div className="pg-bottom-grid pg-fade pg-f5" style={{ marginBottom: 14 }}>
          <div className="pg-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: "#232323", color: C.sky, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <FileText size={15} />
                </div>
                <div>
                  <div style={{ color: C.text, fontSize: 13.5, fontWeight: 700 }}>Recent sessions</div>
                  <div style={{ color: C.faint, fontSize: 10.5 }}>Last {Math.min(sessions.length, 5) || 0} papers</div>
                </div>
              </div>
              <span style={{ color: C.faint, fontSize: 10.5 }}>{sessions.length} total</span>
            </div>

            {safeSessions.length === 0 ? (
              <div style={{ textAlign: "center", padding: "22px 12px", background: C.cardSoft, border: "1px dashed #2c2c2c", borderRadius: 12 }}>
                <FileText size={20} color="#444" style={{ marginBottom: 8 }} />
                <p style={{ color: C.muted, fontSize: 12, margin: "0 0 12px" }}>No sessions yet — your first paper will show up here.</p>
                <button
                  type="button"
                  onClick={() => navigate("/papers")}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    background: C.lime, color: "#0b0b0b", border: "none", borderRadius: 9,
                    padding: "8px 14px", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  Practice a paper <ArrowRight size={13} />
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {safeSessions.slice(-5).reverse().map((s, i) => {
                  const pct = Math.round(sessionRatio(s) * 100);
                  const good = pct >= 60;
                  return (
                    <div key={i} className="pg-session">
                      <MiniGauge pct={pct} color={good ? C.lime : C.rose} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ color: C.text, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.paperLabel || "Practice paper"}</div>
                        <div style={{ color: C.faint, fontSize: 10, marginTop: 2 }}>{s.date}</div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ color: good ? C.lime : C.rose, fontSize: 12.5, fontWeight: 700, fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums" }}>{Number(s.correct) || 0}/{Number(s.total) || 0}</div>
                        <div style={{ color: C.faint, fontSize: 9.5 }}>{pct}%</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pg-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: "#232323", color: C.amber, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Target size={15} />
                </div>
                <div>
                  <div style={{ color: C.text, fontSize: 13.5, fontWeight: 700 }}>Next milestone</div>
                  <div style={{ color: C.faint, fontSize: 10.5 }}>{nextAch ? nextAch.desc : "All achievements unlocked"}</div>
                </div>
              </div>
            </div>

            <div style={{ height: 5, background: "#262626", borderRadius: 3, overflow: "hidden", marginBottom: 14 }}>
              <div style={{ height: "100%", width: `${(unlockedCount / achievements.length) * 100}%`, background: C.lime, borderRadius: 3, transition: "width 0.8s ease" }} />
            </div>

            {nextAch ? (
              <div style={{ display: "flex", alignItems: "center", gap: 13, padding: 14, background: C.cardSoft, border: "1px solid #262626", borderRadius: 13, marginTop: 2 }}>
                <div style={{ width: 46, height: 46, borderRadius: 13, background: "#232323", color: nextAch.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {nextAch.icon}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{nextAch.label}</div>
                  <div style={{ fontSize: 10.5, color: C.muted, marginTop: 3 }}>{nextAch.desc}</div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 8, background: C.limeSoft, border: "1px solid rgba(200,247,81,0.22)", borderRadius: 99, padding: "2px 8px" }}>
                    <Lock size={9} color={C.lime} />
                    <span style={{ fontSize: 8.5, color: C.lime, fontWeight: 800, letterSpacing: 0.4, textTransform: "uppercase" }}>In progress</span>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, background: C.limeSoft, border: "1px solid rgba(200,247,81,0.25)", borderRadius: 13 }}>
                <Trophy size={22} color={C.lime} />
                <div style={{ fontSize: 12, color: C.text, fontWeight: 600 }}>Every achievement unlocked. Legendary.</div>
              </div>
            )}
          </div>
        </div>

        {/* Achievement detail strip */}
        <div className="pg-ach-grid pg-fade pg-f5">
          {achievements.map(({ icon, label, desc, unlocked, color }) => (
            <div key={label} className={`pg-ach ${unlocked ? "unlocked" : ""}`} style={{
              background: unlocked ? "rgba(200,247,81,0.07)" : C.cardSoft,
              border: `1px solid ${unlocked ? "rgba(200,247,81,0.22)" : C.border}`,
              opacity: unlocked ? 1 : 0.55,
            }}>
              {unlocked && <div style={{ position: "absolute", top: -22, left: "50%", transform: "translateX(-50%)", width: 54, height: 54, borderRadius: "50%", background: `${color}22`, pointerEvents: "none" }} />}
              <div style={{
                width: 38, height: 38, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 9px", position: "relative",
                background: unlocked ? "#232323" : "#1b1b1b",
                color: unlocked ? color : C.faint,
                border: `1px solid ${unlocked ? "rgba(200,247,81,0.25)" : "#262626"}`,
              }}>
                {unlocked ? icon : <Lock size={14} />}
              </div>
              <div style={{ color: unlocked ? C.text : C.muted, fontSize: 11.5, fontWeight: 700, marginBottom: 3, lineHeight: 1.3 }}>{label}</div>
              <div style={{ color: C.faint, fontSize: 9.5, lineHeight: 1.4 }}>{desc}</div>
              {unlocked && (
                <div style={{ marginTop: 7, display: "inline-flex", alignItems: "center", gap: 3 }}>
                  <CheckCircle size={9} color={C.lime} />
                  <span style={{ fontSize: 8.5, color: C.lime, fontWeight: 800, letterSpacing: 0.4, textTransform: "uppercase" }}>Unlocked</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ProgressPage;
