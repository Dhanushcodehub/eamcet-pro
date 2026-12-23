import { useId } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, ArrowRight, Pencil, Flame, Trophy, CheckCircle2 } from "lucide-react";
import { buildGoalSummary } from "../lib/goalTarget.js";

const WAVE_CSS = `
  @keyframes goalWaveDrift {
    0%   { transform: translateX(0); }
    100% { transform: translateX(-220px); }
  }
  .goal-wave-front { animation: goalWaveDrift 4.4s linear infinite; }
  .goal-wave-back  { animation: goalWaveDrift 6.8s linear infinite reverse; }
`;

// Matches the Study Planner Pomodoro liquid-wave orb style with dual-layer drifting
// waves, glossy glass rim, and dual-tone high-contrast clipped percentage digits.
function WaveProgressOrb({ pct, size = 72, palette }) {
  const uid = useId().replace(/:/g, "");
  const orbClipId = `goal-orb-clip-${uid}`;
  const textClipId = `goal-text-clip-${uid}`;

  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const waveY = 220 - (clamped / 100) * 224;

  const wavePathBack = "M0,14 C55,2 110,26 165,14 C220,2 275,26 330,14 C385,2 440,26 440,14 L440,280 L0,280 Z";
  const wavePathFront = "M0,12 C55,24 110,0 165,12 C220,24 275,0 330,12 C385,24 440,0 440,12 L440,280 L0,280 Z";

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        position: "relative",
        background: "#111111",
        border: `2px solid ${clamped > 0 ? palette.front : "#2c2c2c"}`,
        boxShadow: clamped > 0
          ? `0 0 0 4px ${palette.glow}, 0 10px 24px rgba(0,0,0,0.45)`
          : "0 10px 24px rgba(0,0,0,0.38)",
        overflow: "hidden",
        flexShrink: 0,
        transition: "border-color 0.3s ease, box-shadow 0.3s ease",
      }}
    >
      <svg viewBox="0 0 220 220" width="100%" height="100%" role="img" aria-label={`Goal readiness ${clamped}%`} style={{ display: "block" }}>
        <defs>
          <clipPath id={orbClipId}>
            <circle cx="110" cy="110" r="108" />
          </clipPath>
          <clipPath id={textClipId}>
            <g style={{ transform: `translateY(${waveY - 12}px)`, transition: "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}>
              <path d={wavePathFront} className="goal-wave-front" />
            </g>
          </clipPath>
        </defs>

        {/* Base light digits above the water line */}
        <text
          x="110"
          y="108"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#f5f5f5"
          style={{
            fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
            fontSize: 66,
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {clamped}%
        </text>
        <text
          x="110"
          y="154"
          textAnchor="middle"
          dominantBaseline="central"
          fill={palette.front}
          style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 19,
            fontWeight: 800,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          GOAL
        </text>

        {/* Liquid wave layers */}
        <g clipPath={`url(#${orbClipId})`}>
          <g style={{ transform: `translateY(${waveY - 14}px)`, transition: "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}>
            <path d={wavePathBack} fill={palette.back} opacity="0.58" className="goal-wave-back" />
          </g>
          <g style={{ transform: `translateY(${waveY - 12}px)`, transition: "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}>
            <path d={wavePathFront} fill={palette.front} opacity="0.94" className="goal-wave-front" />
          </g>
          {/* High-contrast dark ink clipped inside the wave */}
          <g clipPath={`url(#${textClipId})`}>
            <text
              x="110"
              y="108"
              textAnchor="middle"
              dominantBaseline="central"
              fill={palette.ink}
              style={{
                fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                fontSize: 66,
                fontWeight: 800,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {clamped}%
            </text>
            <text
              x="110"
              y="154"
              textAnchor="middle"
              dominantBaseline="central"
              fill={palette.ink}
              opacity="0.8"
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 19,
                fontWeight: 800,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              GOAL
            </text>
          </g>
        </g>

        {/* Glass sheen arc */}
        <path d="M 48 64 A 78 78 0 0 1 118 32" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function getWavePalette(summary) {
  if (summary.onTrack) {
    return { front: "#4ade80", back: "#16a34a", ink: "#052e16", glow: "rgba(74,222,128,0.16)" };
  }
  if (summary.readinessPct >= 60) {
    return { front: "#c8f751", back: "#93c529", ink: "#0b0b0b", glow: "rgba(200,247,81,0.16)" };
  }
  return { front: "#fbbf77", back: "#d97706", ink: "#231202", glow: "rgba(251,191,119,0.15)" };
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

  const palette = getWavePalette(summary);
  const accent = summary.onTrack ? "#4ade80" : "#c8f751";

  // Compact Bento version (Dashboard right column above StreakCalendar)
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
        <style>{WAVE_CSS}</style>
        <div
          style={{
            position: "absolute", top: -55, right: -45, width: 170, height: 170, borderRadius: "50%",
            background: `radial-gradient(circle, ${palette.glow}, transparent 70%)`,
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

        {/* Liquid Wave Orb + College name */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, position: "relative", zIndex: 1 }}>
          <WaveProgressOrb pct={summary.totalPapers > 0 ? summary.readinessPct : 0} size={74} palette={palette} />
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
            <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 5, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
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
            <div style={{ fontSize: 9.5, color: "#929292", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Target</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 16, fontWeight: 800, color: "#c8f751", marginTop: 2 }}>
              {summary.targetMarks}<span style={{ fontSize: 10.5, color: "#929292" }}>/160</span>
            </div>
          </div>
          <div style={{ background: "#141414", border: "1px solid #242424", borderRadius: 11, padding: "9px 10px" }}>
            <div style={{ fontSize: 9.5, color: "#929292", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Best</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 16, fontWeight: 800, color: "#f4f4f4", marginTop: 2 }}>
              {summary.totalPapers > 0 ? summary.bestMarks : "—"}
            </div>
          </div>
          <div style={{ background: "#141414", border: "1px solid #242424", borderRadius: 11, padding: "9px 10px" }}>
            <div style={{ fontSize: 9.5, color: "#929292", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Gap</div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 16, fontWeight: 800, color: summary.onTrack ? "#4ade80" : "#fbbf77", marginTop: 2 }}>
              {summary.totalPapers === 0 ? `${summary.targetMarks}m` : summary.onTrack ? "0m" : `-${summary.marksGap}m`}
            </div>
          </div>
        </div>

        {/* Concise push + action */}
        <div style={{ position: "relative", zIndex: 1 }}>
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

  // Wide horizontal card for ProgressPage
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
      <style>{WAVE_CSS}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 15, flex: "1 1 280px", minWidth: 0 }}>
        <WaveProgressOrb pct={summary.totalPapers > 0 ? summary.readinessPct : 0} size={78} palette={palette} />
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
            <div style={{ fontSize: 9.5, color: "#929292", fontWeight: 700, textTransform: "uppercase" }}>Target</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#c8f751" }}>{summary.targetMarks}/160</div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, color: "#929292", fontWeight: 700, textTransform: "uppercase" }}>Gap</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: summary.onTrack ? "#4ade80" : "#fbbf77" }}>
              {summary.totalPapers === 0 ? `${summary.targetMarks}m` : summary.onTrack ? "0m" : `-${summary.marksGap}m`}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, color: "#929292", fontWeight: 700, textTransform: "uppercase" }}>Est. Rank</div>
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
