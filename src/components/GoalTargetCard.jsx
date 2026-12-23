import { useNavigate } from "react-router-dom";
import { GraduationCap, Target, ArrowRight, Pencil, Flame, Trophy, Sparkles, CheckCircle2 } from "lucide-react";
import { buildGoalSummary } from "../lib/goalTarget.js";

export default function GoalTargetCard({ goal, sessions = [], accuracy = 0, onStartMock, compact = false }) {
  const navigate = useNavigate();
  const summary = buildGoalSummary(goal, sessions, accuracy);

  if (!summary.hasGoal) {
    return (
      <div
        style={{
          background: "linear-gradient(135deg, #171e0e 0%, #141414 60%, #121820 100%)",
          border: "1px dashed rgba(200,247,81,0.38)",
          borderRadius: 18,
          padding: compact ? "16px 18px" : "20px 22px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: "1 1 260px" }}>
          <div
            style={{
              width: 44, height: 44, borderRadius: 13,
              background: "rgba(200,247,81,0.14)", border: "1px solid rgba(200,247,81,0.32)",
              color: "#c8f751", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}
          >
            <GraduationCap size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 800, color: "#f5f5f5" }}>
              Set your dream college &amp; rank target
            </div>
            <div style={{ fontSize: 12, color: "#969696", marginTop: 3, lineHeight: 1.45 }}>
              Pick from all 177 TS EAMCET colleges so your dashboard tracks the exact marks you need.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/onboarding?switch=1")}
          style={{
            display: "inline-flex", alignItems: "center", gap: 7,
            background: "#c8f751", color: "#0b0b0b", border: "none", borderRadius: 11,
            padding: "10px 16px", fontSize: 13, fontWeight: 800, cursor: "pointer",
            fontFamily: "inherit", whiteSpace: "nowrap",
          }}
        >
          Pick Target College <ArrowRight size={14} />
        </button>
      </div>
    );
  }

  const barColor = summary.onTrack ? "#4ade80" : summary.readinessPct >= 75 ? "#c8f751" : "#fbbf77";

  return (
    <section
      style={{
        background: "linear-gradient(135deg, #171e0e 0%, #141414 55%, #111820 100%)",
        border: `1px solid ${summary.onTrack ? "rgba(74,222,128,0.42)" : "rgba(200,247,81,0.32)"}`,
        borderRadius: 20,
        padding: compact ? "18px" : "20px 22px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      {/* Subtle glow */}
      <div
        style={{
          position: "absolute", top: -60, right: -50, width: 220, height: 220, borderRadius: "50%",
          background: `radial-gradient(circle, ${summary.onTrack ? "rgba(74,222,128,0.16)" : "rgba(200,247,81,0.14)"}, transparent 70%)`,
          pointerEvents: "none",
        }}
      />

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
        <div style={{ minWidth: 0, flex: "1 1 260px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 7 }}>
            <span
              style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                fontSize: 10, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
                color: summary.onTrack ? "#4ade80" : "#c8f751",
                background: summary.onTrack ? "rgba(74,222,128,0.14)" : "rgba(200,247,81,0.12)",
                border: `1px solid ${summary.onTrack ? "rgba(74,222,128,0.34)" : "rgba(200,247,81,0.28)"}`,
                padding: "3px 9px", borderRadius: 99,
              }}
            >
              {summary.onTrack ? <CheckCircle2 size={11} /> : <Flame size={11} />} {summary.badgeText}
            </span>
            {summary.examYear && (
              <span style={{ fontSize: 10.5, fontWeight: 700, color: "#9a9a9a", background: "#1e1e1e", padding: "3px 9px", borderRadius: 99 }}>
                Target {summary.examYear}{summary.classLabel ? ` · ${summary.classLabel}` : ""}
              </span>
            )}
          </div>

          <h2 style={{ margin: 0, fontSize: compact ? 17.5 : 19.5, fontWeight: 800, color: "#f6f6f6", letterSpacing: "-0.02em", lineHeight: 1.25 }}>
            {summary.targetCollegeShort ? (
              <>
                <span style={{ color: "#c8f751" }}>{summary.targetCollegeShort}</span>
                {summary.targetBranch ? <span style={{ color: "#d4d4d4" }}> · {summary.targetBranch}</span> : null}
              </>
            ) : (
              <>Target Rank <span style={{ color: "#c8f751", fontFamily: "'Outfit', sans-serif" }}>#{summary.targetRank.toLocaleString("en-IN")}</span></>
            )}
          </h2>
          {summary.targetCollegePlace && (
            <div style={{ fontSize: 11.5, color: "#8c8c8c", marginTop: 3 }}>
              {summary.targetCollegePlace} · Goal Rank ≤ <strong style={{ color: "#d4d4d4", fontFamily: "'Outfit', sans-serif" }}>{summary.targetRank.toLocaleString("en-IN")}</strong>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => navigate("/onboarding?switch=1")}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "#1e1e1e", color: "#d4d4d4", border: "1px solid #2e2e2e",
              borderRadius: 10, padding: "7px 12px", fontSize: 12, fontWeight: 700,
              cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
            }}
          >
            <Pencil size={12} /> Edit Goal
          </button>
          {onStartMock && (
            <button
              type="button"
              onClick={onStartMock}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                background: "#c8f751", color: "#0b0b0b", border: "none",
                borderRadius: 10, padding: "8px 13px", fontSize: 12, fontWeight: 800,
                cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
              }}
            >
              Push to Goal <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Metrics Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
          gap: 9,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid #262626", borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>Target Score</div>
          <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 19, fontWeight: 800, color: "#c8f751", marginTop: 3 }}>
            {summary.targetMarks}<span style={{ fontSize: 12, color: "#8c8c8c", fontWeight: 600 }}>/160</span>
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid #262626", borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>Your Best</div>
          <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 19, fontWeight: 800, color: "#f4f4f4", marginTop: 3 }}>
            {summary.totalPapers > 0 ? summary.bestMarks : "—"}
            {summary.totalPapers > 0 && <span style={{ fontSize: 12, color: "#8c8c8c", fontWeight: 600 }}>/160</span>}
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid #262626", borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>Gap to Goal</div>
          <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 19, fontWeight: 800, color: summary.onTrack ? "#4ade80" : "#fbbf77", marginTop: 3 }}>
            {summary.totalPapers === 0 ? `${summary.targetMarks}m` : summary.onTrack ? "Reached!" : `-${summary.marksGap}m`}
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid #262626", borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>Est. Rank Now</div>
          <div style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 19, fontWeight: 800, color: "#7dd3fc", marginTop: 3 }}>
            {summary.projectedRank ? `#${summary.projectedRank.toLocaleString("en-IN")}` : "—"}
          </div>
        </div>
      </div>

      {/* Progress Bar toward Goal */}
      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, color: "#9a9a9a", marginBottom: 6 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 700, color: "#d4d4d4" }}>
            <Target size={13} color={barColor} /> Goal Readiness
          </span>
          <span style={{ fontFamily: "'Outfit', sans-serif", fontVariantNumeric: "tabular-nums", fontWeight: 800, color: barColor }}>
            {summary.readinessPct}% of target
          </span>
        </div>
        <div style={{ height: 10, background: "#222", borderRadius: 99, overflow: "hidden", position: "relative" }}>
          <div
            style={{
              height: "100%",
              width: `${summary.totalPapers > 0 ? Math.max(4, summary.readinessPct) : 0}%`,
              background: summary.onTrack
                ? "linear-gradient(90deg, #22c55e, #4ade80)"
                : "linear-gradient(90deg, #a3e635, #c8f751)",
              borderRadius: 99,
              boxShadow: `0 0 12px ${barColor}55`,
              transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          />
        </div>
      </div>

      {/* Push message */}
      <div
        style={{
          display: "flex", alignItems: "center", gap: 9,
          fontSize: 12.5, color: "#cfcfcf", lineHeight: 1.5,
          background: "rgba(255,255,255,0.03)", border: "1px solid #242424",
          borderRadius: 11, padding: "9px 12px", position: "relative", zIndex: 1,
        }}
      >
        {summary.onTrack ? <Trophy size={15} color="#4ade80" style={{ flexShrink: 0 }} /> : <Sparkles size={15} color="#c8f751" style={{ flexShrink: 0 }} />}
        <span>{summary.pushMessage}</span>
      </div>
    </section>
  );
}
