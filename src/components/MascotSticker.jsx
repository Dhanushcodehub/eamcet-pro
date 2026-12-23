import React from "react";

// Reusable fixed-position, low-opacity mascot & die-cut cartoon doodle props for EAMCET Pro.
// Strictly follows Eamy's palette: acid-lime (#c8f751), sky (#7dd3fc), amber (#fbbf77), ink (#0b0b0b), sticker rim (#f8f8f4).

const MASCOT_SRCS = {
  hero: "/mascots/mascot-hero.webp",
  dashboard: "/mascots/mascot-dashboard.webp",
  papers: "/mascots/mascot-papers.webp",
  flashcards: "/mascots/mascot-flashcards.webp",
  streak: "/mascots/mascot-streak.webp",
  results: "/mascots/mascot-results.webp",
  podium: "/mascots/mascot-podium.webp",
  books: "/mascots/mascot-books.webp",
  doubts: "/mascots/mascot-doubts.webp",
  offline: "/mascots/mascot-offline.webp",
  loading: "/mascots/mascot-loading.webp",
  notfound: "/mascots/mascot-404.webp",
  notifications: "/mascots/mascot-notifications.webp",
  profile: "/mascots/mascot-profile.webp",
  empty: "/mascots/mascot-empty.webp",
  planner: "/mascots/mascot-planner.webp",
  videos: "/mascots/mascot-videos.webp",
  syllabus: "/mascots/mascot-syllabus.webp",
  refer: "/mascots/mascot-refer.webp",
};

export function MascotSticker({
  name = "hero",
  alt = "Eamy — EAMCET Pro mascot",
  size = 110,
  opacity = 1,
  tilt = 0,
  eager = false,
  className = "",
  style = {},
}) {
  const src = MASCOT_SRCS[name] || MASCOT_SRCS.hero;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      className={`eamy-sticker ${className}`}
      style={{
        height: size,
        width: "auto",
        maxWidth: "100%",
        objectFit: "contain",
        display: "block",
        userSelect: "none",
        opacity,
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        pointerEvents: "none",
        transition: "opacity 0.24s ease, transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1)",
        ...style,
      }}
    />
  );
}

// Shared fixed-position styles (no bobbing; dashboard cards tilt + brighten on hover)
export function MascotStyles() {
  return (
    <style>{`
      .eamy-sticker {
        will-change: opacity, transform;
      }
      .dash-card:hover .eamy-sticker,
      .dash-stat:hover .eamy-sticker,
      .dash-quick:hover .eamy-sticker,
      .dash-trend a:hover .eamy-sticker,
      .dash-card:hover .dash-doodle,
      .dash-trend a:hover .dash-doodle {
        opacity: 0.95 !important;
        transform: rotate(-5deg) scale(1.05);
      }
      .dash-doodle {
        transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .doodle-sticker {
        display: block;
        flex-shrink: 0;
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
      }
    `}</style>
  );
}

// Every SVG doodle uses identical geometry for its #f8f8f4 die-cut rim and foreground ink strokes,
// guaranteeing 100% aligned, crisp sticker borders across all browsers and screen densities.

export function DoodleTrophy({ size = 48 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" fill="#f8f8f4">
        <path d="M22 24h-7c0 10 4 14 10 14" />
        <path d="M58 24h7c0 10-4 14-10 14" />
        <path d="M22 18h36v14c0 12-8 20-18 20s-18-8-18-20V18Z" />
        <rect x="35" y="51" width="10" height="10" rx="2" />
        <rect x="24" y="60" width="32" height="8" rx="4" />
      </g>
      <path d="M22 24h-7c0 10 4 14 10 14" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="#fbbf77" />
      <path d="M58 24h7c0 10-4 14-10 14" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="#fbbf77" />
      <path d="M22 18h36v14c0 12-8 20-18 20s-18-8-18-20V18Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="4" strokeLinejoin="round" />
      <path d="M28 23h7v11c0 4 2 8 4 10-7-1-11-7-11-15V23Z" fill="#ffe1a8" opacity="0.7" />
      <rect x="35" y="51" width="10" height="10" rx="2" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.8" />
      <rect x="24" y="60" width="32" height="8" rx="4" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.8" />
      <path d="M40 26l2.3 4.6 5.1.8-3.7 3.6.9 5.1L40 37.7l-4.6 2.4.9-5.1-3.7-3.6 5.1-.8L40 26Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="2.8" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleRoadmap({ size = 56 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 88 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeLinejoin="round" strokeLinecap="round" fill="#f8f8f4">
        <path d="M14 63 C25 51, 23 36, 40 36 C55 36, 54 21, 71 19" strokeWidth="20" fill="none" />
        <circle cx="14" cy="63" r="6" strokeWidth="8" />
        <circle cx="40" cy="36" r="5" strokeWidth="8" />
        <path d="M62 11v24" strokeWidth="10" />
        <path d="M62 11l16 6.5L62 24V11Z" strokeWidth="9" />
      </g>
      <path d="M14 63 C25 51, 23 36, 40 36 C55 36, 54 21, 71 19" stroke="#0b0b0b" strokeWidth="14" strokeLinecap="round" fill="none" />
      <path d="M14 63 C25 51, 23 36, 40 36 C55 36, 54 21, 71 19" stroke="#334155" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M14 63 C25 51, 23 36, 40 36 C55 36, 54 21, 71 19" stroke="#c8f751" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" fill="none" />
      <circle cx="14" cy="63" r="6" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="3.5" />
      <circle cx="40" cy="36" r="5" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3" />
      <path d="M62 11v24" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" />
      <path d="M62 11l16 6.5L62 24V11Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleTarget({ size = 48 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeLinejoin="round" strokeLinecap="round" fill="#f8f8f4">
        <circle cx="38" cy="42" r="21" strokeWidth="9" />
        <path d="M39 41 L64 16" strokeWidth="10" />
        <path d="M55 15l10 1-1 10-4-5-5-6Z" strokeWidth="8" />
      </g>
      <circle cx="38" cy="42" r="21" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="4" />
      <circle cx="38" cy="42" r="14" fill="#ffffff" stroke="#0b0b0b" strokeWidth="3.5" />
      <circle cx="38" cy="42" r="7" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3" />
      <path d="M39 41 L64 16" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" />
      <path d="M55 15l10 1-1 10-4-5-5-6Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="2.8" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleRocket({ size = 48 }) {
  // Exact matching geometry for both the #f8f8f4 sticker backing and the foreground ink paths
  const body = "M56 16c-12 2-24 10-32 22l18 18c12-8 20-20 22-32 1-5-3-9-8-8Z";
  const finL = "M26 42l-10 2 6-10 8 4-4 4Z";
  const finR = "M38 54l-2 10 10-6-4-8-4 4Z";
  const flame = "M26 52c-6 4-8 10-8 14 4 0 10-2 14-8";
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" fill="#f8f8f4">
        <path d={flame} />
        <path d={finL} />
        <path d={finR} />
        <path d={body} />
      </g>
      <path d={flame} fill="#fb923c" stroke="#0b0b0b" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M24 54c-3 2-4 5-4 8 3 0 6-1 8-4" fill="#c8f751" />
      <path d={finL} fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.2" strokeLinejoin="round" />
      <path d={finR} fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.2" strokeLinejoin="round" />
      <path d={body} fill="#c8f751" stroke="#0b0b0b" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="46" cy="34" r="6" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="3.2" />
      <circle cx="44" cy="32" r="2" fill="#ffffff" />
    </svg>
  );
}

export function DoodleChart({ size = 48 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" fill="#f8f8f4">
        <rect x="14" y="42" width="12" height="22" rx="3" />
        <rect x="34" y="30" width="12" height="34" rx="3" />
        <rect x="54" y="18" width="12" height="46" rx="3" />
        <path d="M13 34 C24 28, 36 22, 52 13" fill="none" />
        <path d="M47 11l8 1-3 8" />
      </g>
      <rect x="14" y="42" width="12" height="22" rx="3" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="3.5" />
      <rect x="34" y="30" width="12" height="34" rx="3" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.5" />
      <rect x="54" y="18" width="12" height="46" rx="3" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.5" />
      <path d="M13 34 C24 28, 36 22, 52 13" stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M47 11l8 1-3 8" stroke="#0b0b0b" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="#c8f751" />
    </svg>
  );
}

export function DoodleBolt({ size = 40 }) {
  const bolt = "M36 6L14 34h16l-4 24 24-30H34l2-22Z";
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d={bolt} stroke="#f8f8f4" strokeWidth="9" strokeLinejoin="round" fill="#f8f8f4" />
      <path d={bolt} fill="#c8f751" stroke="#0b0b0b" strokeWidth="3.8" strokeLinejoin="round" />
    </svg>
  );
}

export function DoodleCrystal({ size = 48 }) {
  return (
    <svg className="doodle-sticker" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="#f8f8f4" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" fill="#f8f8f4">
        <circle cx="40" cy="36" r="22" />
        <path d="M24 58h32l-4 9H28l-4-9Z" />
      </g>
      <circle cx="40" cy="36" r="22" fill="#7dd3fc" stroke="#0b0b0b" strokeWidth="4" />
      <path d="M26 28c2-6 8-10 14-10" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 27l13 6-13 6-13-6 13-6Z" fill="#c8f751" stroke="#0b0b0b" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 36v6c0 2 3.6 4 8 4s8-2 8-4v-6" fill="#0b0b0b" />
      <path d="M24 58h32l-4 9H28l-4-9Z" fill="#fbbf77" stroke="#0b0b0b" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

export default MascotSticker;
