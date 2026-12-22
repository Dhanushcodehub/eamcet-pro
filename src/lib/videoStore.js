// ============================================================
//  videoStore — Chapter-wise YouTube playlist & topic videos
//  Synced globally through Firestore `config/videos`.
//  Admin edits them in /admin → Video Lectures; students watch
//  and track Done / Bookmarked / Notes in /videos.
// ============================================================

import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase.js";

const VIDEO_CACHE_KEY = "eamcet_video_catalog_v1";

export const VIDEO_TAGS = [
  { id: "Core",      color: "#c8f751", bg: "rgba(200,247,81,0.12)" },
  { id: "Important", color: "#fbbf77", bg: "rgba(251,191,119,0.14)" },
  { id: "PYQs",      color: "#7dd3fc", bg: "rgba(125,211,252,0.14)" },
  { id: "Shortcut",  color: "#d8b4fe", bg: "rgba(216,180,254,0.14)" },
];

export const SUBJECT_META = {
  Physics:     { color: "#c8f751", tint: "rgba(200,247,81,0.12)" },
  Chemistry:   { color: "#7dd3fc", tint: "rgba(125,211,252,0.12)" },
  Mathematics: { color: "#fbbf77", tint: "rgba(251,191,119,0.12)" },
};

/** Parse any YouTube video or playlist URL into embed + thumbnail metadata. */
export function parseYouTubeUrl(rawUrl = "") {
  const url = String(rawUrl || "").trim();
  if (!url) return { valid: false, isPlaylist: false, videoId: "", listId: "", embedUrl: "", thumbnailUrl: "" };

  let videoId = "";
  let listId = "";

  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host.includes("youtu.be")) {
      videoId = parsed.pathname.replace(/^\//, "").split("/")[0];
      listId = parsed.searchParams.get("list") || "";
    } else if (host.includes("youtube.com") || host.includes("youtube-nocookie.com")) {
      listId = parsed.searchParams.get("list") || "";
      if (parsed.pathname.startsWith("/watch")) {
        videoId = parsed.searchParams.get("v") || "";
      } else if (parsed.pathname.startsWith("/embed/")) {
        const seg = parsed.pathname.split("/embed/")[1]?.split("/")[0];
        if (seg && seg !== "videoseries") videoId = seg;
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/shorts/")[1]?.split("/")[0];
      } else if (parsed.pathname.startsWith("/live/")) {
        videoId = parsed.pathname.split("/live/")[1]?.split("/")[0];
      }
    }
  } catch (_) {
    return { valid: false, isPlaylist: false, videoId: "", listId: "", embedUrl: "", thumbnailUrl: "" };
  }

  const isPlaylist = Boolean(listId && !videoId);
  let embedUrl = "";
  if (videoId && listId) {
    embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?list=${encodeURIComponent(listId)}&rel=0`;
  } else if (videoId) {
    embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`;
  } else if (listId) {
    embedUrl = `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0`;
  }

  return {
    valid: Boolean(embedUrl),
    isPlaylist,
    videoId,
    listId,
    embedUrl,
    thumbnailUrl: videoId ? `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg` : "",
  };
}

// Sample YouTube URLs seeded for immediate preview (admin can replace any link in /admin → Video Lectures)
const SAMPLE_URLS = [
  "https://www.youtube.com/watch?v=kqtD5dpn9C8",
  "https://www.youtube.com/watch?v=WUvTyaaNkzM",
  "https://www.youtube.com/watch?v=fNk_zzaMoSs",
  "https://www.youtube.com/watch?v=aircAruvnKk",
  "https://www.youtube.com/watch?v=rStL7niR7gs",
  "https://www.youtube.com/watch?v=HEfHFsfGXjs",
];

const CHAPTER_LISTS = {
  Physics: [
    "Physical World and Measurement",
    "Kinematics",
    "Laws of Motion",
    "Work, Energy and Power",
    "Rotational Motion",
    "Gravitation",
    "Properties of Matter",
    "Thermodynamics",
    "Waves & Oscillations",
    "Electrostatics",
    "Current Electricity",
    "Magnetism",
    "Optics",
    "Modern Physics",
    "Semiconductors",
  ],
  Chemistry: [
    "Basic Concepts",
    "Atomic Structure",
    "Chemical Bonding",
    "States of Matter",
    "Thermochemistry",
    "Equilibrium",
    "Redox & Electrochemistry",
    "Chemical Kinetics",
    "Coordination Chemistry",
    "Organic: Basics",
    "Organic: Reactions",
    "Aromatic Chemistry",
    "Biomolecules & Polymers",
    "s & p-Block Elements",
    "d & f-Block, Metallurgy",
  ],
  Mathematics: [
    "Sets, Relations & Functions",
    "Algebra: Complex Numbers",
    "Algebra: Matrices",
    "Quadratic Equations",
    "Progressions & Series",
    "Permutations & Combinations",
    "Probability",
    "Trigonometry",
    "Coordinate: Straight Lines",
    "Coordinate: Circles, Conics",
    "3D Geometry",
    "Vectors",
    "Differential Calculus",
    "Integral Calculus",
    "Differential Equations",
  ],
};

function slug(str) {
  return String(str).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function buildDefaultCatalog() {
  const catalog = {};
  Object.entries(CHAPTER_LISTS).forEach(([subject, chapters], sIdx) => {
    catalog[subject] = chapters.map((name, i) => {
      const chId = `${slug(subject)}-${slug(name)}`;
      const baseUrl = SAMPLE_URLS[(sIdx * 3 + i) % SAMPLE_URLS.length];
      const altUrl = SAMPLE_URLS[(sIdx * 3 + i + 1) % SAMPLE_URLS.length];
      const pyqUrl = SAMPLE_URLS[(sIdx * 3 + i + 2) % SAMPLE_URLS.length];
      return {
        id: chId,
        order: i + 1,
        title: name,
        playlistUrl: baseUrl,
        playlistTitle: `${name} — Full Chapter Playlist`,
        estimatedTime: i % 2 === 0 ? "2h 15m" : "1h 45m",
        videos: [
          {
            id: `${chId}-v1`,
            title: `${name}: Complete One-Shot Concept`,
            url: baseUrl,
            duration: "45 min",
            tag: "Core",
          },
          {
            id: `${chId}-v2`,
            title: `Most Important Topics & Formulas`,
            url: altUrl,
            duration: "25 min",
            tag: "Important",
          },
          {
            id: `${chId}-v3`,
            title: `Previous Year EAMCET PYQs Solved`,
            url: pyqUrl,
            duration: "32 min",
            tag: "PYQs",
          },
        ],
      };
    });
  });
  return catalog;
}

export function emptyVideoCatalog() {
  return { Physics: [], Chemistry: [], Mathematics: [] };
}

export function cachedVideoCatalog() {
  try {
    const raw = JSON.parse(localStorage.getItem(VIDEO_CACHE_KEY) || "null");
    if (raw && typeof raw === "object") return raw;
  } catch (_) {}
  return emptyVideoCatalog();
}

export async function fetchVideoCatalog({ throwOnError = false } = {}) {
  const snap = throwOnError ? await db.get("config/videos") : await db.get("config/videos").catch(() => null);
  const catalog = snap?.catalog && typeof snap.catalog === "object"
    ? snap.catalog
    : emptyVideoCatalog();
  try { localStorage.setItem(VIDEO_CACHE_KEY, JSON.stringify(catalog)); } catch (_) {}
  return catalog;
}

export async function saveVideoCatalog(catalog) {
  try { localStorage.setItem(VIDEO_CACHE_KEY, JSON.stringify(catalog)); } catch (_) {}
  await db.set("config/videos", { catalog, updatedAt: Date.now() });
  return catalog;
}

/** Real-time subscription to config/videos for instant student updates when Admin edits links. */
export function subscribeVideoCatalog(onUpdate) {
  if (typeof window === "undefined" || !window._firebaseDb) {
    onUpdate(cachedVideoCatalog());
    return () => {};
  }
  const ref = doc(window._firebaseDb, "config", "videos");
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists() && snap.data()?.catalog) {
        const cat = snap.data().catalog;
        try { localStorage.setItem(VIDEO_CACHE_KEY, JSON.stringify(cat)); } catch (_) {}
        onUpdate(cat);
      } else {
        onUpdate(emptyVideoCatalog());
      }
    },
    () => {
      onUpdate(cachedVideoCatalog());
    }
  );
}
