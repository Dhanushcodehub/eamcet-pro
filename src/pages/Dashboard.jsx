import { useEffect, useState } from "react";
import {
  Flame, CheckCircle, FileText, Star, Target, Atom, FlaskConical, Compass,
  Timer, Zap, Lock, ArrowRight, Trophy, Layers, CalendarDays, BarChart2,
  BookOpen, Sparkles, ArrowUpRight, Bell, X, CheckCheck, AlertTriangle
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PAPER_SETS } from "../data/index.js";
import { getTodayStr } from "../lib/utils.js";
import {
  fetchNotifications, activeNotifications, getReadIds, setReadIds,
} from "../lib/notificationsStore.js";
import {
  MascotSticker, DoodleRoadmap, DoodleTrophy, DoodleTarget,
  DoodleChart, DoodleRocket, DoodleCrystal,
} from "../components/MascotSticker.jsx";
import GoalTargetCard from "../components/GoalTargetCard.jsx";

const C = {
  page: "#0f0f0f",
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  text: "#f4f4f4",
  muted: "#a0a0a0",
  faint: "#929292",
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

function StatCard({ icon, value, label, note, sticker }) {
  return (
    <div className="dash-stat" style={{ position: "relative", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, position: "relative", zIndex: 1 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 9, background: "#222",
          display: "flex", alignItems: "center", justifyContent: "center", color: C.lime,
        }}>{icon}</div>
        <span style={{ fontSize: 10, color: C.faint, fontWeight: 600 }}>{note}</span>
      </div>
      <div style={{ position: "relative", zIndex: 1, fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 26, fontWeight: 700, color: C.text, lineHeight: 1 }}>{value}</div>
      <div style={{ position: "relative", zIndex: 1, fontSize: 11.5, color: C.muted, marginTop: 6, fontWeight: 500 }}>{label}</div>
      {sticker && (
        <div style={{ position: "absolute", right: 8, bottom: 6, pointerEvents: "none" }}>
          {sticker}
        </div>
      )}
    </div>
  );
}

function QuickCard({ label, title, sub, icon, sticker, onClick, accent = C.lime, wide = false }) {
  return (
    <button className={`dash-quick ${wide ? "wide" : ""}`} onClick={onClick} style={{ position: "relative", overflow: "hidden" }}>
      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>{label}</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: -0.6, lineHeight: 1.1 }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: C.muted, marginTop: 7, maxWidth: 150 }}>{sub}</div>}
        {sticker && (
          <div style={{
            width: 30, height: 30, borderRadius: 99, background: accent, color: "#0b0b0b",
            display: "inline-flex", alignItems: "center", justifyContent: "center", marginTop: 14,
          }}>{icon}</div>
        )}
      </div>
      {sticker ? (
        <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", marginRight: -4, marginBottom: -4 }}>
          {sticker}
        </div>
      ) : (
        <div style={{
          width: 40, height: 40, borderRadius: 12, background: accent, color: "#0b0b0b",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>{icon}</div>
      )}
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
          <span style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 11, fontWeight: 700, color: C.lime }}>{streak}</span>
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
              fontSize: 12.5,
              fontWeight: 800,
            };
          } else if (cell.active) {
            style = { ...base, color: "transparent", background: "transparent" };
          }
          const flame = "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z";
          return (
            <div
              key={i}
              style={style}
              title={cell.today ? (cell.active ? "Today — practised" : "Today") : cell.active ? "Practised" : ""}
            >
              {(cell.today || cell.active) && (
                <svg
                  viewBox="0 0 24 24"
                  preserveAspectRatio="xMidYMid meet"
                  aria-hidden="true"
                  style={{
                    position: "absolute", left: "50%", top: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "82%", height: "82%", zIndex: 0,
                    opacity: cell.today ? 1 : 0.82,
                    filter: cell.today ? "drop-shadow(0 3px 8px rgba(200,247,81,0.45))" : "none",
                  }}
                >
                  <defs>
                    <linearGradient id={`flameGrad-${i}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e8ff9c" />
                      <stop offset="52%" stopColor={C.lime} />
                      <stop offset="100%" stopColor="#9ad42c" />
                    </linearGradient>
                  </defs>
                  <path d={flame} fill={`url(#flameGrad-${i})`} />
                </svg>
              )}
              {!cell.today && !cell.active && (
                <span style={{ position: "relative", zIndex: 2, lineHeight: 1 }}>
                  {cell.d}
                </span>
              )}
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
          <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 1.2, textTransform: "uppercase", color: "rgba(11,11,11,0.82)", marginBottom: 4 }}>
            Weekly summary
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#0b0b0b", letterSpacing: -0.3 }}>
            {streak > 0 ? `${streak} day streak` : "Start a streak"}
          </div>
          <div style={{ fontSize: 11, color: "rgba(11,11,11,0.84)", marginTop: 3, fontWeight: 600 }}>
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
          <h3 style={{ margin: 0, color: C.text, fontSize: 13.5, fontWeight: 700 }}>Subject mastery</h3>
          <p style={{ margin: 0, color: C.muted, fontSize: 10.5 }}>Accuracy per subject</p>
        </div>
      </div>

      <div className="mastery-chart">
        <div className="mastery-axis-row">
          <span />
          <div className="mastery-axis">
            {[0, 25, 50, 75, 100].map(t => <span key={t}>{t}%</span>)}
          </div>
          <span />
        </div>

        {subjects.map(({ name, color, icon }) => {
          const data = subjectScores[name];
          const pct = data && data.total ? Math.round((data.correct / data.total) * 100) : 0;
          const hasData = !!data && data.total > 0;
          return (
            <div key={name} className="mastery-bar-row">
              <div className="mastery-label">
                <span className="mastery-ico" style={{ background: `${color}1f`, color }}>{icon}</span>
                <span className="mastery-name">{name}</span>
              </div>
              <div className="mastery-track" title={hasData ? `${data.correct}/${data.total} correct` : "No attempts yet"}>
                <div className="mastery-grid" />
                <div
                  className="mastery-bar"
                  style={{
                    width: `${hasData ? Math.max(pct, 3) : 0}%`,
                    background: `linear-gradient(90deg, ${color}aa, ${color})`,
                    boxShadow: `0 4px 16px ${color}55`,
                  }}
                />
              </div>
              <span className="mastery-val" style={{ color: hasData ? color : C.faint }}>
                {hasData ? `${pct}%` : "—"}
              </span>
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

// ─── Notifications ──────────────────────────────────────────────────────────────
function timeAgo(ts) {
  const diff = Date.now() - (Number(ts) || Date.now());
  const s = Math.max(0, Math.floor(diff / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(Number(ts)).toLocaleDateString();
}

function notifIcon(type) {
  if (type === "success") return <CheckCircle size={15} />;
  if (type === "warning") return <AlertTriangle size={15} />;
  if (type === "promo") return <Sparkles size={15} />;
  return <Bell size={15} />;
}

function Notifications({ user, plan }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIdsState] = useState(() => getReadIds(user?.uid));

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchNotifications()
      .then(list => { if (alive) setAll(Array.isArray(list) ? list : []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [user?.uid]);

  const items = activeNotifications(all, plan).map(n => ({
    id: n.id,
    icon: notifIcon(n.type),
    title: n.title,
    body: n.body,
    time: timeAgo(n.sentAt || n.createdAt),
    link: n.link,
    read: readIds.includes(n.id),
  }));

  const unread = items.filter(i => !i.read).length;

  const markAllRead = () => {
    const unique = Array.from(new Set([...readIds, ...items.map(i => i.id)]));
    setReadIdsState(unique);
    setReadIds(user?.uid, unique);
  };

  return (
    <div className="notif-wrap">
      <button
        className={`notif-btn ${open ? "open" : ""}`}
        onClick={() => setOpen(v => !v)}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={17} />
        {unread > 0 && <span className="notif-dot">{unread}</span>}
      </button>

      {open && (
        <>
          <div className="notif-backdrop" onClick={() => setOpen(false)} />
          <div className="notif-panel" role="dialog" aria-label="Notifications">
            <div className="notif-head">
              <div>
                <div className="notif-title">Notifications</div>
                <div className="notif-sub">{unread > 0 ? `${unread} unread` : "You're all caught up"}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                {unread > 0 && (
                  <button className="notif-action" onClick={markAllRead}>
                    <CheckCheck size={13} /> Mark read
                  </button>
                )}
                <button className="notif-close" onClick={() => setOpen(false)} aria-label="Close">
                  <X size={15} />
                </button>
              </div>
            </div>
            <div className="notif-list">
              {loading && !items.length && (
                <div className="notif-empty"><span>Loading notifications…</span></div>
              )}
              {!loading && !items.length && (
                <div className="notif-empty">
                  <Bell size={20} />
                  <b>No notifications yet</b>
                  <span>Updates from EAMCET Pro will appear here.</span>
                </div>
              )}
              {items.map(it => (
                <button
                  key={it.id}
                  className={`notif-item ${it.read ? "read" : ""}`}
                  onClick={() => { if (it.link) { navigate(it.link); setOpen(false); } }}
                >
                  <div className="notif-ico">{it.icon}</div>
                  <div className="notif-body">
                    <div className="notif-item-title">{it.title}</div>
                    <div className="notif-item-text">{it.body}</div>
                    <div className="notif-time">{it.time}</div>
                  </div>
                  {!it.read && <span className="notif-unread" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ user, plan = 'free', goal = null, streak, accuracy, totalPapers, sessions, onStartPaper, onRequireAuth }) {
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
        .dash-wrap { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
        .dash-row { display: grid; gap: 16px; }
        .dash-row > *, .dash-stats > *, .dash-trend > * { min-width: 0; }
        .dash-row-3 { grid-template-columns: 1.9fr 1fr 1fr; }
        .dash-row-2 { grid-template-columns: 1.5fr 1fr; }
        .dash-stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
        .dash-quickrows { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .dash-trend { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }

        .dash-daily-badge {
          position: absolute; top: 16px; right: 16px; z-index: 2;
          font-size: 10px; color: #c8f751; font-weight: 800; letter-spacing: 0.8px;
          background: rgba(200,247,81,0.1); border: 1px solid rgba(200,247,81,0.22);
          border-radius: 99px; padding: 3px 9px; white-space: nowrap;
        }
        .dash-daily-mascot {
          position: relative; z-index: 1; flex: 1 1 auto;
          display: flex; align-items: center; justify-content: center;
          padding: 18px 8px 14px; min-height: 112px;
        }
        .dash-daily-mascot .eamy-sticker { max-width: 100%; }
        .dash-hero-card { padding: 24px 26px 22px; }
        .dash-hero-mascot { position: relative; z-index: 1; flex-shrink: 0; display: flex; align-items: center; justify-content: center; margin: 0 auto; }
        @media (max-width: 900px) { .dash-trend { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 340px) { .dash-trend { grid-template-columns: 1fr; } }

        .dash-card {
          background: ${C.card}; border: 1px solid ${C.border}; border-radius: 20px;
          transition: border-color 0.2s ease, transform 0.2s ease; min-width: 0;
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

        .mastery-chart { display: flex; flex-direction: column; gap: 12px; }
        .mastery-axis-row { display: grid; grid-template-columns: 92px 1fr 44px; gap: 10px; align-items: center; }
        .mastery-axis { display: flex; justify-content: space-between; }
        .mastery-axis span { font-size: 9px; color: #929292; font-weight: 600; font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums; }
        .mastery-bar-row { display: grid; grid-template-columns: 92px 1fr 44px; gap: 10px; align-items: center; }
        .mastery-label { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .mastery-ico {
          width: 26px; height: 26px; border-radius: 8px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
        }
        .mastery-name { font-size: 11.5px; font-weight: 600; color: #e8e8e8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .mastery-track {
          position: relative; height: 30px; background: #1b1b1b;
          border: 1px solid #272727; border-radius: 9px; overflow: hidden;
        }
        .mastery-grid {
          position: absolute; inset: 0; pointer-events: none;
          background-image: repeating-linear-gradient(90deg, transparent 0, transparent calc(25% - 1px), rgba(255,255,255,0.06) calc(25% - 1px), rgba(255,255,255,0.06) 25%);
        }
        .mastery-bar { position: relative; height: 100%; border-radius: 9px; transition: width 0.9s cubic-bezier(0.4,0,0.2,1); }
        .mastery-val { text-align: right; font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums; font-size: 13px; font-weight: 700; }
        @media (max-width: 520px) {
          .mastery-axis-row, .mastery-bar-row { grid-template-columns: 72px 1fr 38px; gap: 8px; }
          .mastery-name { font-size: 10.5px; }
        }

        @keyframes dashFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .dash-fade { animation: dashFadeUp 0.34s ease both; }
        .dash-top { animation: dashFadeIn 0.34s ease both; position: relative; z-index: 70; }
        @keyframes dashFadeIn { from { opacity: 0; } to { opacity: 1; } }

        /* Notifications */
        .notif-wrap { position: relative; display: inline-flex; z-index: 71; }
        .notif-btn {
          position: relative; width: 34px; height: 34px; border-radius: 11px;
          background: #191919; border: 1px solid #272727; color: #cfcfcf;
          display: flex; align-items: center; justify-content: center; cursor: pointer;
          transition: background .2s, border-color .2s, color .2s; flex-shrink: 0;
        }
        .notif-btn:hover, .notif-btn.open { border-color: #3a3a3a; background: #1f1f1f; color: #fff; }
        .notif-dot {
          position: absolute; top: -5px; right: -5px; min-width: 16px; height: 16px;
          padding: 0 4px; border-radius: 99px; background: #c8f751; color: #0b0b0b;
          font-size: 9.5px; font-weight: 800; line-height: 1;
          display: flex; align-items: center; justify-content: center; border: 2px solid #0f0f0f;
        }
        .notif-backdrop { position: fixed; inset: 0; z-index: 40; background: transparent; }
        .notif-panel {
          position: absolute; top: calc(100% + 10px); right: 0; width: 336px;
          max-height: 400px; overflow-y: auto; background: #141414;
          border: 1px solid #272727; border-radius: 16px; padding: 8px;
          box-shadow: 0 24px 60px rgba(0,0,0,0.6); z-index: 50;
          animation: dashFadeUp .18s ease both;
        }
        .notif-head {
          display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
          padding: 8px 8px 12px; border-bottom: 1px solid #232323; margin-bottom: 6px;
        }
        .notif-title { font-size: 14px; font-weight: 800; color: #f4f4f4; letter-spacing: -0.2px; }
        .notif-sub { font-size: 11px; color: #8c8c8c; margin-top: 2px; }
        .notif-action {
          display: inline-flex; align-items: center; gap: 4px; background: transparent;
          border: none; color: #c8f751; font-size: 10.5px; font-weight: 700; cursor: pointer;
          padding: 4px 6px; border-radius: 7px; font-family: 'Plus Jakarta Sans',sans-serif;
        }
        .notif-action:hover { background: #1d1d1d; }
        .notif-close {
          display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;
          border-radius: 7px; background: transparent; border: none; color: #8c8c8c; cursor: pointer;
        }
        .notif-close:hover { background: #1d1d1d; color: #fff; }
        .notif-list { display: flex; flex-direction: column; gap: 2px; }
        .notif-item {
          display: flex; gap: 10px; padding: 10px; border-radius: 12px;
          position: relative; transition: background .15s; width: 100%;
          background: transparent; border: none; cursor: pointer;
          text-align: left; font-family: 'Plus Jakarta Sans',sans-serif;
        }
        .notif-item:hover { background: #191919; }
        .notif-empty {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          gap: 6px; padding: 26px 16px; text-align: center; color: #8c8c8c;
        }
        .notif-empty b { color: #e8e8e8; font-size: 12.5px; font-weight: 700; }
        .notif-empty span { font-size: 11.5px; color: #929292; line-height: 1.5; }
        .notif-ico {
          width: 32px; height: 32px; border-radius: 9px; background: #232323; color: #c8f751;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .notif-item.read .notif-ico { color: #8c8c8c; }
        .notif-body { min-width: 0; flex: 1; }
        .notif-item-title { font-size: 12.5px; font-weight: 700; color: #f4f4f4; line-height: 1.3; }
        .notif-item-text { font-size: 11.5px; color: #8c8c8c; line-height: 1.45; margin-top: 2px; }
        .notif-time { font-size: 10px; color: #929292; margin-top: 4px; font-weight: 600; }
        .notif-unread { position: absolute; top: 14px; right: 10px; width: 6px; height: 6px; border-radius: 50%; background: #c8f751; }

        @media (max-width: 560px) {
          .notif-panel {
            position: fixed; left: 12px; right: auto; top: 72px;
            width: calc(100vw - 24px); max-width: calc(100vw - 24px);
            max-height: 68vh; z-index: 400;
          }
          .notif-backdrop { z-index: 390; }
        }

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
          .dash-trend { gap: 10px; }
        }
        @media (max-width: 640px) {
          .dash-row-3 { grid-template-columns: 1fr; }
          .dash-quickrows { grid-template-columns: 1fr; }
          .dash-quick { min-height: 84px; }
          .dash-quick.wide { min-height: 84px; }
          .dash-hero-card { padding: 18px 16px 16px !important; }
          .dash-hero-mascot { width: 100%; margin-top: 4px; }
          .dash-hero-mascot .eamy-sticker { height: clamp(128px, 34vw, 176px) !important; }
          .dash-daily-mascot { padding: 20px 4px 12px; min-height: 120px; }
          .dash-daily-mascot .eamy-sticker { height: clamp(120px, 32vw, 150px) !important; }
          .dash-top { gap: 10px !important; }
        }
        @media (max-width: 420px) {
          .dash-wrap { gap: 12px; }
          .dash-quick { min-height: 74px; padding: 14px; }
          .hero-btn { width: 100%; justify-content: center; }
          .dash-hero-card { padding: 16px 14px 14px !important; }
          .dash-daily-badge { top: 12px; right: 12px; }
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
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
              <MascotSticker name="empty" size={112} float alt="Eamy welcoming you to sign in" />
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
        <div className="dash-top" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", marginBottom: 2 }}>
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
            {user && <Notifications user={user} plan={plan} />}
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
          <div className="dash-card dash-hero-card" style={{
            position: "relative", overflow: "hidden",
            background: "linear-gradient(140deg, #1e1e1e 0%, #151515 62%, #101010 100%)",
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap",
          }}>
            <div style={{
              position: "absolute", top: -70, right: -40, width: 250, height: 250, borderRadius: "50%",
              background: "radial-gradient(circle, rgba(200,247,81,0.18), transparent 70%)", pointerEvents: "none",
            }} />
            <div style={{ position: "relative", flex: "1 1 250px", zIndex: 1 }}>
              <Eyebrow>TG EAPCET · Practice series</Eyebrow>
              <h2 className="hero-title" style={{ margin: "0 0 10px", fontSize: 27, fontWeight: 800, lineHeight: 1.16, letterSpacing: -1, color: C.text, maxWidth: 380 }}>
                Score higher with <span style={{ color: C.lime }}>real exam papers</span>
              </h2>
              <p style={{ margin: "0 0 16px", color: C.muted, fontSize: 12.5, lineHeight: 1.6, maxWidth: 380 }}>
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
            <div className="dash-hero-mascot">
              <MascotSticker name="dashboard" size={162} opacity={0.16} eager style={{ height: "clamp(124px, 14vw, 168px)" }} alt="Eamy waving beside dashboard" />
            </div>
          </div>

          <button className="dash-card dash-daily" onClick={() => onStartPaper(todayPaper)} style={{
            padding: 20, cursor: "pointer", textAlign: "left", fontFamily: "'Plus Jakarta Sans',sans-serif",
            display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12,
            background: "linear-gradient(155deg, #1c1c1c, #121212)", position: "relative", overflow: "hidden",
          }}>
            <div style={{
              position: "absolute", top: "36%", left: "50%", transform: "translate(-50%, -50%)",
              width: 220, height: 220, borderRadius: "50%", pointerEvents: "none",
              background: "radial-gradient(circle, rgba(200,247,81,0.14), transparent 68%)",
            }} />
            <span className="dash-daily-badge">TODAY</span>
            <div className="dash-daily-mascot">
              <MascotSticker name="papers" size={128} opacity={0.16} style={{ height: "clamp(108px, 9vw, 152px)" }} alt="Eamy holding daily checklist" />
            </div>
            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: C.faint, marginBottom: 5 }}>
                Daily goals
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>{todayPaper.label}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, fontSize: 11.5, color: C.lime, fontWeight: 700 }}>
                Start paper <ArrowUpRight size={13} />
              </div>
            </div>
          </button>

          <div className="dash-card" style={{
            padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14,
            background: isPro ? "linear-gradient(155deg, #1b2110, #121212)" : "linear-gradient(155deg, #1f1f1f, #121212)",
            position: "relative", overflow: "hidden",
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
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
              <div className="dash-doodle" style={{ flexShrink: 0, opacity: 0.2 }}>
                <DoodleRocket size={60} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: isPro ? "#2a3513" : C.lime, color: isPro ? C.lime : "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Zap size={18} />
              </div>
              <a href="/pricing" aria-label={isPro ? "Manage your Pro membership plan" : "Upgrade to EAMCET Pro plan for 99 rupees per month"} onClick={(e) => { e.preventDefault(); navigate("/pricing"); }} style={{
                background: isPro ? "#232323" : "#f4f4f4", color: isPro ? C.text : "#0b0b0b",
                borderRadius: 10, padding: "9px 14px", fontSize: 11.5, fontWeight: 800,
                textDecoration: "none", whiteSpace: "nowrap", fontFamily: "'Plus Jakarta Sans',sans-serif",
              }}>
                {isPro ? "Manage plan" : "₹99/mo"}
              </a>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="dash-stats dash-fade">
          <StatCard icon={<Flame size={15} />} value={streak} label="Day streak" note={streak >= 3 ? "On fire" : "Build it"} sticker={<MascotSticker name="streak" size={56} opacity={0.14} alt="Eamy high-fiving streak flame" />} />
          <StatCard icon={<CheckCircle size={15} />} value={`${accuracy}%`} label="Accuracy" note={accuracy >= 70 ? "Excellent" : accuracy >= 50 ? "Good" : "Needs work"} sticker={<MascotSticker name="results" size={56} opacity={0.14} alt="Eamy showing report card" />} />
          <StatCard icon={<FileText size={15} />} value={totalPapers} label="Papers done" note={`${solvedToday} today`} sticker={<MascotSticker name="hero" size={56} opacity={0.14} alt="Eamy holding practice paper" />} />
          <StatCard icon={<Star size={15} />} value={`${bestScore}%`} label="Best score" note="All time" sticker={<MascotSticker name="podium" size={56} opacity={0.14} alt="Eamy standing on podium" />} />
        </div>

        {/* Plan + calendar */}
        <div className="dash-row dash-row-2 dash-fade">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="dash-quickrows">
              <QuickCard wide label="Courses" title="Roadmaps" sub="Chapter-wise syllabus plan" icon={<ArrowRight size={15} />} sticker={<MascotSticker name="books" size={88} opacity={0.15} alt="Eamy carrying stack of books" />} onClick={() => navigate("/syllabus")} />
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <QuickCard label="Learn" title="Flashcards" icon={<ArrowRight size={14} />} sticker={<MascotSticker name="flashcards" size={76} opacity={0.15} alt="Eamy juggling flashcards" />} onClick={() => navigate("/flashcards")} />
                <QuickCard label="Practice" title="All papers" icon={<ArrowRight size={14} />} sticker={<MascotSticker name="papers" size={76} opacity={0.15} alt="Eamy practicing exam papers" />} onClick={() => navigate("/papers")} />
              </div>
            </div>
            <SubjectProgress sessions={sessions} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
            {user && (
              <GoalTargetCard
                goal={goal}
                sessions={sessions}
                accuracy={accuracy}
                onStartMock={() => onStartPaper(todayPaper)}
                compact
              />
            )}
            <StreakCalendar sessions={sessions} streak={streak} />
          </div>
        </div>

        {/* Trending / shortcuts */}
        <div className="dash-fade">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 13, fontWeight: 800, color: C.text, letterSpacing: -0.2, display: "flex", alignItems: "center", gap: 7 }}>
              <Sparkles size={14} color={C.lime} /> Trending now
            </h3>
            <a href="/papers" onClick={(e) => { e.preventDefault(); navigate("/papers"); }} style={{ color: C.lime, fontSize: 11.5, fontWeight: 600, textDecoration: "none", display: "flex", alignItems: "center", gap: 3 }}>
              Explore all papers <ArrowRight size={12} />
            </a>
          </div>

          <div className="dash-trend">
            {[
              { label: "Study Planner", value: "To-Do", note: "Notion + Pomodoro", doodle: <MascotSticker name="papers" size={50} opacity={0.16} alt="Study Planner mascot" />, href: "/planner" },
              { label: "Streak", value: streak, note: "days in a row", doodle: <MascotSticker name="streak" size={50} opacity={0.16} alt="Streak mascot" />, href: "/progress" },
              { label: "Predictor", value: "Rank", note: "estimate yours", doodle: <div className="dash-doodle" style={{ opacity: 0.2 }}><DoodleCrystal size={44} /></div>, href: "/predictor" },
              { label: "Leaderboard", value: "Rank", note: "see standings", doodle: <MascotSticker name="podium" size={50} opacity={0.16} alt="Leaderboard podium mascot" />, href: "/leaderboard" },
            ].map((item, i) => (
              <a key={i} href={item.href} onClick={(e) => { e.preventDefault(); navigate(item.href); }} style={{
                background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 15,
                padding: 14, textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
                transition: "border-color 0.2s, transform 0.2s", minWidth: 0,
              }}>
                <div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: C.text, display: "block", marginBottom: 4 }}>{item.label}</span>
                  <div style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 18, fontWeight: 700, color: C.lime, lineHeight: 1.1 }}>{item.value}</div>
                  <div style={{ fontSize: 10.5, color: C.faint, marginTop: 3 }}>{item.note}</div>
                </div>
                <div style={{ flexShrink: 0 }}>{item.doodle}</div>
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
            <div style={{ textAlign: "center", padding: "24px 16px", background: C.cardSoft, border: "1px dashed #2c2c2c", borderRadius: 14 }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
                <MascotSticker name="empty" size={96} opacity={0.2} alt="Eamy waving with open notebook" />
              </div>
              <p style={{ color: C.text, fontSize: 13.5, fontWeight: 700, margin: "0 0 4px" }}>No sessions yet</p>
              <p style={{ color: C.faint, fontSize: 11.5, margin: 0 }}>Start your first paper to see activity here</p>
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
                      <p style={{ margin: 0, color: good ? C.lime : "#f08787", fontSize: 12.5, fontWeight: 700, fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontVariantNumeric: "tabular-nums" }}>{s.correct}/{s.total}</p>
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
