import {
  Flame, CheckCircle, FileText, Star, Target, Atom, FlaskConical, Compass,
  Timer, Zap, Lock, ArrowRight, Trophy, Layers, CalendarDays, BarChart2,
  BookOpen, Sparkles, ArrowUpRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PAPER_SETS } from "../data/index.js";
import { getTodayStr } from "../lib/utils.js";

const C = {
  page: "#0f0f0f",
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
};

// ─── Small pieces ───────────────────────────────────────────────────────────────
function Eyebrow({ children, color = C.lime }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 800, letterSpacing: 1.6, textTransform: "uppercase",
      color, marginBottom: 10,
    }}>{children}</div>
  );
}

function StatCard({ icon, value, label, note }) {
  return (
    <div className="dash-stat">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 9, background: "#222",
          display: "flex", alignItems: "center", justifyContent: "center", color: C.lime,
        }}>{icon}</div>
        <span style={{ fontSize: 10, color: C.faint, fontWeight: 600 }}>{note}</span>
      </div>
      <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 26, fontWeight: 700, color: C.text, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11.5, color: C.muted, marginTop: 6, fontWeight: 500 }}>{label}</div>
    </div>
  );
}

function QuickCard({ label, title, sub, icon, onClick, accent = C.lime, wide = false }) {
  return (
    <button className={`dash-quick ${wide ? "wide" : ""}`} onClick={onClick}>
      <div>
        <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>{label}</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: -0.6, lineHeight: 1.1 }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: C.muted, marginTop: 7 }}>{sub}</div>}
      </div>
      <div style={{
        width: 40, height: 40, borderRadius: 12, background: accent, color: "#0b0b0b",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>{icon}</div>
    </button>
  );
}

// ─── Streak calendar (month view) ───────────────────────────────────────────────
function StreakCalendar({ sessions, streak }) {
  const dates = new Set(sessions.map(s => s.date));
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayNum = now.getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ d, active: dates.has(key), today: d === todayNum });
  }

  const activeDays = sessions.filter(s => s.date?.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)).length;

  return (
    <div className="dash-card" style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.text, letterSpacing: -0.4 }}>
          {now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: 5, background: "#232323", borderRadius: 20, padding: "4px 10px" }}>
          <Flame size={11} color={C.lime} fill={C.lime} />
          <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 11, fontWeight: 700, color: C.lime }}>{streak}</span>
        </div>
      </div>
      <p style={{ margin: "0 0 16px", fontSize: 11.5, color: C.muted }}>
        Daily practice check-in for <span style={{ color: C.text, fontWeight: 600 }}>today</span>
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 6 }}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
          <div key={d} style={{ textAlign: "center", fontSize: 10, color: C.faint, fontWeight: 600, paddingBottom: 6 }}>{d}</div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
        {cells.map((cell, i) => {
          if (!cell) return <div key={i} />;
          const base = {
            aspectRatio: "1",
            borderRadius: 50,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 12, fontWeight: 600,
            position: "relative",
          };
          let style = { ...base, color: C.muted, background: "transparent" };
          if (cell.today) {
            style = {
              ...base,
              color: "#0b0b0b",
              background: "transparent",
              fontSize: 13.5,
              fontWeight: 800,
              filter: "drop-shadow(0 0 7px rgba(200,247,81,0.45))",
            };
          } else if (cell.active) {
            style = { ...base, color: "#0b0b0b", background: C.lime, fontWeight: 800 };
          }
          const flame = "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z";
          return (
            <div
              key={i}
              style={style}
              title={cell.today ? (cell.active ? "Today — practised" : "Today") : cell.active ? "Practised" : ""}
            >
              {cell.today && (
                                  <svg
                    viewBox="4 1.5 16 21"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0 }}
                  >
                    <path d={flame} fill={C.lime} />
                  </svg>
              )}
              <span style={{ position: "relative", zIndex: 2, lineHeight: 1, transform: "translateY(8%)" }}>
                {cell.d}
              </span>
              {cell.today && cell.active && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute", bottom: "14%", left: "50%", transform: "translateX(-50%)",
                    width: 3, height: 3, borderRadius: 3, background: "#0b0b0b", zIndex: 3,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div style={{
        marginTop: 18, background: C.lime, borderRadius: 14, padding: "14px 16px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
      }}>
        <div>
          <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 1.2, textTransform: "uppercase", color: "rgba(11,11,11,0.62)", marginBottom: 4 }}>
            Weekly summary
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#0b0b0b", letterSpacing: -0.3 }}>
            {streak > 0 ? `${streak} day streak` : "Start a streak"}
          </div>
          <div style={{ fontSize: 11, color: "rgba(11,11,11,0.7)", marginTop: 3, fontWeight: 500 }}>
            {activeDays} active day{activeDays === 1 ? "" : "s"} this month
          </div>
        </div>
        <CalendarDays size={30} color="rgba(11,11,11,0.55)" />
      </div>
    </div>
  );
}

// ─── Subject mastery ────────────────────────────────────────────────────────────
function SubjectProgress({ sessions }) {
  const subjectScores = {};
  sessions.forEach(s => {
    if (s.subjectBreakdown) {
      Object.entries(s.subjectBreakdown).forEach(([subj, data]) => {
        if (!subjectScores[subj]) subjectScores[subj] = { correct: 0, total: 0 };
        subjectScores[subj].correct += data.correct;
        subjectScores[subj].total += data.total;
      });
    }
  });

  const subjects = [
    { name: "Physics", color: C.lime, icon: <Atom size={13} /> },
    { name: "Chemistry", color: "#7dd3fc", icon: <FlaskConical size={13} /> },
    { name: "Mathematics", color: "#fbbf77", icon: <Compass size={13} /> },
  ];

  return (
    <div className="dash-card" style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 18 }}>
        <BarChart2 size={16} color={C.lime} />
        <div>
          <h4 style={{ margin: 0, color: C.text, fontSize: 13.5, fontWeight: 700 }}>Subject mastery</h4>
          <p style={{ margin: 0, color: C.muted, fontSize: 10.5 }}>Accuracy per subject</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {subjects.map(({ name, color, icon }) => {
          const data = subjectScores[name];
          const pct = data ? Math.round((data.correct / data.total) * 100) : 0;
          const hasData = !!data;
          return (
            <div key={name}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 7 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, color }}>
                  {icon}
                  <span style={{ color: C.text, fontSize: 12, fontWeight: 600 }}>{name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {hasData && <span style={{ color: C.faint, fontSize: 9.5 }}>{data.correct}/{data.total}</span>}
                  <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 12, fontWeight: 700, color: hasData ? color : C.faint, minWidth: 34, textAlign: "right" }}>
                    {hasData ? `${pct}%` : "—"}
                  </span>
                </div>
              </div>
              <div style={{ height: 6, background: "#262626", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width 0.9s cubic-bezier(0.4,0,0.2,1)" }} />
              </div>
            </div>
          );
        })}
      </div>

      {!sessions.length && (
        <p style={{ color: C.faint, fontSize: 11, margin: "16px 0 0", textAlign: "center" }}>
          Complete papers to see subject breakdown
        </p>
      )}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ user, plan = 'free', streak, accuracy, totalPapers, sessions, onStartPaper, onRequireAuth }) {
  const navigate = useNavigate();
  const today = getTodayStr();
  const solvedToday = sessions.filter(s => s.date === today).length;
  const todayPaper = PAPER_SETS[Math.floor(new Date().getDate() % PAPER_SETS.length)];
  const bestScore = sessions.length
    ? Math.max(...sessions.map(s => Math.round((s.correct / s.total) * 100)))
    : 0;
  const isPro = plan === 'pro' || plan === 'annual';
  const firstName = user?.name ? user.name.split(" ")[0] : "there";

  return (
    <main style={{ position: "relative", color: C.text, fontFamily: "'Plus Jakarta Sans',sans-serif", minHeight: "80vh" }}>
      <style>{`
        .dash-wrap { display: flex; flex-direction: column; gap: 16px; }
        .dash-row { display: grid; gap: 16px; }
        .dash-row-3 { grid-template-columns: 1.9fr 1fr 1fr; }
        .dash-row-2 { grid-template-columns: 1.5fr 1fr; }
        .dash-stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
        .dash-quickrows { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .dash-trend { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }
        @media (max-width: 900px) { .dash-trend { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 340px) { .dash-trend { grid-template-columns: 1fr; } }

        .dash-card {
          background: ${C.card}; border: 1px solid ${C.border}; border-radius: 20px;
          transition: border-color 0.2s ease, transform 0.2s ease;
        }
        .dash-card:hover { border-color: #343434; }

        .dash-stat {
          background: ${C.cardSoft}; border: 1px solid ${C.border}; border-radius: 18px;
          padding: 16px; transition: border-color 0.2s, transform 0.2s;
        }
        .dash-stat:hover { border-color: #3a3a3a; transform: translateY(-2px); }

        .dash-quick {
          background: ${C.cardSoft}; border: 1px solid ${C.border}; border-radius: 18px;
          padding: 18px; cursor: pointer; text-align: left;
          display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
          min-height: 110px; font-family: 'Plus Jakarta Sans',sans-serif;
          transition: border-color 0.2s, background 0.2s, transform 0.2s;
        }
        .dash-quick:hover { border-color: #444; background: #181818; transform: translateY(-2px); }
        .dash-quick.wide { min-height: 110px; }

        .hero-btn {
          display: inline-flex; align-items: center; gap: 8px;
          background: ${C.lime}; color: #0b0b0b; border: none; border-radius: 11px;
          padding: 11px 18px; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13px; font-weight: 800;
          cursor: pointer; transition: background 0.2s, transform 0.2s;
        }
        .hero-btn:hover { background: #d6ff63; transform: translateY(-1px); }

        .ghost-btn {
          display: inline-flex; align-items: center; gap: 7px;
          background: transparent; border: 1px solid #333; border-radius: 11px;
          padding: 11px 16px; color: ${C.text}; font-family: 'Plus Jakarta Sans',sans-serif;
          font-size: 12.5px; font-weight: 600; cursor: pointer; transition: border-color 0.2s, background 0.2s;
        }
        .ghost-btn:hover { border-color: ${C.lime}; background: #1d1d1d; }

        .dash-chip {
          display: inline-flex; align-items: center; gap: 5px;
          background: #232323; border: 1px solid #2c2c2c; border-radius: 99px;
          padding: 4px 10px; font-size: 10.5px; color: #cfcfcf; font-weight: 600;
        }

        .activity-row {
          display: flex; align-items: center; justify-content: space-between;
          padding: 11px 14px; border-radius: 12px; margin-bottom: 7px;
          background: ${C.cardSoft}; border: 1px solid transparent;
          transition: border-color 0.15s, background 0.15s;
        }
        .activity-row:hover { border-color: #333; background: #181818; }

        @keyframes dashFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .dash-fade { animation: dashFadeUp 0.34s ease both; }

        @media (max-width: 560px) {
          .hero-title { font-size: 23px !important; }
        }
        @media (max-width: 1180px) {
          .dash-row-3 { grid-template-columns: 1fr 1fr; }
          .dash-row-3 > :first-child { grid-column: 1 / -1; }
          .dash-row-2 { grid-template-columns: 1fr; }
        }
        @media (max-width: 900px) {
          .dash-stats { grid-template-columns: 1fr 1fr; gap: 12px; }
          .dash-row { gap: 12px; }
          .dash-card { border-radius: 16px; }
          .dash-stat { padding: 14px; border-radius: 15px; }
          .dash-quick { padding: 15px 16px; border-radius: 15px; }
          .activity-row { flex-wrap: wrap; gap: 8px; }
        }
        @media (max-width: 640px) {
          .dash-row-3 { grid-template-columns: 1fr; }
          .dash-quickrows { grid-template-columns: 1fr; }
          .dash-quick { min-height: 84px; }
          .dash-quick.wide { min-height: 84px; }
        }
        @media (max-width: 420px) {
          .dash-wrap { gap: 12px; }
          .dash-quick { min-height: 74px; padding: 14px; }
          .hero-btn { width: 100%; justify-content: center; }
        }
      `}</style>

      {!user && (
        <div style={{
          position: "absolute", inset: -22, zIndex: 10,
          background: "rgba(15,15,15,0.72)", backdropFilter: "blur(7px)",
          WebkitBackdropFilter: "blur(7px)",
          display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 24,
        }}>
          <div style={{
            background: "#191919", padding: 34, borderRadius: 22, textAlign: "center",
            maxWidth: 380, border: "1px solid #2b2b2b", boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: 15, background: C.lime, color: "#0b0b0b",
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px",
            }}>
              <Lock size={24} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, margin: "0 0 8px", letterSpacing: -0.4 }}>Sign in to unlock</h2>
            <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.6, margin: "0 0 24px" }}>
              Track your streak, accuracy and subject mastery, and see exactly where you stand before the exam.
            </p>
            <button className="hero-btn" style={{ width: "100%", justifyContent: "center", padding: "13px" }} onClick={onRequireAuth}>
              Sign in to continue <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      <div className="dash-wrap" style={{ filter: !user ? "blur(2px)" : "none", pointerEvents: !user ? "none" : "auto", userSelect: !user ? "none" : "auto" }}>

        {/* Top bar */}
        <div className="dash-fade" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", marginBottom: 2 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: C.text, letterSpacing: -0.7 }}>
              Welcome back, {firstName}
            </h1>
            <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 12.5 }}>
              {solvedToday > 0
                ? `You've finished ${solvedToday} paper${solvedToday > 1 ? "s" : ""} today — keep the streak alive.`
                : "Solve one paper today to keep your streak moving."}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="dash-chip" style={{ padding: "7px 12px", color: C.lime, borderColor: "#333" }}>
              <Flame size={13} fill={C.lime} /> {streak} day streak
            </div>
            <div className="dash-chip" style={{ padding: "7px 12px" }}>
              <Target size={13} color={C.lime} /> {accuracy}% accuracy
            </div>
            <div style={{
              width: 34, height: 34, borderRadius: 50, background: C.lime, color: "#0b0b0b",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, fontWeight: 800, flexShrink: 0,
            }}>
              {user ? user.name?.[0]?.toUpperCase() : "G"}
            </div>
          </div>
        </div>

        {/* Hero row */}
        <div className="dash-row dash-row-3 dash-fade">
          <div className="dash-card" style={{
            position: "relative", overflow: "hidden", padding: "26px 26px 24px",
            background: "linear-gradient(140deg, #1e1e1e 0%, #151515 62%, #101010 100%)",
          }}>
            <div style={{
              position: "absolute", top: -70, right: -40, width: 230, height: 230, borderRadius: "50%",
              background: "radial-gradient(circle, rgba(200,247,81,0.16), transparent 70%)", pointerEvents: "none",
            }} />
            <div style={{ position: "relative" }}>
              <Eyebrow>TG EAPCET · Practice series</Eyebrow>
              <h2 className="hero-title" style={{ margin: "0 0 10px", fontSize: 27, fontWeight: 800, lineHeight: 1.16, letterSpacing: -1, color: C.text, maxWidth: 400 }}>
                Score higher with <span style={{ color: C.lime }}>real exam papers</span>
              </h2>
              <p style={{ margin: "0 0 16px", color: C.muted, fontSize: 12.5, lineHeight: 1.6, maxWidth: 400 }}>
                Full-length previous year papers with instant analysis, so every attempt shows you what to fix next.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
                <span className="dash-chip"><FileText size={11} /> {todayPaper.questions} questions</span>
                <span className="dash-chip"><Timer size={11} /> {todayPaper.duration} mins</span>
                <span className="dash-chip"><BookOpen size={11} /> {todayPaper.subjects.join(" · ")}</span>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="hero-btn" onClick={() => onStartPaper(todayPaper)}>
                  {solvedToday > 0 ? "Retake today's paper" : "Start today's paper"} <ArrowRight size={14} />
                </button>
                {solvedToday > 0 && (
                  <span className="dash-chip" style={{ background: "rgba(200,247,81,0.12)", color: C.lime, borderColor: "rgba(200,247,81,0.28)", alignSelf: "center" }}>
                    ✓ Done today
                  </span>
                )}
              </div>
            </div>
          </div>

          <button className="dash-card" onClick={() => onStartPaper(todayPaper)} style={{
            padding: 20, cursor: "pointer", textAlign: "left", fontFamily: "'Plus Jakarta Sans',sans-serif",
            display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16,
            background: "linear-gradient(155deg, #1c1c1c, #121212)",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ width: 42, height: 42, borderRadius: 13, background: C.lime, color: "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <FileText size={20} />
              </div>
              <span style={{ fontSize: 10, color: C.faint, fontWeight: 700, letterSpacing: 0.6 }}>TODAY</span>
            </div>
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint, marginBottom: 5 }}>
                Daily challenge
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>{todayPaper.label}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, fontSize: 11.5, color: C.lime, fontWeight: 700 }}>
                Start paper <ArrowUpRight size={13} />
              </div>
            </div>
          </button>

          <div className="dash-card" style={{
            padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16,
            background: isPro ? "linear-gradient(155deg, #1b2110, #121212)" : "linear-gradient(155deg, #1f1f1f, #121212)",
          }}>
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>
                {isPro ? "Membership" : "Buy Pro"}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: C.text, lineHeight: 1.25 }}>
                {isPro ? (plan === "annual" ? "Annual Pro active" : "Pro plan active") : "Unlock every paper"}
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 11.5, color: C.muted, lineHeight: 1.5 }}>
                {isPro ? "All mock tests and analytics unlocked." : "All 27 papers, deep analytics and rank predictor."}
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div style={{ width: 44, height: 44, borderRadius: 13, background: isPro ? "#2a3513" : C.lime, color: isPro ? C.lime : "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Zap size={20} />
              </div>
              <a href="/pricing" onClick={(e) => { e.preventDefault(); navigate("/pricing"); }} style={{
                background: isPro ? "#232323" : "#f4f4f4", color: isPro ? C.text : "#0b0b0b",
                borderRadius: 10, padding: "9px 14px", fontSize: 11.5, fontWeight: 800,
                textDecoration: "none", whiteSpace: "nowrap", fontFamily: "'Plus Jakarta Sans',sans-serif",
              }}>
                {isPro ? "Manage plan" : "₹199/mo"}
              </a>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="dash-stats dash-fade">
          <StatCard icon={<Flame size={15} />} value={streak} label="Day streak" note={streak >= 3 ? "On fire" : "Build it"} />
          <StatCard icon={<CheckCircle size={15} />} value={`${accuracy}%`} label="Accuracy" note={accuracy >= 70 ? "Excellent" : accuracy >= 50 ? "Good" : "Needs work"} />
          <StatCard icon={<FileText size={15} />} value={totalPapers} label="Papers done" note={`${solvedToday} today`} />
          <StatCard icon={<Star size={15} />} value={`${bestScore}%`} label="Best score" note="All time" />
        </div>

        {/* Plan + calendar */}
        <div className="dash-row dash-row-2 dash-fade">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="dash-quickrows">
              <QuickCard wide label="Plan" title="Roadmaps" sub="Chapter-wise syllabus plan" icon={<Compass size={20} />} onClick={() => navigate("/syllabus")} />
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <QuickCard label="Learn" title="Flashcards" icon={<Layers size={19} />} onClick={() => navigate("/flashcards")} />
                <QuickCard label="Practice" title="All papers" icon={<FileText size={19} />} onClick={() => navigate("/papers")} />
              </div>
            </div>
            <SubjectProgress sessions={sessions} />
          </div>

          <StreakCalendar sessions={sessions} streak={streak} />
        </div>

        {/* Trending / shortcuts */}
        <div className="dash-fade">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 13, fontWeight: 800, color: C.text, letterSpacing: -0.2, display: "flex", alignItems: "center", gap: 7 }}>
              <Sparkles size={14} color={C.lime} /> Trending now
            </h3>
            <a href="/papers" onClick={(e) => { e.preventDefault(); navigate("/papers"); }} style={{ color: C.lime, fontSize: 11.5, fontWeight: 600, textDecoration: "none", display: "flex", alignItems: "center", gap: 3 }}>
              View all <ArrowRight size={12} />
            </a>
          </div>

          <div className="dash-trend">
            {[
              { label: "Papers", value: totalPapers, note: "completed", icon: <FileText size={16} />, href: "/papers" },
              { label: "Streak", value: streak, note: "days in a row", icon: <Flame size={16} />, href: "/progress" },
              { label: "Predictor", value: "Rank", note: "estimate yours", icon: <Target size={16} />, href: "/predictor" },
              { label: "Leaderboard", value: "Rank", note: "see standings", icon: <Trophy size={16} />, href: "/leaderboard" },
            ].map((item, i) => (
              <a key={i} href={item.href} onClick={(e) => { e.preventDefault(); navigate(item.href); }} style={{
                background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 15,
                padding: 13, textDecoration: "none", display: "flex", flexDirection: "column", gap: 8,
                transition: "border-color 0.2s, transform 0.2s", minWidth: 0,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 28, height: 28, borderRadius: 8, background: "#232323", color: C.lime, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {item.icon}
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: C.text }}>{item.label}</span>
                </div>
                <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 15, fontWeight: 700, color: C.lime }}>{item.value}</div>
                <div style={{ fontSize: 10.5, color: C.faint }}>{item.note}</div>
              </a>
            ))}
          </div>
        </div>

        {/* Recent activity */}
        <div className="dash-card dash-fade" style={{ padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h3 style={{ margin: 0, color: C.text, fontSize: 13.5, fontWeight: 800 }}>Recent activity</h3>
            {sessions.length > 0 && (
              <span style={{ color: C.faint, fontSize: 11 }}>{sessions.length} session{sessions.length !== 1 ? "s" : ""}</span>
            )}
          </div>

          {sessions.length === 0 ? (
            <div style={{ textAlign: "center", padding: "26px 16px", background: C.cardSoft, border: "1px dashed #2c2c2c", borderRadius: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 11, background: "#232323", color: C.lime, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
                <FileText size={18} />
              </div>
              <p style={{ color: C.muted, fontSize: 12, margin: "0 0 3px" }}>No sessions yet</p>
              <p style={{ color: C.faint, fontSize: 11, margin: 0 }}>Start your first paper to see activity here</p>
            </div>
          ) : (
            sessions.slice(-5).reverse().map((s, i) => {
              const pct = Math.round((s.correct / s.total) * 100);
              const good = pct >= 60;
              return (
                <div key={i} className="activity-row">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 9, background: "#232323",
                      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                      color: good ? C.lime : "#f08787",
                    }}>
                      {good ? <CheckCircle size={14} /> : <Target size={14} />}
                    </div>
                    <div>
                      <p style={{ margin: 0, color: C.text, fontSize: 12, fontWeight: 600 }}>{s.paperLabel || "Practice paper"}</p>
                      <p style={{ margin: "2px 0 0", color: C.faint, fontSize: 10 }}>{s.date}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                    <div style={{ width: 56, height: 4, background: "#2b2b2b", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: good ? C.lime : "#f08787", borderRadius: 3 }} />
                    </div>
                    <div style={{ textAlign: "right", minWidth: 46 }}>
                      <p style={{ margin: 0, color: good ? C.lime : "#f08787", fontSize: 12.5, fontWeight: 700, fontFamily: "'Space Mono',monospace" }}>{s.correct}/{s.total}</p>
                      <p style={{ margin: 0, color: C.faint, fontSize: 10 }}>{pct}%</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}

export default Dashboard;
