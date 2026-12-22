import React from "react";

// Reusable animated sticker component & matching cartoon-doodle props for EAMCET Pro
// All assets share Eamy's exact palette: acid-lime (#c8f751), sky (#7dd3fc), amber (#fbbf77), ink (#0b0b0b), sticker rim (#f8f8f4).

const MASCOT_SRCS = {
  hero: "/mascots/mascot-hero.png",
  papers: "/mascots/mascot-papers.png",
  flashcards: "/mascots/mascot-flashcards.png",
  streak: "/mascots/mascot-streak.png",
  empty: "/mascots/mascot-empty.png",
};

export function MascotSticker({
  name = "hero",
  alt = "Eamy — EAMCET Pro mascot",
  size = 120,
  float = false,
  tilt = 0,
  className = "",
  style = {},
}) {
  const src = MASCOT_SRCS[name] || MASCOT_SRCS.hero;
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`eamy-sticker ${float ? "eamy-float" : ""} ${className}`}
      style={{
        height: size,
        width: "auto",
        objectFit: "contain",
        display: "block",
        userSelect: "none",
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        filter: "drop-shadow(0 12px 22px rgba(0, 0, 0, 0.45))",
        transition: "transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.28s ease",
        ...style,
      }}
    />
  );
}

// Inject shared interactive sticker animation styles once
export function MascotStyles() {
  return (
    <style>{`
      @keyframes eamyFloat {
        0%, 100% { transform: translateY(0px) rotate(var(--eamy-rot, 0deg)); }
        50% { transform: translateY(-7px) rotate(calc(var(--eamy-rot, 0deg) + 2deg)); }
      }
      @keyframes eamyWiggle {
        0%, 100% { transform: rotate(0deg) scale(1); }
        25% { transform: rotate(-5deg) scale(1.06); }
        75% { transform: rotate(5deg) scale(1.06); }
      }
      .eamy-float {
        animation: eamyFloat 3.6s ease-in-out infinite;
      }
      .eamy-card-hover:hover .eamy-sticker,
      .dash-quick:hover .eamy-sticker,
      .dash-stat:hover .eamy-sticker,
      .dash-card:hover .eamy-sticker,
      .eamy-hover-parent:hover .eamy-sticker {
        transform: translateY(-5px) scale(1.08) rotate(-3deg);
        filter: drop-shadow(0 16px 26px rgba(0, 0, 0, 0.55));
      }
      .eamy-sticker:active {
        transform: scale(0.95) rotate(2deg) !important;
      }
      .doodle-sticker {
        filter: drop-shadow(0 8px 16px rgba(0,0,0,0.4));
        transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .dash-quick:hover .doodle-sticker,
      .dash-stat:hover .doodle-sticker,
      .eamy-hover-parent:hover .doodle-sticker {
        transform: translateY(-4px) scale(1.1) rotate(-4deg);
      }
    `}</style>
  );
}

// Matching cartoon-doodle die-cut sticker SVG props (thick black ink + cream sticker rim)
export function DoodleTrophy({ size = 56 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      {/* Sticker backing */}
      <g stroke="#f8f8f4" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M22 18h36v14c0 12-8 20-18 20s-18-8-18-20V18Z" />
        <path d="M22 24h-7c0 10 4 14 10 14M58 24h7c0 10-4 14-10 14" />
        <path d="M40 52v10M28 64h24" />
      </g>
      {/* Cup body */}
      <path d="M22 24h-7c0 10 4 14 10 14" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="#fbbf77" />
      <path d="M58 24h7c0 10-4 14-10 14" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="#fbbf77" />
      <path d="M22 18h36v14c0 12-8 20-18 20s-18-8-18-20V18Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="4" strokeLinejoin="round" />
      <path d="M28 23h8v12c0 4 2 8 4 10-8-1-12-8-12-16V23Z" fill="#ffe1a8" opacity="0.7" />
      <rect x="35" y="51" width="10" height="10" rx="2" fill="#c8f751" stroke="#0b0b0b" strokeWidth="4" />
      <rect x="24" y="60" width="32" height="8" rx="4" fill="#c8f751" stroke="#0b0b0b" strokeWidth="4" />
      <path d="M40 26l2.4 4.8 5.3.8-3.8 3.7.9 5.3L40 38l-4.8 2.6.9-5.3-3.8-3.7 5.3-.8L40 26Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="15" cy="14" r="3" fill="#c8f751" stroke="#0b0b0b" strokeWidth="2" />
      <path d="M65 11l1.5 3.5L70 16l-3.5 1.5L65 21l-1.5-3.5L60 16l3.5-1.5L65 11Z" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleRoadmap({ size = 64 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 88 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 64 C24 52, 22 36, 40 36 C56 36, 54 20, 72 18" />
        <path d="M62 12v22" />
        <path d="M62 12l16 6-16 6" />
        <circle cx="14" cy="63" r="6" />
        <circle cx="40" cy="36" r="5" />
      </g>
      <path d="M12 64 C24 52, 22 36, 40 36 C56 36, 54 20, 72 18" stroke="#0b0b0b" strokeWidth="14" strokeLinecap="round" fill="none" />
      <path d="M12 64 C24 52, 22 36, 40 36 C56 36, 54 20, 72 18" stroke="#334155" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M14 62 C25 51, 23 36, 40 36 C55 36, 54 21, 69 19" stroke="#c8f751" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" fill="none" />
      <circle cx="14" cy="63" r="6" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="3.5" />
      <circle cx="40" cy="36" r="5" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3" />
      <path d="M62 10v25" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" />
      <path d="M62 10l17 7-17 7V10Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleTarget({ size = 56 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="38" cy="42" r="24" fill="#f8f8f4" />
      <circle cx="38" cy="42" r="21" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="4" />
      <circle cx="38" cy="42" r="14" fill="#ffffff" stroke="#0b0b0b" strokeWidth="3.5" />
      <circle cx="38" cy="42" r="7" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3" />
      <g stroke="#f8f8f4" strokeWidth="7" strokeLinecap="round">
        <path d="M40 40 L64 16" />
        <path d="M56 16h8v8" />
      </g>
      <path d="M39 41 L64 16" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" />
      <path d="M55 15l10 1-1 10-4-5-5-6Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="15" cy="19" r="3" fill="#c8f751" stroke="#0b0b0b" strokeWidth="2" />
    </svg>
  );
}

export function DoodleRocket({ size = 58 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M48 12c10 10 10 24 0 36l-8 8-14-14 8-8c12-10 14-22 14-22Z" />
        <path d="M24 44l-9 1 5-9M36 56l-1 9 9-5" />
        <path d="M26 52c-6 4-8 10-8 14 4 0 10-2 14-8" />
      </g>
      <path d="M26 52c-6 4-8 10-8 14 4 0 10-2 14-8" fill="#fb923c" stroke="#0b0b0b" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M24 54c-3 2-4 5-4 8 3 0 6-1 8-4" fill="#c8f751" />
      <path d="M26 42l-10 2 6-10 8 4-4 4Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M38 54l-2 10 10-6-4-8-4 4Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M56 16c-12 2-24 10-32 22l18 18c12-8 20-20 22-32 1-5-3-9-8-8Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="46" cy="34" r="6" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="3.2" />
      <circle cx="44" cy="32" r="2" fill="#ffffff" />
      <path d="M16 18l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleChart({ size = 56 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <rect x="14" y="42" width="12" height="22" rx="3" />
        <rect x="34" y="30" width="12" height="34" rx="3" />
        <rect x="54" y="18" width="12" height="46" rx="3" />
        <path d="M14 34 L34 22 L54 12" />
      </g>
      <rect x="14" y="42" width="12" height="22" rx="3" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="3.5" />
      <rect x="34" y="30" width="12" height="34" rx="3" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.5" />
      <rect x="54" y="18" width="12" height="46" rx="3" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.5" />
      <path d="M13 34 C24 28, 36 22, 52 13" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M47 11l8 1-3 8" stroke="#0b0b0b" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="#c8f751" />
    </svg>
  );
}

export function DoodleBolt({ size = 44 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M36 6L14 34h16l-4 24 24-30H34l2-22Z" stroke="#f8f8f4" strokeWidth="8" strokeLinejoin="round" />
      <path d="M36 6L14 34h16l-4 24 24-30H34l2-22Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.8" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleCrystal({ size = 58 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="40" cy="36" r="22" />
        <path d="M24 58h32l-4 8H28l-4-8Z" />
      </g>
      <circle cx="40" cy="36" r="22" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="4" />
      <path d="M26 28c2-6 8-10 14-10" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 27l13 6-13 6-13-6 13-6Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 36v6c0 2 3.6 4 8 4s8-2 8-4v-6" fill="#0b0b0b" />
      <path d="M24 58h32l-4 9H28l-4-9Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M64 14l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default MascotSticker;
