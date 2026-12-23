import React from "react";

/**
 * Industry-level animated EAMCET Pro brand loader.
 * Pure GPU-accelerated CSS (transform/opacity) using the already-precached
 * /logo-white.png mark + Anton wordmark, so it renders instantaneously on frame 1.
 */
export default function LogoLoader({
  label = "",
  fullScreen = false,
  compact = false,
  showWordmark = true,
  style = {},
}) {
  const ringSize = compact ? 64 : 96;
  const logoHeight = compact ? 26 : 38;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || "Loading EAMCET Pro"}
      className="ep-loader-root"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: compact ? 12 : 18,
        padding: compact ? "16px 12px" : 24,
        background: fullScreen ? "#0f0f0f" : "transparent",
        minHeight: fullScreen ? "100dvh" : undefined,
        width: fullScreen ? "100%" : undefined,
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        ...style,
      }}
    >
      <style>{`
        @keyframes epSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes epSpinReverse {
          to { transform: rotate(-360deg); }
        }
        @keyframes epBreath {
          0%, 100% { transform: scale(0.95); filter: drop-shadow(0 0 8px rgba(200,247,81,0.22)); }
          50% { transform: scale(1.06); filter: drop-shadow(0 0 20px rgba(200,247,81,0.55)); }
        }
        @keyframes epGlow {
          0%, 100% { opacity: 0.45; transform: scale(0.92); }
          50% { opacity: 0.9; transform: scale(1.12); }
        }
        @keyframes epBeam {
          0% { transform: translateX(-110%); }
          100% { transform: translateX(220%); }
        }
        @keyframes epShimmer {
          0% { background-position: -160% 0; }
          100% { background-position: 160% 0; }
        }
        .ep-loader-stage {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ep-loader-glow {
          position: absolute;
          inset: -18px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(200,247,81,0.20) 0%, rgba(200,247,81,0.04) 55%, transparent 72%);
          animation: epGlow 2.2s ease-in-out infinite;
          pointer-events: none;
        }
        .ep-loader-ring-outer {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2.5px solid rgba(255,255,255,0.07);
          border-top-color: #c8f751;
          border-right-color: rgba(200,247,81,0.42);
          animation: epSpin 1.05s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
        }
        .ep-loader-ring-inner {
          position: absolute;
          inset: 8px;
          border-radius: 50%;
          border: 1.5px dashed rgba(200,247,81,0.28);
          animation: epSpinReverse 5s linear infinite;
        }
        .ep-loader-core {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
        }
        .ep-loader-logo {
          display: block;
          width: auto;
          object-fit: contain;
          user-select: none;
          animation: epBreath 2.1s ease-in-out infinite;
        }
        .ep-loader-wordmark {
          font-family: 'Anton', sans-serif;
          font-weight: 400;
          letter-spacing: 0.05em;
          line-height: 1;
          text-transform: uppercase;
          display: inline-flex;
          align-items: center;
          background: linear-gradient(110deg, #f4f4f4 35%, #ffffff 48%, #c8f751 54%, #f4f4f4 68%);
          background-size: 240% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: epShimmer 2.6s linear infinite;
        }
        .ep-loader-wordmark span {
          color: #c8f751;
          -webkit-text-fill-color: #c8f751;
        }
        .ep-loader-bar {
          position: relative;
          height: 3px;
          border-radius: 99px;
          background: #1e1e1e;
          overflow: hidden;
        }
        .ep-loader-bar > i {
          position: absolute;
          top: 0;
          bottom: 0;
          left: 0;
          width: 45%;
          border-radius: 99px;
          background: linear-gradient(90deg, transparent, #c8f751, #e8ff9c, transparent);
          animation: epBeam 1.25s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .ep-loader-ring-outer,
          .ep-loader-ring-inner,
          .ep-loader-logo,
          .ep-loader-glow,
          .ep-loader-wordmark,
          .ep-loader-bar > i {
            animation-duration: 4s;
          }
        }
      `}</style>

      <div className="ep-loader-stage" style={{ width: ringSize, height: ringSize }}>
        <div className="ep-loader-glow" aria-hidden="true" />
        <div className="ep-loader-ring-outer" aria-hidden="true" />
        {!compact && <div className="ep-loader-ring-inner" aria-hidden="true" />}
        <div className="ep-loader-core">
          <img
            src="/logo-white.png"
            alt="EAMCET Pro"
            width={logoHeight}
            height={logoHeight}
            className="ep-loader-logo"
            draggable={false}
            style={{ height: logoHeight, width: "auto" }}
          />
        </div>
      </div>

      {showWordmark && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: compact ? 7 : 10 }}>
          <div className="ep-loader-wordmark" style={{ fontSize: compact ? 18 : 25 }}>
            EAMCET<span>PRO</span>
          </div>
          <div className="ep-loader-bar" style={{ width: compact ? 96 : 138 }} aria-hidden="true">
            <i />
          </div>
        </div>
      )}

      {label ? (
        <span style={{ color: "#8c8c8c", fontSize: compact ? 12 : 13, fontWeight: 600, letterSpacing: "0.01em" }}>
          {label}
        </span>
      ) : null}
    </div>
  );
}
