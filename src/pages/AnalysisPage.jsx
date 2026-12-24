import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Check, X, BarChart2, Target, Atom, FlaskConical, Compass, TrendingUp, 
  CheckCircle2, Trophy, Zap, Lock, Building2, Crown, Sparkles, 
  ArrowLeft, ChevronRight, Layout, Info, ZoomIn, Image as ImageIcon, Share2,
} from "lucide-react";
import { buildShareUrl, shareNativeOrWhatsApp } from "../lib/share.js";
import { predictRank, CATEGORIES, CATEGORY_MULTIPLIERS, COLLEGES, CATEGORY_TO_KEY } from "../data/predictorData.js";
import { MascotSticker } from "../components/MascotSticker.jsx";
import MathText from "../components/MathText.jsx";
import ImageLightbox from "../components/ImageLightbox.jsx";
import { isSafeImageUrl } from "../lib/mediaUpload.js";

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
  green: "#4ade80",
  red: "#f87171",
  amber: "#f5b544",
  indigo: "#a78bfa",
  purple: "#c084fc",
};

const subjectColors = {
  Physics:     "#7dafff",
  Chemistry:   "#4ade80",
  Mathematics: "#f5b544",
  Biology:     "#f472b6",
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

function AnalysisPage({ data, plan = 'free', onUpgrade, onBack }) {
  const {
    correct, total, subjectBreakdown = {}, questionResults = [],
    timeTaken = 0, paperLabel = "Paper"
  } = data;

  const [tab, setTab] = useState("overview");
  const [qFilter, setQFilter] = useState("all");
  const [expandedQ, setExpandedQ] = useState(null);
  const [predCategory, setPredCategory] = useState("OC");
  const [lightbox, setLightbox] = useState(null);

  const isPro = plan === 'pro' || plan === 'annual';

  const wrong   = questionResults.filter(q => !q.isCorrect && q.userAnswer !== undefined).length;
  const skipped = questionResults.filter(q => q.userAnswer === undefined).length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  const mins = Math.floor(timeTaken / 60);
  const secs = timeTaken % 60;

  // Topic aggregation
  const topicMap = {};
  questionResults.forEach(q => {
    if (!q.topic) return;
    const key = q.topic;
    if (!topicMap[key]) topicMap[key] = { correct: 0, total: 0, subject: q.subject };
    topicMap[key].total++;
    if (q.isCorrect) topicMap[key].correct++;
  });
  const topicEntries = Object.entries(topicMap).sort((a, b) => (b[1].correct / b[1].total) - (a[1].correct / a[1].total));

  // Score ring variables
  const R = 54, CIRC = 2 * Math.PI * R;
  const filled = CIRC * (accuracy / 100);
  const scoreColor = accuracy >= 70 ? C.green : accuracy >= 50 ? C.amber : C.red;
  
  const filteredQs = (qFilter === "all" ? questionResults
    : qFilter === "correct"  ? questionResults.filter(q => q.isCorrect)
    : qFilter === "wrong"    ? questionResults.filter(q => !q.isCorrect && q.userAnswer !== undefined)
    : questionResults.filter(q => q.userAnswer === undefined));

  const subjects = [
    { name: "Physics",     icon: <Atom size={16} />, color: subjectColors.Physics },
    { name: "Chemistry",   icon: <FlaskConical size={16} />, color: subjectColors.Chemistry },
    { name: "Mathematics", icon: <Compass size={16} />, color: subjectColors.Mathematics },
  ];

  return (
    <main style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Plus Jakarta Sans',sans-serif", padding: "28px 16px 60px" }}>
    <div className="an-container" style={{ maxWidth: 940, margin: "0 auto", padding: "0 10px 40px", color: C.text }}>
      <style>{`
        .an-container * { font-family: 'Plus Jakarta Sans', sans-serif; }
        .an-container .mono { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif !important; font-variant-numeric: tabular-nums; }
        .an-container .math-text .katex { font-size: 1.04em; color: inherit; }
        .an-container .math-inline-wrap { display: inline-block; max-width: 100%; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
        .an-container .math-display-wrap { display: block; width: 100%; overflow-x: auto; padding: 6px 0; text-align: center; }
        .an-diagram-btn {
          position: relative; display: inline-flex; align-items: center; justify-content: center;
          background: #f8f9fa; border: 1px solid #d4d4d8; border-radius: 12px;
          padding: 8px; max-width: 100%; cursor: zoom-in; overflow: hidden;
        }
        .an-diagram-btn img { display: block; max-width: 100%; max-height: 280px; object-fit: contain; border-radius: 6px; }
        
        .premium-card { background: ${C.card}; border: 1px solid ${C.border}; border-radius: 24px; box-shadow: 0 8px 32px rgba(0,0,0,0.35); }
        .stat-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .stat-card:hover { transform: translateY(-4px); }
        .segmented-control { position: relative; display: flex; background: ${C.soft}; border: 1px solid ${C.border}; padding: 4px; border-radius: 16px; width: fit-content; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
        .segmented-control::-webkit-scrollbar { display: none; }
        .segment-btn { position: relative; z-index: 1; padding: 10px 22px; border: none; background: transparent; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13.5px; font-weight: 700; color: ${C.muted}; transition: color 0.2s; white-space: nowrap; }
        .segment-btn.active { color: #0b0b0b; }
        .topic-progress-bg { height: 8px; background: #242424; border-radius: 10px; overflow: hidden; position: relative; }

        @media (max-width: 640px) {
          .an-container { padding: 0 16px 40px !important; }
          .premium-card { padding: 20px !important; border-radius: 20px; }
          .score-header { flex-direction: column; align-items: flex-start !important; gap: 16px; }
          .score-overview-flex { flex-direction: column; align-items: center !important; text-align: center; gap: 24px !important; }
          .stat-grid { width: 100%; gap: 10px !important; }
          .stat-card { padding: 12px 14px !important; }
          .segment-btn { padding: 8px 10px; font-size: 11px; width: 100%; text-align: center; }
          .segmented-control { width: 100% !important; display: grid !important; grid-template-columns: repeat(2, 1fr); gap: 4px; padding: 4px; height: auto; }
          h1 { font-size: 22px !important; }
          .college-card { flex-direction: column !important; align-items: flex-start !important; padding: 16px !important; }
          .college-rank { text-align: left !important; border-top: 1px solid ${C.border}; padding-top: 12px; width: 100%; }
        }
      `}</style>

      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={itemVariants} className="score-header"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, marginTop: 10 }}>
        <div>
          <h1 style={{ margin: "0 0 6px", color: C.text, fontSize: 28, fontWeight: 800, letterSpacing: -0.8, display:"flex", alignItems:"center", gap:12 }}>
            Performance <span style={{ color: C.lime }}>Analysis</span>
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.muted, fontSize: 13.5, fontWeight: 600 }}>
            <Layout size={14} /> {paperLabel}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => {
              const url = buildShareUrl("/papers", null, { utmSource: "whatsapp_score" });
              const text = `⚡ Just scored ${correct}/${total} (${accuracy}% accuracy) in ${paperLabel} on EAMCET Pro!\nTime: ${mins}m ${secs}s · Think you can beat my score?`;
              shareNativeOrWhatsApp({ title: "My EAMCET Pro Mock Score", text, url });
            }}
            style={{ padding: "10px 16px", border: "1.5px solid rgba(74,222,128,0.45)", borderRadius: 14, background: "rgba(74,222,128,0.1)", color: "#4ade80", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", alignItems: "center", gap: 8, transition: "all 0.2s" }}
          >
            <Share2 size={15} /> Share Score
          </button>
          <button onClick={onBack} 
            style={{ padding: "10px 20px", border: `1.5px solid ${C.border}`, borderRadius: 14, background: C.card, color: C.text, fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", alignItems: "center", gap: 8, transition: "all 0.2s" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = C.limeBorder; e.currentTarget.style.transform = "translateX(-2px)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = "translateX(0)"; }}>
            <ArrowLeft size={16} /> Back to Papers
          </button>
        </div>
      </motion.div>

      {/* Score Overview */}
      <motion.div initial="hidden" animate="visible" variants={containerVariants} className="premium-card" 
        style={{ padding: "32px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
        
        <div style={{ position: "absolute", top: -50, right: -50, width: 200, height: 200, background: "rgba(200,247,81,0.06)", borderRadius: "50%", filter: "blur(40px)" }} />
        <div style={{ position: "absolute", right: 18, bottom: 14, pointerEvents: "none", zIndex: 0 }}>
          <MascotSticker name="results" size={120} alt="Eamy holding report card" />
        </div>
        
        <div className="score-overview-flex" style={{ display: "flex", alignItems: "center", gap: 40, flexWrap: "wrap" }}>
          {/* Enhanced Score Ring */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div style={{ position:"absolute", inset:0, background: `radial-gradient(circle, ${scoreColor}22 0%, transparent 70%)`, filter: "blur(15px)", borderRadius: "50%" }} />
            <svg width={140} height={140} style={{ transform: "rotate(-90deg)", position: "relative" }}>
              <circle cx={70} cy={70} r={R} fill="none" stroke="#242424" strokeWidth={12} />
              <motion.circle cx={70} cy={70} r={R} fill="none" stroke={scoreColor} strokeWidth={12}
                strokeLinecap="round" strokeDasharray={`${CIRC}`}
                initial={{ strokeDashoffset: CIRC }}
                animate={{ strokeDashoffset: CIRC - filled }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <span className="mono" style={{ fontSize: 32, fontWeight: 700, color: scoreColor, lineHeight: 1 }}>{accuracy}%</span>
              <span style={{ fontSize: 10, color: C.faint, marginTop: 4, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1.5 }}>Accuracy</span>
            </div>
          </div>

          {/* Stats Grid */}
          <div style={{ flex: 1, minWidth: 260, width: "100%" }}>
            <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14, marginBottom: 24 }}>
              {[
                { label: "Correct", value: correct, color: C.green, bg: "rgba(74,222,128,0.08)", border: "rgba(74,222,128,0.22)", icon: <CheckCircle2 size={14} /> },
                { label: "Wrong", value: wrong, color: C.red, bg: "rgba(248,113,113,0.08)", border: "rgba(248,113,113,0.22)", icon: <X size={14} /> },
                { label: "Skipped", value: skipped, color: C.amber, bg: "rgba(245,181,68,0.08)", border: "rgba(245,181,68,0.22)", icon: <Info size={14} /> },
                { label: "Time", value: `${mins}m ${secs}s`, color: C.indigo, bg: "rgba(167,139,250,0.08)", border: "rgba(167,139,250,0.22)", icon: <BarChart2 size={14} /> },
              ].map(({ label, value, color, bg, border, icon }) => (
                <motion.div key={label} variants={itemVariants} className="stat-card"
                  style={{ background: bg, borderRadius: 16, padding: "14px 18px", border: `1px solid ${border}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                    <span style={{ color }}>{icon}</span>
                    <span style={{ fontSize: 10, color: C.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.8 }}>{label}</span>
                  </div>
                  <div className="mono" style={{ fontSize: 24, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
                </motion.div>
              ))}
            </div>

            {/* Subject Bars */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {subjects.map(({ name, icon, color }) => {
                const d = subjectBreakdown[name];
                const pct = d && d.total ? Math.round((d.correct / d.total) * 100) : 0;
                return (
                  <div key={name}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ color, opacity: 0.9 }}>{icon}</div>
                        <span style={{ color: C.text, fontSize: 12.5, fontWeight: 700 }}>{name}</span>
                      </div>
                      <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: d ? color : C.faint }}>
                        {d ? `${pct}%` : "—"}
                      </span>
                    </div>
                    <div className="topic-progress-bg">
                      <motion.div className="topic-progress-fill" style={{ background: color, height: "100%", borderRadius: 10 }}
                        initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.5 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div style={{ marginBottom: 24 }}>
        <div className="segmented-control">
          {[
            { id: "overview", label: "Overview" },
            { id: "questions", label: "Solutions" },
            { id: "topics", label: "Weak Spots" },
            { id: "prediction", label: "Rank Prediction" },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`segment-btn ${tab === t.id ? "active" : ""}`}>
              {tab === t.id && (
                <motion.div layoutId="activeTab" 
                  style={{ position: "absolute", inset: 0, background: C.lime, borderRadius: 12, zIndex: -1 }} 
                />
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {t.id === "prediction" && (isPro ? <Sparkles size={14} color={tab === t.id ? "#0b0b0b" : C.amber} /> : <Lock size={12} color={tab === t.id ? "#0b0b0b" : C.muted} />)}
                {t.label}
              </div>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ── Overview Tab ── */}
        {tab === "overview" && (
          <motion.div key="overview" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
              {subjects.map(({ name, icon, color }) => {
                const d = subjectBreakdown[name];
                if (!d) return null;
                const pct = d.total ? Math.round((d.correct / d.total) * 100) : 0;
                const statusColor = pct >= 70 ? C.green : pct >= 50 ? C.amber : C.red;
                return (
                  <div key={name} className="premium-card" style={{ padding: "24px", position: "relative" }}>
                    <div style={{ position: "absolute", top: 12, right: 12 }}>
                      <div style={{ background: `${color}14`, padding: 8, borderRadius: 12, color }}>{icon}</div>
                    </div>
                    <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, textTransform: "uppercase", marginBottom: 8 }}>{name}</div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                      <span className="mono" style={{ fontSize: 32, fontWeight: 700, color: statusColor }}>{pct}%</span>
                    </div>
                    <div style={{ fontSize: 13, color: C.muted, marginTop: 4, fontWeight: 600 }}>{d.correct} / {d.total} Correct</div>
                    
                    <div style={{ display: "flex", gap: 6, marginTop: 16 }}>
                      <div style={{ flex: 1, height: 4, background: "#242424", borderRadius: 10, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: statusColor }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              style={{ marginTop: 20, padding: "16px 20px", background: accuracy >= 70 ? "rgba(74,222,128,0.08)" : accuracy >= 50 ? "rgba(245,181,68,0.08)" : "rgba(248,113,113,0.08)", border: `1px solid ${accuracy >= 70 ? "rgba(74,222,128,0.3)" : accuracy >= 50 ? "rgba(245,181,68,0.3)" : "rgba(248,113,113,0.3)"}`, borderRadius: 16, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ background: "#202020", width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: `1px solid ${C.border}` }}>
                {accuracy >= 70 ? <Trophy size={18} color={C.green} /> : accuracy >= 50 ? <TrendingUp size={18} color={C.amber} /> : <Target size={18} color={C.red} />}
              </div>
              <p style={{ margin: 0, fontSize: 13.5, color: accuracy >= 70 ? C.green : accuracy >= 50 ? C.amber : C.red, fontWeight: 700, lineHeight: 1.4 }}>
                {accuracy >= 70 ? "Legendary performance! You're clearly above the competition." : accuracy >= 50 ? "Solid effort. Sharp targeting on missed topics will skyrocket your rank." : "The base is set. Now focus on precision and review every missed question."}
              </p>
            </motion.div>
          </motion.div>
        )}

        {/* ── Questions Tab ── */}
        {tab === "questions" && (
          <motion.div key="questions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Filters */}
            <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
              {[
                { id: "all", label: "All Questions", icon: <Layout size={14} /> },
                { id: "correct", label: "Correct", icon: <CheckCircle2 size={14} />, color: C.green },
                { id: "wrong", label: "Mistakes", icon: <X size={14} />, color: C.red },
                { id: "skipped", label: "Skipped", icon: <Info size={14} />, color: C.amber },
              ].map(f => (
                <button key={f.id} onClick={() => setQFilter(f.id)}
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", borderRadius: 12, border: "1.5px solid", borderColor: qFilter === f.id ? (f.color || C.lime) : C.border, background: qFilter === f.id ? `${(f.color || C.lime)}14` : C.card, color: qFilter === f.id ? (f.color || C.lime) : C.muted, fontSize: 12, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}>
                  {f.icon} {f.label}
                </button>
              ))}
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              {filteredQs.map((q, ii) => {
                const origIdx = questionResults.indexOf(q);
                const isOpen = expandedQ === origIdx;
                const statusColor = q.isCorrect ? C.green : q.userAnswer === undefined ? C.amber : C.red;
                return (
                  <motion.div layout key={origIdx} className="premium-card" 
                    style={{ padding: "18px 24px", cursor: "pointer", border: isOpen ? `1.5px solid ${statusColor}55` : `1px solid ${C.border}` }}
                    onClick={() => setExpandedQ(isOpen ? null : origIdx)}>
                    
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 10, background: `${statusColor}14`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: statusColor }}>{origIdx + 1}</span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", gap: 6, marginBottom: 4, flexWrap: "wrap", alignItems: "center" }}>
                          <span style={{ fontSize: 10, fontWeight: 800, color: subjectColors[q.subject], textTransform: "uppercase" }}>{q.subject}</span>
                          <span style={{ fontSize: 10, color: C.faint }}>•</span>
                          <span style={{ fontSize: 10, color: C.faint, fontWeight: 700 }}>{q.topic}</span>
                          {isSafeImageUrl(q.image) && (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 9.5, fontWeight: 800, color: "#c084fc", background: "rgba(192,132,252,0.12)", border: "1px solid rgba(192,132,252,0.28)", padding: "1px 6px", borderRadius: 99 }}>
                              <ImageIcon size={10} /> Diagram
                            </span>
                          )}
                        </div>
                        <div style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.text, lineHeight: 1.6, overflowWrap: "anywhere" }}>
                          {q.q?.trim() ? <MathText text={q.q} /> : <span style={{ color: C.muted, fontStyle: "italic" }}>Diagram question — tap to view figure</span>}
                        </div>
                      </div>
                      <ChevronRight size={18} color={C.faint} style={{ transform: isOpen ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s", flexShrink: 0 }} />
                    </div>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden" }}>
                          <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1.5px solid ${C.border}`, display: "grid", gap: 16 }}>
                            {isSafeImageUrl(q.image) && (
                              <div>
                                <button
                                  type="button"
                                  className="an-diagram-btn"
                                  onClick={(e) => { e.stopPropagation(); setLightbox({ src: q.image, alt: `Question ${origIdx + 1} · ${q.subject}` }); }}
                                  title="Zoom diagram"
                                >
                                  <img src={q.image} alt={`Question ${origIdx + 1} diagram`} />
                                  <span style={{ position: "absolute", right: 7, bottom: 7, display: "inline-flex", alignItems: "center", gap: 3, background: "rgba(11,11,11,0.78)", color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 7px", borderRadius: 99 }}>
                                    <ZoomIn size={11} /> Zoom
                                  </span>
                                </button>
                              </div>
                            )}

                            <div style={{ display: "grid", gap: 10 }}>
                              {q.options.map((opt, oi) => {
                                const isCorrect = oi === q.ans;
                                const isUser = oi === q.userAnswer;
                                const optImg = isSafeImageUrl(q.optionImages?.[oi]) ? q.optionImages[oi] : "";
                                let borderColor = C.border, bg = "#202020", labelColor = C.muted;
                                if (isCorrect) { borderColor = "rgba(74,222,128,0.5)"; bg = "rgba(74,222,128,0.08)"; labelColor = C.green; }
                                if (isUser && !isCorrect) { borderColor = "rgba(248,113,113,0.5)"; bg = "rgba(248,113,113,0.08)"; labelColor = C.red; }
                                
                                return (
                                  <div key={oi} style={{ display: "flex", alignItems: optImg ? "flex-start" : "center", gap: 12, padding: "12px 16px", borderRadius: 14, border: "2px solid", borderColor, background: bg }}>
                                    <div className="mono" style={{ width: 24, height: 24, borderRadius: "50%", background: "#161616", border: "1.5px solid", borderColor: labelColor, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: labelColor, flexShrink: 0 }}>
                                      {String.fromCharCode(65+oi)}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0, display: "grid", gap: optImg ? 8 : 0, fontSize: 13.5, fontWeight: (isCorrect || isUser) ? 700 : 600, color: (isCorrect || isUser) ? C.text : C.muted, overflowWrap: "anywhere" }}>
                                      {opt ? <MathText text={opt} /> : null}
                                      {optImg && (
                                        <div>
                                          <img
                                            src={optImg}
                                            alt={`Option ${String.fromCharCode(65 + oi)}`}
                                            onClick={(e) => { e.stopPropagation(); setLightbox({ src: optImg, alt: `Q${origIdx + 1} · Option ${String.fromCharCode(65 + oi)}` }); }}
                                            style={{ maxHeight: 96, maxWidth: "100%", objectFit: "contain", background: "#f8f9fa", padding: 5, borderRadius: 8, cursor: "zoom-in" }}
                                          />
                                        </div>
                                      )}
                                    </div>
                                    {isCorrect && <Check size={16} color={C.green} style={{ marginLeft: "auto", flexShrink: 0 }} />}
                                    {isUser && !isCorrect && <X size={16} color={C.red} style={{ marginLeft: "auto", flexShrink: 0 }} />}
                                  </div>
                                );
                              })}
                            </div>

                            {(q.explanation?.trim() || isSafeImageUrl(q.explanationImage)) && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  padding: "13px 16px", borderRadius: 14,
                                  background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.25)",
                                  fontSize: 13, color: "#d1fae5", lineHeight: 1.65, overflowWrap: "anywhere",
                                }}
                              >
                                <div style={{ fontSize: 10.5, fontWeight: 800, color: C.green, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
                                  Solution Explanation
                                </div>
                                {q.explanation?.trim() && <MathText text={q.explanation} />}
                                {isSafeImageUrl(q.explanationImage) && (
                                  <div style={{ marginTop: 10 }}>
                                    <button
                                      type="button"
                                      className="an-diagram-btn"
                                      onClick={(e) => { e.stopPropagation(); setLightbox({ src: q.explanationImage, alt: `Q${origIdx + 1} · Solution Diagram` }); }}
                                    >
                                      <img src={q.explanationImage} alt={`Q${origIdx + 1} solution diagram`} style={{ maxHeight: 220 }} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ── Topics Tab ── */}
        {tab === "topics" && (
          <motion.div key="topics" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
              {topicEntries.map(([topic, d]) => {
                const p = Math.round((d.correct / d.total) * 100);
                const color = p >= 60 ? C.green : p >= 40 ? C.amber : C.red;
                return (
                  <div key={topic} className="premium-card" style={{ padding: "20px 24px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: subjectColors[d.subject], textTransform: "uppercase", marginBottom: 4 }}>{d.subject}</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>{topic}</div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div className="mono" style={{ fontSize: 22, fontWeight: 700, color }}>{p}%</div>
                        <div style={{ fontSize: 11, color: C.faint, fontWeight: 700 }}>{d.correct}/{d.total} Correct</div>
                      </div>
                    </div>
                    <div style={{ height: 8, background: "#242424", borderRadius: 10, overflow: "hidden" }}>
                      <motion.div initial={{ width: 0 }} animate={{ width: `${p}%` }} style={{ height: "100%", background: color, borderRadius: 10 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ── Prediction Tab ── */}
        {tab === "prediction" && (
          <motion.div key="prediction" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            {!isPro ? (
              <div className="premium-card" style={{ padding: "60px 40px", textAlign: "center", position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ position: "absolute", top: -80, left: -80, width: 250, height: 250, background: "rgba(200,247,81,0.06)", borderRadius: "50%", filter: "blur(50px)" }} />
                <div style={{ position: "absolute", bottom: -80, right: -80, width: 250, height: 250, background: "rgba(167,139,250,0.06)", borderRadius: "50%", filter: "blur(50px)" }} />
                
                <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  style={{ width: 80, height: 80, borderRadius: 24, background: C.lime, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24, boxShadow: "0 10px 25px rgba(200,247,81,0.25)" }}>
                  <Crown size={38} color="#0b0b0b" />
                </motion.div>
                
                <h2 style={{ margin: "0 0 16px", color: C.text, fontSize: 26, fontWeight: 800, letterSpacing: -0.8 }}>Unlock Pro Rankings</h2>
                <p style={{ margin: "0 0 32px", color: C.muted, fontSize: 15, maxWidth: 460, lineHeight: 1.7, fontWeight: 500 }}>
                   Get an accurate 2025 rank estimation and discover specific college branches you qualify for based on your performance in this paper.
                </p>
                
                <div style={{ display: "flex", gap: 16, marginBottom: 40, flexWrap: "wrap", justifyContent: "center" }}>
                  {[
                    { icon: <Target size={18} />, label: "Rank AI" },
                    { icon: <Building2 size={18} />, label: "College Matcher" },
                    { icon: <Sparkles size={18} />, label: "Category Edge" }
                  ].map(feat => (
                    <div key={feat.label} style={{ background: "#202020", padding: "12px 20px", borderRadius: 16, border: `1.5px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: 700, color: C.text }}>
                      <span style={{ color: C.lime }}>{feat.icon}</span> {feat.label}
                    </div>
                  ))}
                </div>

                <button onClick={onUpgrade} 
                  style={{ padding: "16px 40px", background: C.lime, border: "none", borderRadius: 18, color: "#0b0b0b", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 12px 30px rgba(200,247,81,0.25)", transition: "all 0.3s" }}
                  onMouseEnter={e => e.currentTarget.style.transform = "scale(1.02) translateY(-2px)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "scale(1) translateY(0)"}>
                  <Zap size={18} fill="#0b0b0b" /> Upgrade to Pro Excellence
                </button>
              </div>
            ) : (
              <PredictionComponent score={correct} category={predCategory} onCategoryChange={setPredCategory} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    {lightbox && (
      <ImageLightbox
        src={lightbox.src}
        alt={lightbox.alt}
        onClose={() => setLightbox(null)}
      />
    )}
    </main>
  );
}

function PredictionComponent({ score, category, onCategoryChange }) {
  const s = Math.min(160, Math.max(0, score));
  const generalRank = predictRank(s);
  const mult = CATEGORY_MULTIPLIERS[category] || 1;
  const catRank = Math.round(generalRank / mult);
  const catKey = CATEGORY_TO_KEY[category] || "OC";
  
  const results = COLLEGES
    .filter(c => c.branches["CSE"])
    .map(c => {
      const closing = c.branches["CSE"][catKey] ?? c.branches["CSE"]["OC"] ?? null;
      if (!closing) return null;
      const ratio = catRank / closing;
      let chance;
      if (ratio <= 0.6) chance = "Safe";
      else if (ratio <= 0.85) chance = "Good";
      else if (ratio <= 1.0) chance = "Moderate";
      else chance = null;
      return { ...c, closing, chance, ratio };
    })
    .filter(c => c && c.chance)
    .sort((a,b) => a.ratio - b.ratio)
    .slice(0, 10);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div className="premium-card" style={{ padding: "32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, flexWrap: "wrap", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 50, height: 50, borderRadius: 16, background: C.limeDim, border: `1px solid ${C.limeBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sparkles size={24} color={C.lime} />
            </div>
            <div>
              <h3 style={{ margin: "0 0 4px", fontSize: 20, color: C.text, fontWeight: 800 }}>Outcome Simulator</h3>
              <div style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>Score Profile: {score} Units</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 13, color: C.muted, fontWeight: 700 }}>Category:</span>
            <select value={category} onChange={e => onCategoryChange(e.target.value)} 
              style={{ padding: "10px 18px", borderRadius: 14, border: `1.5px solid ${C.border}`, background: C.soft, color: C.text, fontSize: 14, fontWeight: 700, fontFamily: "'Plus Jakarta Sans',sans-serif", cursor: "pointer", outline: "none" }}>
              {CATEGORIES.map(c => <option key={c} value={c} style={{ background: C.card, color: C.text }}>{c}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
          {[
            { label: "General Rank", val: generalRank, color: C.lime, bg: C.limeDim, border: C.limeBorder },
            { label: `${category} Rank`, val: catRank, color: C.purple, bg: "rgba(192,132,252,0.08)", border: "rgba(192,132,252,0.3)" },
          ].map(stat => (
            <div key={stat.label} style={{ background: stat.bg, padding: "24px", borderRadius: 20, border: `1px solid ${stat.border}` }}>
              <div style={{ fontSize: 11, color: stat.color, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>{stat.label}</div>
              <div className="mono" style={{ fontSize: 32, fontWeight: 700, color: stat.color }}>{stat.val.toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="premium-card" style={{ padding: "32px" }}>
        <h3 style={{ margin: "0 0 24px", fontSize: 18, color: C.text, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
          <Building2 size={20} color={C.lime} /> Best Fit Colleges (CSE)
        </h3>
        <div style={{ display: "grid", gap: 12 }}>
          {results.length > 0 ? results.map(col => (
            <div key={col.name} className="college-card" style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px", background: "#202020", border: `1.5px solid ${C.border}`, borderRadius: 18, transition: "all 0.2s" }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "#161616", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Building2 size={20} color={C.muted} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 800, background: col.chance === "Safe" ? "rgba(74,222,128,0.12)" : col.chance === "Good" ? C.limeDim : "rgba(245,181,68,0.12)", color: col.chance === "Safe" ? C.green : col.chance === "Good" ? C.lime : C.amber, padding: "3px 10px", borderRadius: 20, border: "1px solid currentColor" }}>{col.chance}</span>
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: C.text, marginBottom: 2 }}>{col.name}</div>
                <div style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>{col.place}</div>
              </div>
              <div className="college-rank" style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: 10, color: C.faint, fontWeight: 800, textTransform: "uppercase", marginBottom: 2 }}>Closing Rank</div>
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{col.closing.toLocaleString()}</div>
              </div>
            </div>
          )) : (
            <div style={{ textAlign: "center", padding: "40px", color: C.muted, fontSize: 14, fontWeight: 600 }}>
              No immediate CSE matches. High competition area detected.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AnalysisPage;
