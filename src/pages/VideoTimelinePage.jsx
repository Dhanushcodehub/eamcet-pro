import { useState, useEffect, useMemo, useRef } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import {
  Play, ExternalLink, Check, ChevronDown, ChevronRight, Search, Bookmark,
  Atom, FlaskConical, Compass, Clock, Sparkles, X, ArrowLeft, ArrowRight,
  ListVideo, StickyNote, Cloud, CloudOff, PlayCircle
} from "lucide-react";
import { db } from "../lib/firebase.js";
import {
  subscribeVideoCatalog, cachedVideoCatalog, parseYouTubeUrl,
  VIDEO_TAGS, SUBJECT_META,
} from "../lib/videoStore.js";
import { MascotSticker } from "../components/MascotSticker.jsx";

const C = {
  bg: "#0f0f0f",
  card: "#171717",
  cardSoft: "#121212",
  border: "#262626",
  lime: "#c8f751",
  sky: "#7dd3fc",
  amber: "#fbbf77",
  text: "#f4f4f4",
  muted: "#919191",
  faint: "#5f5f5f",
};

const SUBJECT_ICONS = {
  Physics: <Atom size={15} />,
  Chemistry: <FlaskConical size={15} />,
  Mathematics: <Compass size={15} />,
};

function getTagMeta(tagId) {
  return VIDEO_TAGS.find((t) => t.id === tagId) || VIDEO_TAGS[0];
}

function normalizePlaylistKey(rawUrl = "") {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  const info = parseYouTubeUrl(trimmed);
  if (info.listId) return `list:${info.listId}`;
  if (info.videoId) return `vid:${info.videoId}`;
  return trimmed.toLowerCase().replace(/\/+$/, "");
}

const BROAD_PLAYLIST_RE = /\ball\s*chapters\b|\bcomplete\s+(physics|chemistry|math|mathematics|syllabus|subject)\b|\bfull\s+(physics|chemistry|math|mathematics|syllabus|subject)\b/i;

function isBroadPlaylist(title = "", usageCount = 1) {
  return usageCount >= 2 || BROAD_PLAYLIST_RE.test(String(title || ""));
}

function TactileCheck({ checked, onClick, label }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      aria-label={label}
      aria-checked={checked}
      role="checkbox"
      className={`vt-cb ${checked ? "checked" : ""}`}
    >
      {checked && (
        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
          <path d="M3.2 8.4L6.6 11.6L12.8 4.6" stroke="#0b0b0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

export default function VideoTimelinePage({ user }) {
  const isSignedIn = Boolean(user?.uid);
  const progressStorageKey = `eamcet_video_progress_${user?.uid || "guest"}`;

  const [catalog, setCatalog] = useState(cachedVideoCatalog);
  const [subject, setSubject] = useState("Physics");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | remaining | done | bookmarked
  const [expanded, setExpanded] = useState({}); // { [chapterId]: bool }
  const [playing, setPlaying] = useState(null); // { chapter, video, flatIdx }

  // User progress: { doneIds: [], bookmarkedIds: [], notes: { [videoId]: string }, lastWatchedId: string }
  const [progress, setProgress] = useState({ doneIds: [], bookmarkedIds: [], notes: {}, lastWatchedId: "" });
  const [syncState, setSyncState] = useState(isSignedIn ? "syncing" : "local");
  const hydratedRef = useRef(false);
  const remoteRef = useRef(false);
  const saveTimerRef = useRef(null);

  // Live catalog subscription (instant updates when Admin edits links in /admin)
  useEffect(() => {
    const unsub = subscribeVideoCatalog((nextCatalog) => {
      if (nextCatalog && typeof nextCatalog === "object") setCatalog(nextCatalog);
    });
    return () => unsub?.();
  }, []);

  // Expand first 2 chapters of selected subject automatically for inviting first glance
  useEffect(() => {
    const chapters = catalog[subject] || [];
    if (!chapters.length) return;
    setExpanded((prev) => {
      const hasAnyForSubject = chapters.some((ch) => prev[ch.id] !== undefined);
      if (hasAnyForSubject) return prev;
      const next = { ...prev };
      chapters.slice(0, 2).forEach((ch) => { next[ch.id] = true; });
      return next;
    });
  }, [subject, catalog]);

  // Load user video progress from Firestore (or localStorage for guests)
  useEffect(() => {
    hydratedRef.current = false;
    if (isSignedIn && window._firebaseDb) {
      setSyncState("syncing");
      const ref = doc(window._firebaseDb, "users", user.uid);
      const unsub = onSnapshot(
        ref,
        (snap) => {
          remoteRef.current = true;
          const p = snap.exists() ? snap.data()?.videoProgress : null;
          if (p && typeof p === "object") {
            setProgress({
              doneIds: Array.isArray(p.doneIds) ? p.doneIds : [],
              bookmarkedIds: Array.isArray(p.bookmarkedIds) ? p.bookmarkedIds : [],
              notes: p.notes && typeof p.notes === "object" ? p.notes : {},
              lastWatchedId: p.lastWatchedId || "",
            });
          }
          hydratedRef.current = true;
          setSyncState("synced");
          setTimeout(() => { remoteRef.current = false; }, 120);
        },
        () => {
          hydratedRef.current = true;
          setSyncState("error");
        }
      );
      return () => unsub();
    }

    try {
      const raw = JSON.parse(localStorage.getItem(progressStorageKey) || "null");
      if (raw && typeof raw === "object") {
        setProgress({
          doneIds: Array.isArray(raw.doneIds) ? raw.doneIds : [],
          bookmarkedIds: Array.isArray(raw.bookmarkedIds) ? raw.bookmarkedIds : [],
          notes: raw.notes && typeof raw.notes === "object" ? raw.notes : {},
          lastWatchedId: raw.lastWatchedId || "",
        });
      }
    } catch (_) {}
    hydratedRef.current = true;
    setSyncState("local");
    return undefined;
  }, [isSignedIn, user?.uid, progressStorageKey]);

  // Save user progress (guarded by hydratedRef)
  useEffect(() => {
    if (!hydratedRef.current || remoteRef.current) return undefined;
    try { localStorage.setItem(progressStorageKey, JSON.stringify(progress)); } catch (_) {}
    if (isSignedIn) {
      setSyncState("syncing");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        db.update(`users/${user.uid}`, { videoProgress: progress })
          .then(() => setSyncState("synced"))
          .catch(() => setSyncState("error"));
      }, 450);
    }
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [progress, isSignedIn, user?.uid, progressStorageKey]);

  const toggleDone = (videoId) => {
    setProgress((prev) => {
      const exists = prev.doneIds.includes(videoId);
      const doneIds = exists ? prev.doneIds.filter((id) => id !== videoId) : [...prev.doneIds, videoId];
      return { ...prev, doneIds, lastWatchedId: videoId };
    });
  };

  const toggleBookmark = (videoId) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedIds.includes(videoId);
      const bookmarkedIds = exists ? prev.bookmarkedIds.filter((id) => id !== videoId) : [...prev.bookmarkedIds, videoId];
      return { ...prev, bookmarkedIds };
    });
  };

  const updateNote = (videoId, text) => {
    setProgress((prev) => ({
      ...prev,
      notes: { ...prev.notes, [videoId]: text },
    }));
  };

  const markChapterAll = (chapter, markDone) => {
    const ids = (chapter.chapterItems || chapter.videos || []).map((v) => v.id);
    setProgress((prev) => {
      const set = new Set(prev.doneIds);
      ids.forEach((id) => (markDone ? set.add(id) : set.delete(id)));
      return { ...prev, doneIds: [...set] };
    });
  };

  const subjects = Object.keys(SUBJECT_META);
  const subjectChapters = catalog[subject] || [];
  const subColor = SUBJECT_META[subject]?.color || C.lime;

  // Detect subject-wide playlists (same URL reused across 2+ chapters or titled "All Chapters")
  // so they appear ONCE at the subject level instead of polluting the top of every single unit!
  const { subjectWidePlaylists, chapterItemsMap } = useMemo(() => {
    const urlCounts = new Map();
    subjectChapters.forEach((ch) => {
      const key = normalizePlaylistKey(ch.playlistUrl);
      if (key) urlCounts.set(key, (urlCounts.get(key) || 0) + 1);
    });

    const seenWide = new Set();
    const wideList = [];
    const itemsMap = new Map();

    subjectChapters.forEach((ch) => {
      const key = normalizePlaylistKey(ch.playlistUrl);
      const count = key ? (urlCounts.get(key) || 0) : 0;
      const isWide = Boolean(key && isBroadPlaylist(ch.playlistTitle, count));

      if (isWide && !seenWide.has(key)) {
        seenWide.add(key);
        wideList.push({
          id: `${subject.toLowerCase()}__wide_${key.replace(/[^a-z0-9]/gi, "_")}`,
          title: ch.playlistTitle || `${subject} Complete Playlist (All Chapters)`,
          url: ch.playlistUrl,
          duration: ch.estimatedTime || "Full Subject",
          tag: "All Chapters",
          isPlaylistNode: true,
          isSubjectWide: true,
          chapterCount: count,
        });
      }

      // Deduplicate chapter videos if a chapter's video repeats the exact same URL as the wide playlist
      const unitVideos = (ch.videos || []).filter(Boolean);

      // Put the chapter's OWN lecture videos FIRST.
      // Only attach a chapter-specific playlist at the BOTTOM if it is unique to this unit
      // and doesn't just duplicate one of its own lecture URLs.
      const ownPlaylistNode =
        ch.playlistUrl && !isWide
          ? (() => {
              const videoKeys = new Set(unitVideos.map((v) => normalizePlaylistKey(v.url)).filter(Boolean));
              if (videoKeys.has(key) && unitVideos.length > 0) return null;
              return {
                id: `${ch.id}__playlist`,
                title: ch.playlistTitle || `${ch.title} — Chapter Playlist`,
                url: ch.playlistUrl,
                duration: ch.estimatedTime || "Playlist",
                tag: "Playlist",
                isPlaylistNode: true,
              };
            })()
          : null;

      itemsMap.set(ch.id, [...unitVideos, ...(ownPlaylistNode ? [ownPlaylistNode] : [])]);
    });

    return { subjectWidePlaylists: wideList, chapterItemsMap: itemsMap };
  }, [subjectChapters, subject]);

  // Flat list of unique playable chapter items in current subject (for Next/Prev & accurate progress)
  const flatVideos = useMemo(() => {
    const list = [];
    subjectChapters.forEach((ch) => {
      const items = chapterItemsMap.get(ch.id) || [];
      items.forEach((v) => list.push({ chapter: ch, video: v }));
    });
    return list;
  }, [subjectChapters, chapterItemsMap]);

  const doneSet = useMemo(() => new Set(progress.doneIds), [progress.doneIds]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarkedIds), [progress.bookmarkedIds]);

  const subjectDoneCount = flatVideos.filter((item) => doneSet.has(item.video.id)).length;
  const subjectPct = flatVideos.length ? Math.round((subjectDoneCount / flatVideos.length) * 100) : 0;

  // Prefer the first unwatched specific chapter video (never a generic "All Chapters" playlist)
  const nextUp = useMemo(() => {
    const unwatchedLecture = flatVideos.find((item) => !item.video.isPlaylistNode && !doneSet.has(item.video.id));
    if (unwatchedLecture) return unwatchedLecture;
    return flatVideos.find((item) => !doneSet.has(item.video.id)) || flatVideos[0] || null;
  }, [flatVideos, doneSet]);

  const openPlayer = (chapter, video) => {
    const idx = flatVideos.findIndex((item) => item.video.id === video.id);
    setPlaying({ chapter, video, flatIdx: idx });
    setProgress((prev) => ({ ...prev, lastWatchedId: video.id }));
  };

  const navigatePlayer = (delta) => {
    if (!playing) return;
    const targetIdx = playing.flatIdx + delta;
    if (targetIdx < 0 || targetIdx >= flatVideos.length) return;
    const target = flatVideos[targetIdx];
    setPlaying({ chapter: target.chapter, video: target.video, flatIdx: targetIdx });
    setProgress((prev) => ({ ...prev, lastWatchedId: target.video.id }));
  };

  // Filtered chapters for timeline display
  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjectChapters
      .map((ch) => {
        const allItems = chapterItemsMap.get(ch.id) || [];
        const chMatches = !q || ch.title.toLowerCase().includes(q);
        const matchedItems = allItems.filter((v) => {
          const textOk = chMatches || v.title.toLowerCase().includes(q) || (v.tag || "").toLowerCase().includes(q);
          if (!textOk) return false;
          if (filter === "done") return doneSet.has(v.id);
          if (filter === "remaining") return !doneSet.has(v.id);
          if (filter === "bookmarked") return bookmarkSet.has(v.id);
          return true;
        });
        if (!matchedItems.length) return null;
        const totalInCh = allItems.length;
        const doneInCh = allItems.filter((v) => doneSet.has(v.id)).length;
        return { ...ch, chapterItems: allItems, visibleItems: matchedItems, totalInCh, doneInCh };
      })
      .filter(Boolean);
  }, [subjectChapters, chapterItemsMap, search, filter, doneSet, bookmarkSet]);

  const ytInfo = playing ? parseYouTubeUrl(playing.video.url) : null;

  return (
    <main style={{ color: C.text, fontFamily: "'Plus Jakarta Sans', sans-serif", maxWidth: 1120, margin: "0 auto", paddingBottom: 48 }}>
      <style>{`
        .vt-cb {
          width: 20px; height: 20px; border-radius: 6px; flex-shrink: 0; cursor: pointer;
          border: 1.7px solid #4d4d4d; background: rgba(255,255,255,0.03);
          display: inline-flex; align-items: center; justify-content: center; padding: 0;
          transition: all 0.16s ease;
        }
        .vt-cb:hover { border-color: ${C.lime}; background: rgba(200,247,81,0.08); }
        .vt-cb.checked {
          border-color: transparent;
          background: linear-gradient(135deg, #dbff75 0%, #a6dc2e 100%);
          box-shadow: 0 0 0 3px rgba(200,247,81,0.14);
        }

        .vt-sub-tab {
          display: inline-flex; align-items: center; gap: 7px; padding: 9px 17px;
          border-radius: 99px; border: 1px solid ${C.border}; background: ${C.cardSoft};
          color: ${C.muted}; font-family: inherit; font-size: 13px; font-weight: 700;
          cursor: pointer; transition: all 0.16s; flex-shrink: 0;
        }
        .vt-sub-tab:hover { border-color: #3d3d3d; color: ${C.text}; }
        .vt-sub-tab.active { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; }

        .vt-filter {
          padding: 6px 13px; border-radius: 99px; border: 1px solid ${C.border};
          background: ${C.cardSoft}; color: ${C.muted}; font-size: 11.5px; font-weight: 700;
          cursor: pointer; font-family: inherit; transition: all 0.15s; white-space: nowrap;
        }
        .vt-filter.active { background: rgba(200,247,81,0.13); border-color: rgba(200,247,81,0.42); color: ${C.lime}; }

        /* Vertical Timeline Tree */
        .vt-tree { position: relative; padding-left: 34px; }
        .vt-spine {
          position: absolute; left: 15px; top: 18px; bottom: 18px; width: 2px;
          background: linear-gradient(180deg, rgba(200,247,81,0.45) 0%, #262626 100%);
        }
        .vt-ch-wrap { position: relative; margin-bottom: 18px; }
        .vt-node {
          position: absolute; left: -34px; top: 14px; width: 32px; height: 32px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Outfit', sans-serif; font-size: 12px; font-weight: 800;
          background: #141414; border: 2px solid #353535; color: ${C.muted}; z-index: 2;
        }
        .vt-node.progress { border-color: ${C.sky}; color: ${C.sky}; box-shadow: 0 0 0 4px rgba(125,211,252,0.12); }
        .vt-node.done { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; box-shadow: 0 0 0 4px rgba(200,247,81,0.16); }

        .vt-ch-card {
          background: ${C.card}; border: 1px solid ${C.border}; border-radius: 18px; overflow: hidden;
          transition: border-color 0.18s;
        }
        .vt-ch-card:hover { border-color: #363636; }
        .vt-ch-head {
          display: flex; align-items: center; gap: 12px; padding: 14px 16px;
          cursor: pointer; background: transparent; border: none; width: 100%; text-align: left;
          font-family: inherit;
        }

        /* Indented tree branches inside expanded chapter */
        .vt-branches {
          position: relative; padding: 4px 14px 14px 36px; border-top: 1px solid #222;
          display: flex; flex-direction: column; gap: 9px; background: #121212;
        }
        .vt-branches::before {
          content: ""; position: absolute; left: 20px; top: 0; bottom: 26px; width: 2px; background: #2a2a2a;
        }
        .vt-branch-row {
          position: relative; background: #171717; border: 1px solid #252525; border-radius: 13px;
          padding: 11px 12px; display: flex; align-items: center; gap: 11px; flex-wrap: wrap;
          transition: border-color 0.16s, background 0.16s;
        }
        .vt-branch-row::before {
          content: ""; position: absolute; left: -16px; top: 50%; width: 16px; height: 2px; background: #2a2a2a;
        }
        .vt-branch-row:hover { border-color: #3c3c3c; background: #1b1b1b; }
        .vt-branch-row.playlist { border-color: rgba(200,247,81,0.28); background: rgba(200,247,81,0.03); }
        .vt-branch-row.watched { opacity: 0.72; }

        .vt-play-btn {
          display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px;
          border-radius: 9px; border: none; background: ${C.lime}; color: #0b0b0b;
          font-size: 11.5px; font-weight: 800; cursor: pointer; font-family: inherit;
          transition: background 0.15s; flex-shrink: 0;
        }
        .vt-play-btn:hover { background: #d8ff70; }

        /* Modal */
        .vt-overlay {
          position: fixed; inset: 0; z-index: 900; background: rgba(0,0,0,0.78);
          backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
          display: flex; align-items: center; justify-content: center; padding: 16px;
        }
        .vt-modal {
          width: 100%; max-width: 820px; max-height: 92vh; overflow-y: auto;
          background: #141414; border: 1px solid #2b2b2b; border-radius: 22px;
          box-shadow: 0 30px 80px rgba(0,0,0,0.7);
        }
        .vt-iframe-wrap { position: relative; width: 100%; padding-top: 56.25%; background: #000; }
        .vt-iframe-wrap iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }

        .vt-scroll-x { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding-bottom: 4px; }
        .vt-scroll-x::-webkit-scrollbar { display: none; }

        @media (max-width: 640px) {
          .vt-tree { padding-left: 26px; }
          .vt-spine { left: 11px; }
          .vt-node { left: -26px; width: 24px; height: 24px; font-size: 10px; top: 16px; }
          .vt-branches { padding: 6px 10px 12px 26px; }
          .vt-branches::before { left: 13px; }
          .vt-branch-row::before { left: -13px; width: 13px; }
        }
      `}</style>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
          <MascotSticker name="videos" size={80} alt="Eamy watching chapter-wise video lectures with headphones" />
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.3, textTransform: "uppercase", color: C.lime, marginBottom: 2, display: "flex", alignItems: "center", gap: 6 }}>
              <span>Lecture Roadmap Timeline</span>
              <span style={{ color: C.faint }}>·</span>
              {syncState === "synced" && <span style={{ color: "#4ade80", display: "inline-flex", alignItems: "center", gap: 3 }}><Cloud size={11} /> Synced</span>}
              {syncState === "local" && <span style={{ color: C.muted, display: "inline-flex", alignItems: "center", gap: 3 }}><CloudOff size={11} /> Local</span>}
            </div>
            <h1 style={{ margin: 0, fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 800, letterSpacing: -0.6 }}>
              Chapter-Wise Video Lectures
            </h1>
            <p style={{ margin: "3px 0 0", fontSize: 12.5, color: C.muted }}>
              Curated YouTube playlists &amp; key topic videos — track every chapter done or remaining.
            </p>
          </div>
        </div>

        {/* Progress Pill */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: "10px 15px", minWidth: 180 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>
            <span style={{ color: C.text }}>{subject} Progress</span>
            <span style={{ color: subColor, fontFamily: "'Outfit', sans-serif" }}>{subjectPct}%</span>
          </div>
          <div style={{ height: 6, background: "#242424", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${subjectPct}%`, background: subColor, borderRadius: 99, transition: "width 0.4s ease" }} />
          </div>
          <div style={{ fontSize: 10.5, color: C.faint, marginTop: 5 }}>
            {subjectDoneCount} of {flatVideos.length} videos watched
          </div>
        </div>
      </div>

      {/* ── Continue Watching Hero Strip ────────────────────────────────────── */}
      {nextUp && (
        <div style={{
          background: "linear-gradient(135deg, #1a2011 0%, #151515 72%)",
          border: "1px solid rgba(200,247,81,0.28)", borderRadius: 18, padding: "15px 18px",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14,
          flexWrap: "wrap", marginBottom: 18,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: "1 1 240px" }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: C.lime, color: "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <PlayCircle size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1.1, color: C.lime }}>
                {subjectDoneCount === 0 ? "Start Unit" : subjectDoneCount === flatVideos.length ? "All Done — Revise" : "Up Next in Timeline"}
                {nextUp.chapter?.order ? ` · Unit ${String(nextUp.chapter.order).padStart(2, "0")}` : ""}
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {nextUp.chapter.title} — {nextUp.video.title}
              </div>
            </div>
          </div>
          <button
            className="vt-play-btn"
            style={{ padding: "10px 18px", fontSize: 12.5 }}
            onClick={() => openPlayer(nextUp.chapter, nextUp.video)}
          >
            <Play size={14} fill="#0b0b0b" /> Watch Now
          </button>
        </div>
      )}

      {/* ── Subject Tabs ────────────────────────────────────────────────────── */}
      <div className="vt-scroll-x" style={{ marginBottom: 12 }}>
        {subjects.map((s) => (
          <button key={s} className={`vt-sub-tab ${subject === s ? "active" : ""}`} onClick={() => setSubject(s)}>
            <span style={{ color: subject === s ? "#0b0b0b" : SUBJECT_META[s].color, display: "flex" }}>{SUBJECT_ICONS[s]}</span>
            {s}
          </button>
        ))}
      </div>

      {/* ── Search + Filter Bar ─────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 20 }}>
        <div style={{ position: "relative", flex: "1 1 220px", minWidth: 180 }}>
          <Search size={14} color={C.faint} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
          <input
            placeholder="Search chapters, formulas, or PYQ topics…"
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%", padding: "9px 12px 9px 34px", borderRadius: 11,
              border: `1px solid ${C.border}`, background: C.cardSoft, color: C.text,
              fontFamily: "inherit", fontSize: 13, outline: "none",
            }}
          />
        </div>
        <div className="vt-scroll-x">
          {[
            { id: "all", label: "All" },
            { id: "remaining", label: "Remaining" },
            { id: "done", label: "Completed" },
            { id: "bookmarked", label: "Bookmarked" },
          ].map((f) => (
            <button key={f.id} className={`vt-filter ${filter === f.id ? "active" : ""}`} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Subject-Wide "All Chapters" Playlist Strip (shown ONCE, never repeated inside each unit) ── */}
      {subjectWidePlaylists.length > 0 && (
        <div style={{
          background: "#13171b",
          border: "1px solid rgba(125,211,252,0.28)",
          borderRadius: 16,
          padding: "12px 15px",
          marginBottom: 18,
          display: "flex",
          flexDirection: "column",
          gap: 9,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 800, letterSpacing: 1.1, textTransform: "uppercase", color: C.sky }}>
            <ListVideo size={13} /> Full {subject} Playlist (All Chapters Together)
          </div>
          {subjectWidePlaylists.map((pl) => (
            <div key={pl.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div style={{ minWidth: 0, flex: "1 1 220px" }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: C.text, lineHeight: 1.35 }}>
                  {pl.title}
                </div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                  Covers multiple chapters · Want a single unit? Scroll to its chapter card below.
                </div>
              </div>
              <div style={{ display: "flex", gap: 7, flexShrink: 0 }}>
                <a
                  href={pl.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 11px",
                    borderRadius: 9, border: `1px solid ${C.border}`, background: "#181818",
                    color: C.text, fontSize: 11.5, fontWeight: 700, textDecoration: "none",
                  }}
                >
                  <ExternalLink size={12} /> YouTube
                </a>
                <button
                  type="button"
                  onClick={() => openPlayer({ id: `${subject}-all`, title: `All ${subject} Chapters` }, pl)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 13px",
                    borderRadius: 9, border: "1px solid rgba(125,211,252,0.45)",
                    background: "rgba(125,211,252,0.14)", color: C.sky,
                    fontSize: 11.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  <Play size={12} fill={C.sky} /> Open Full Playlist
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Timeline Tree ───────────────────────────────────────────────────── */}
      {filteredChapters.length === 0 ? (
        <div style={{ textAlign: "center", padding: "36px 20px", background: C.card, border: `1px dashed ${C.border}`, borderRadius: 18 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
            <MascotSticker name="empty" size={92} alt="No matching videos" />
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: C.text, marginBottom: 6 }}>No videos match this filter</div>
          <button
            onClick={() => { setSearch(""); setFilter("all"); }}
            style={{ background: C.lime, color: "#0b0b0b", border: "none", borderRadius: 10, padding: "8px 16px", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="vt-tree">
          <div className="vt-spine" />

          {filteredChapters.map((ch) => {
            const isOpen = expanded[ch.id] ?? false;
            const chDone = ch.totalInCh > 0 && ch.doneInCh === ch.totalInCh;
            const chProg = ch.doneInCh > 0 && !chDone;
            const chPct = ch.totalInCh ? Math.round((ch.doneInCh / ch.totalInCh) * 100) : 0;

            return (
              <div key={ch.id} className="vt-ch-wrap">
                <div className={`vt-node ${chDone ? "done" : chProg ? "progress" : ""}`}>
                  {chDone ? <Check size={15} strokeWidth={3} /> : String(ch.order).padStart(2, "0")}
                </div>

                <div className="vt-ch-card">
                  <button
                    className="vt-ch-head"
                    onClick={() => setExpanded((prev) => ({ ...prev, [ch.id]: !isOpen }))}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 15, fontWeight: 800, color: C.text }}>{ch.title}</span>
                        {chDone && (
                          <span style={{ fontSize: 9.5, fontWeight: 800, color: "#0b0b0b", background: C.lime, padding: "2px 8px", borderRadius: 99, textTransform: "uppercase" }}>
                            Completed
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 5 }}>
                        <span style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>
                          {ch.doneInCh}/{ch.totalInCh} videos done
                        </span>
                        {ch.estimatedTime && (
                          <span style={{ fontSize: 11, color: C.faint, display: "inline-flex", alignItems: "center", gap: 3 }}>
                            <Clock size={11} /> {ch.estimatedTime}
                          </span>
                        )}
                        <div style={{ width: 64, height: 4, background: "#252525", borderRadius: 99, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${chPct}%`, background: chDone ? C.lime : subColor }} />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <span style={{ color: isOpen ? C.lime : C.faint, display: "flex" }}>
                        {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="vt-branches">
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 2 }}>
                        <button
                          onClick={() => markChapterAll(ch, !chDone)}
                          style={{
                            background: "none", border: "none", color: chDone ? C.muted : C.lime,
                            fontSize: 11, fontWeight: 700, cursor: "pointer", padding: "2px 4px",
                          }}
                        >
                          {chDone ? "Unmark chapter" : "Mark all done"}
                        </button>
                      </div>

                      {ch.visibleItems.map((vid) => {
                        const watched = doneSet.has(vid.id);
                        const saved = bookmarkSet.has(vid.id);
                        const tagMeta = getTagMeta(vid.tag);
                        const hasNote = Boolean((progress.notes?.[vid.id] || "").trim());

                        return (
                          <div
                            key={vid.id}
                            className={`vt-branch-row ${vid.isPlaylistNode ? "playlist" : ""} ${watched ? "watched" : ""}`}
                          >
                            <TactileCheck
                              checked={watched}
                              onClick={() => toggleDone(vid.id)}
                              label={watched ? `Mark ${vid.title} not done` : `Mark ${vid.title} done`}
                            />

                            <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 3 }}>
                                {vid.isPlaylistNode ? (
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 9.5, fontWeight: 800, color: "#0b0b0b", background: C.lime, padding: "2px 7px", borderRadius: 99, textTransform: "uppercase" }}>
                                    <ListVideo size={10} /> Chapter Playlist
                                  </span>
                                ) : (
                                  <span style={{ fontSize: 9.5, fontWeight: 800, color: tagMeta.color, background: tagMeta.bg, padding: "2px 7px", borderRadius: 99 }}>
                                    {vid.tag || "Topic"}
                                  </span>
                                )}
                                {vid.duration && (
                                  <span style={{ fontSize: 10, color: C.faint, fontFamily: "'Outfit', sans-serif" }}>
                                    {vid.duration}
                                  </span>
                                )}
                                {hasNote && (
                                  <span title="Has study note" style={{ color: C.sky, display: "inline-flex" }}>
                                    <StickyNote size={11} />
                                  </span>
                                )}
                              </div>
                              <div style={{
                                fontSize: 13.5, fontWeight: 700,
                                color: watched ? C.muted : C.text,
                                textDecoration: watched ? "line-through" : "none",
                                lineHeight: 1.35, wordBreak: "break-word",
                              }}>
                                {vid.title}
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                              <button
                                onClick={() => toggleBookmark(vid.id)}
                                aria-label="Bookmark video"
                                style={{
                                  width: 30, height: 30, borderRadius: 8, border: `1px solid ${saved ? C.amber : C.border}`,
                                  background: saved ? "rgba(251,191,119,0.14)" : "#131313",
                                  color: saved ? C.amber : C.faint, cursor: "pointer",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                }}
                              >
                                <Bookmark size={13} fill={saved ? C.amber : "none"} />
                              </button>
                              <a
                                href={vid.url}
                                target="_blank"
                                rel="noreferrer"
                                title="Open on YouTube"
                                style={{
                                  width: 30, height: 30, borderRadius: 8, border: `1px solid ${C.border}`,
                                  background: "#131313", color: C.muted,
                                  display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none",
                                }}
                              >
                                <ExternalLink size={13} />
                              </a>
                              <button className="vt-play-btn" onClick={() => openPlayer(ch, vid)}>
                                <Play size={12} fill="#0b0b0b" /> Watch
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Embedded YouTube Player Modal ───────────────────────────────────── */}
      {playing && (
        <div className="vt-overlay" onClick={() => setPlaying(null)}>
          <div className="vt-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 18px", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: C.lime, textTransform: "uppercase", letterSpacing: 1 }}>
                  {subject} · {playing.chapter.title}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {playing.video.title}
                </div>
              </div>
              <button
                onClick={() => setPlaying(null)}
                aria-label="Close player"
                style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${C.border}`, background: "#1d1d1d", color: C.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
              >
                <X size={17} />
              </button>
            </div>

            {ytInfo?.valid ? (
              <div className="vt-iframe-wrap">
                <iframe
                  src={ytInfo.embedUrl}
                  title={playing.video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <div style={{ padding: "40px 20px", textAlign: "center", background: "#0b0b0b", color: C.muted }}>
                <Sparkles size={22} color={C.lime} style={{ marginBottom: 8 }} />
                <div>Open this link directly on YouTube.</div>
                <a href={playing.video.url} target="_blank" rel="noreferrer" className="vt-play-btn" style={{ marginTop: 12, textDecoration: "none" }}>
                  Open YouTube <ExternalLink size={13} />
                </a>
              </div>
            )}

            <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    onClick={() => toggleDone(playing.video.id)}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10,
                      border: `1px solid ${doneSet.has(playing.video.id) ? C.lime : C.border}`,
                      background: doneSet.has(playing.video.id) ? C.lime : "#1d1d1d",
                      color: doneSet.has(playing.video.id) ? "#0b0b0b" : C.text,
                      fontSize: 12.5, fontWeight: 800, cursor: "pointer",
                    }}
                  >
                    <Check size={14} /> {doneSet.has(playing.video.id) ? "Completed" : "Mark as Done"}
                  </button>
                  <button
                    onClick={() => toggleBookmark(playing.video.id)}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 10,
                      border: `1px solid ${bookmarkSet.has(playing.video.id) ? C.amber : C.border}`,
                      background: bookmarkSet.has(playing.video.id) ? "rgba(251,191,119,0.14)" : "#1d1d1d",
                      color: bookmarkSet.has(playing.video.id) ? C.amber : C.muted,
                      fontSize: 12, fontWeight: 700, cursor: "pointer",
                    }}
                  >
                    <Bookmark size={14} fill={bookmarkSet.has(playing.video.id) ? C.amber : "none"} />
                    {bookmarkSet.has(playing.video.id) ? "Bookmarked" : "Bookmark"}
                  </button>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => navigatePlayer(-1)} disabled={playing.flatIdx <= 0}
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "8px 12px", borderRadius: 10, border: `1px solid ${C.border}`, background: "#1b1b1b", color: C.text, fontSize: 12, fontWeight: 700, cursor: "pointer", opacity: playing.flatIdx <= 0 ? 0.4 : 1 }}
                  >
                    <ArrowLeft size={13} /> Prev
                  </button>
                  <button
                    onClick={() => navigatePlayer(1)} disabled={playing.flatIdx >= flatVideos.length - 1}
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "8px 12px", borderRadius: 10, border: "none", background: C.lime, color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", opacity: playing.flatIdx >= flatVideos.length - 1 ? 0.4 : 1 }}
                  >
                    Next <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
                  <StickyNote size={12} color={C.lime} /> Personal Timestamp Notes
                </div>
                <textarea
                  rows={2}
                  placeholder="e.g. 14:20 — shortcut for relative velocity problems…"
                  value={progress.notes?.[playing.video.id] || ""}
                  onChange={(e) => updateNote(playing.video.id, e.target.value)}
                  style={{
                    width: "100%", padding: "10px 12px", borderRadius: 11, border: `1px solid ${C.border}`,
                    background: "#0f0f0f", color: C.text, fontFamily: "inherit", fontSize: 12.5, resize: "vertical", outline: "none",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
