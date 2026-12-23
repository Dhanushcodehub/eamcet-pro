import { useNavigate } from "react-router-dom";
import { GraduationCap, ArrowRight, Pencil, Flame, Trophy, CheckCircle2 } from "lucide-react";
import { buildGoalSummary } from "../lib/goalTarget.js";

function ReadinessRing({ pct, size = 58, stroke = 5.5, color = "#c8f751" }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)", display: "block" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#262626" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ - (circ * clamped) / 100}
          style={{ transition: "stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Outfit', sans-serif",
          fontVariantNumeric: "tabular-nums",
          fontSize: size >= 64 ? 15 : 13,
          fontWeight: 800,
          color: "#f5f5f5",
        }}
      >
        {clamped}%
      </div>
    </div>
  );
}

export default function GoalTargetCard({ goal, sessions = [], accuracy = 0, onStartMock, compact = false }) {
  const navigate = useNavigate();
  const summary = buildGoalSummary(goal, sessions, accuracy);

  // Empty prompt when no target college/rank is saved yet
  if (!summary.hasGoal) {
    return (
      <div
        className="dash-card"
        style={{
          background: "#191919",
          border: "1px dashed #343434",
          borderRadius: 18,
          padding: compact ? "16px" : "18px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: "1 1 200px" }}>
          <div
            style={{
              width: 38, height: 38, borderRadius: 11,
              background: "rgba(200,247,81,0.12)", border: "1px solid rgba(200,247,81,0.28)",
              color: "#c8f751", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}
          >
            <GraduationCap size={19} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: "#f5f5f5" }}>Set your dream college</div>
            <div style={{ fontSize: 11.5, color: "#8c8c8c", marginTop: 2 }}>
              Track exact marks needed for your target seat.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/onboarding?switch=1")}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "#c8f751", color: "#0b0b0b", border: "none", borderRadius: 10,
            padding: "8px 13px", fontSize: 12, fontWeight: 800, cursor: "pointer",
            fontFamily: "inherit", whiteSpace: "nowrap",
          }}
        >
          Pick College <ArrowRight size={13} />
        </button>
      </div>
    );
  }

  const accent = summary.onTrack ? "#4ade80" : "#c8f751";
  const ringColor = summary.onTrack ? "#4ade80" : summary.readinessPct >= 65 ? "#c8f751" : "#fbbf77";

  // Compact Bento version (fits cleanly inside Dashboard right column alongside StreakCalendar)
  if (compact) {
    return (
      <section
        className="dash-card"
        style={{
          background: "#191919",
          border: "1px solid #272727",
          borderRadius: 20,
          padding: 18,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          position: "relative",
          overflow: "hidden",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute", top: -55, right: -45, width: 170, height: 170, borderRadius: "50%",
            background: `radial-gradient(circle, ${summary.onTrack ? "rgba(74,222,128,0.14)" : "rgba(200,247,81,0.12)"}, transparent 70%)`,
            pointerEvents: "none",
          }}
        />

        {/* Header row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, position: "relative", zIndex: 1 }}>
          <span
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              fontSize: 9.5, fontWeight: 800, letterSpacing: "0.09em", textTransform: "uppercase",
              color: accent,
            }}
          >
            {summary.onTrack ? <CheckCircle2 size={11} /> : <Flame size={11} />} Dream Goal · {summary.badgeText}
          </span>
          <button
            type="button"
            onClick={() => navigate("/onboarding?switch=1")}
            title="Edit target college & rank"
            style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              background: "#232323", color: "#bdbdbd", border: "1px solid #2e2e2e",
              borderRadius: 8, padding: "4px 9px", fontSize: 11, fontWeight: 700,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            <Pencil size={11} /> Edit
          </button>
        </div>

        {/* Ring + College name */}
        <div style={{ display: "flex", alignItems: "center", gap: 13, position: "relative", zIndex: 1 }}>
          <ReadinessRing pct={summary.readinessPct} size={58} stroke={5.5} color={ringColor} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3
              style={{
                margin: 0, fontSize: 14.5, fontWeight: 800, color: "#f6f6f6",
                lineHeight: 1.3, letterSpacing: "-0.02em",
                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
              }}
            >
              {summary.targetCollegeShort || `Rank Under ${summary.targetRank.toLocaleString("en-IN")}`}
            </h3>
            <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              {summary.targetBranch && (
                <span style={{ color: "#c8f751", fontWeight: 800, background: "rgba(200,247,81,0.1)", padding: "1px 7px", borderRadius: 99, fontSize: 10 }}>
                  {summary.targetBranch}
                </span>
              )}
              <span style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums" }}>
                Rank ≤ {summary.targetRank.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* 3 crisp metrics */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, position: "relative", zIndex: 1 }}>
          <div style={{ background: "#141414", border: "1px solid #242424", borderRadius: 11, padding: "9px 10px" }}>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Target</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 16, fontWeight: 800, color: "#c8f751", marginTop: 2 }}>
              {summary.targetMarks}<span style={{ fontSize: 10.5, color: "#777" }}>/160</span>
            </div>
          </div>
          <div style={{ background: "#141414", border: "1px solid #242424", borderRadius: 11, padding: "9px 10px" }}>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Best</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 16, fontWeight: 800, color: "#f4f4f4", marginTop: 2 }}>
              {summary.totalPapers > 0 ? summary.bestMarks : "—"}
            </div>
          </div>
          <div style={{ background: "#141414", border: "1px solid #242424", borderRadius: 11, padding: "9px 10px" }}>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Gap</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 16, fontWeight: 800, color: summary.onTrack ? "#4ade80" : "#fbbf77", marginTop: 2 }}>
              {summary.totalPapers === 0 ? `${summary.targetMarks}m` : summary.onTrack ? "0m" : `-${summary.marksGap}m`}
            </div>
          </div>
        </div>

        {/* Thin progress line + concise push + action */}
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ height: 6, background: "#252525", borderRadius: 99, overflow: "hidden", marginBottom: 10 }}>
            <div
              style={{
                height: "100%",
                width: `${summary.totalPapers > 0 ? Math.max(4, summary.readinessPct) : 0}%`,
                background: ringColor,
                borderRadius: 99,
                transition: "width 0.8s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </div>
          <p style={{ margin: "0 0 12px", fontSize: 11.5, color: "#9a9a9a", lineHeight: 1.5 }}>
            {summary.pushMessage}
          </p>
          {onStartMock && (
            <button
              type="button"
              onClick={onStartMock}
              style={{
                width: "100%", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
                background: "#c8f751", color: "#0b0b0b", border: "none", borderRadius: 10,
                padding: "9px 12px", fontSize: 12.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit",
              }}
            >
              {summary.onTrack ? <Trophy size={13} /> : <Flame size={13} />}
              {summary.totalPapers === 0 ? "Take first benchmark" : "Push to goal"} <ArrowRight size={13} />
            </button>
          )}
        </div>
      </section>
    );
  }

  // Wide sleek horizontal card for ProgressPage (harmonizes directly above AccuracyRing card)
  return (
    <section
      style={{
        background: "#191919",
        border: "1px solid #272727",
        borderRadius: 18,
        padding: "16px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 18,
        flexWrap: "wrap",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, flex: "1 1 280px", minWidth: 0 }}>
        <ReadinessRing pct={summary.readinessPct} size={62} stroke={6} color={ringColor} />
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 4 }}>
            <span style={{ fontSize: 9.5, fontWeight: 800, color: accent, letterSpacing: "0.09em", textTransform: "uppercase" }}>
              {summary.badgeText}
            </span>
            {summary.targetBranch && (
              <span style={{ fontSize: 10, fontWeight: 800, color: "#0b0b0b", background: "#c8f751", padding: "1px 7px", borderRadius: 99 }}>
                {summary.targetBranch}
              </span>
            )}
            {summary.examYear && (
              <span style={{ fontSize: 10.5, color: "#8c8c8c", fontWeight: 600 }}>
                {summary.examYear}{summary.classLabel ? ` · ${summary.classLabel}` : ""}
              </span>
            )}
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#f6f6f6", lineHeight: 1.25 }}>
            {summary.targetCollegeShort || `Target Rank #${summary.targetRank.toLocaleString("en-IN")}`}
          </div>
          <div style={{ fontSize: 11.5, color: "#969696", marginTop: 4 }}>{summary.pushMessage}</div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 14, fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums" }}>
          <div>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase" }}>Target</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#c8f751" }}>{summary.targetMarks}/160</div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase" }}>Gap</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: summary.onTrack ? "#4ade80" : "#fbbf77" }}>
              {summary.totalPapers === 0 ? `${summary.targetMarks}m` : summary.onTrack ? "0m" : `-${summary.marksGap}m`}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase" }}>Est. Rank</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#7dd3fc" }}>
              {summary.projectedRank ? `#${summary.projectedRank.toLocaleString("en-IN")}` : "—"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => navigate("/onboarding?switch=1")}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              background: "#232323", color: "#d4d4d4", border: "1px solid #303030",
              borderRadius: 10, padding: "8px 12px", fontSize: 12, fontWeight: 700,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            <Pencil size={12} /> Edit
          </button>
          {onStartMock && (
            <button
              type="button"
              onClick={onStartMock}
              style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                background: "#c8f751", color: "#0b0b0b", border: "none",
                borderRadius: 10, padding: "8px 13px", fontSize: 12, fontWeight: 800,
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              Practice <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
