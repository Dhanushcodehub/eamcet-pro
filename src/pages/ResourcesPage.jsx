import { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from "react";
import {
  FileText, Download, Eye, Heart, Bookmark, Star, Search, Upload,
  X, ExternalLink, Share2, Sparkles, CheckCircle2, Clock, AlertCircle,
  BookOpen, StickyNote, ShieldCheck, ArrowUpRight, ChevronLeft, ChevronRight,
  Cloud, CloudOff, Loader2,
} from "lucide-react";
import { MascotSticker } from "../components/MascotSticker.jsx";

const PdfCanvasViewer = lazy(() => import("../components/PdfCanvasViewer.jsx"));
import {
  subscribeApprovedResources,
  fetchAllResources,
  createResource,
  bumpResourceMetric,
  submitResourceRating,
  normalizeResourceUrl,
  getUserResourcePrefs,
  fetchUserResourcePrefs,
  saveUserResourcePrefs,
  toggleLocalBookmark,
  toggleLocalLike,
  saveLocalNote,
  heartbeatReader,
  clearReaderHeartbeat,
  subscribeActiveReaders,
  RESOURCE_SUBJECTS,
  RESOURCE_CATEGORIES,
  SUBJECT_COLORS,
} from "../lib/resourcesStore.js";

const STYLES = `
  @keyframes resPulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.85); } }
  @keyframes resSpin { to { transform: rotate(360deg); } }
  .res-spin { animation: resSpin 0.85s linear infinite; }
  .res-page { color: #f4f4f4; font-family: 'Plus Jakarta Sans', sans-serif; }
  .res-page * { box-sizing: border-box; }
  .res-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .res-hero {
    background: linear-gradient(135deg, #171c0e 0%, #141414 55%, #121720 100%);
    border: 1px solid #282e1e; border-radius: 22px; padding: 26px 26px 22px;
    display: flex; align-items: center; justify-content: space-between; gap: 22px; flex-wrap: wrap;
    margin-bottom: 18px; position: relative; overflow: hidden;
  }
  .res-live-pill {
    display: inline-flex; align-items: center; gap: 8px;
    background: rgba(74,222,128,0.12); border: 1px solid rgba(74,222,128,0.34);
    color: #86efac; font-size: 12px; font-weight: 700; padding: 5px 12px; border-radius: 99px; margin-bottom: 12px;
  }
  .res-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 10px #4ade80; animation: resPulse 1.6s infinite; }
  .res-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
  .res-kpi { background: #161616; border: 1px solid #252525; border-radius: 15px; padding: 14px 16px; }
  .res-kpi-val { font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums; font-size: 22px; font-weight: 800; line-height: 1; }
  .res-kpi-lbl { font-size: 11px; color: #8c8c8c; font-weight: 600; margin-top: 5px; }
  .res-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 16px; }
  .res-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
  .res-tab {
    padding: 7px 14px; border-radius: 99px; border: 1px solid #2a2a2a; background: #141414;
    color: #9a9a9a; font-size: 12.5px; font-weight: 700; cursor: pointer; font-family: inherit; transition: all .15s;
    white-space: nowrap; display: inline-flex; align-items: center; gap: 6px;
  }
  .res-tab:hover { color: #fff; border-color: #3f3f3f; }
  .res-tab.active { background: #c8f751; color: #0b0b0b; border-color: #c8f751; }
  .res-search { display: flex; align-items: center; gap: 8px; background: #141414; border: 1px solid #2a2a2a; border-radius: 11px; padding: 8px 11px; }
  .res-search:focus-within { border-color: #c8f751; }
  .res-search input { background: transparent; border: none; outline: none; color: #f4f4f4; font-family: inherit; font-size: 13px; width: 185px; }
  .res-select { background: #141414; border: 1px solid #2a2a2a; border-radius: 11px; padding: 8px 11px; color: #d4d4d4; font-family: inherit; font-size: 12.5px; outline: none; cursor: pointer; }
  .res-select:focus { border-color: #c8f751; }
  .res-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 15px; }
  .res-card {
    background: #161616; border: 1px solid #262626; border-radius: 18px; overflow: hidden;
    display: flex; flex-direction: column; transition: transform .18s, border-color .18s, box-shadow .18s;
  }
  .res-card:hover { transform: translateY(-2px); border-color: #3d3d3d; box-shadow: 0 12px 28px rgba(0,0,0,0.32); }
  .res-card-strip { height: 4px; width: 100%; }
  .res-card-body { padding: 18px; display: flex; flex-direction: column; gap: 12px; flex: 1; }
  .res-card-title { margin: 0; font-size: 16px; font-weight: 800; color: #f6f6f6; line-height: 1.35; cursor: pointer; }
  .res-card-title:hover { color: #c8f751; }
  .res-card-desc { margin: 0; font-size: 12.5px; color: #969696; line-height: 1.55; flex: 1; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .res-card-actions { display: flex; flex-direction: column; gap: 8px; }
  .res-card-icons { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .res-btn-lime {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px;
    background: #c8f751; color: #0b0b0b; border: none; border-radius: 11px;
    padding: 10px 14px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: inherit;
    transition: background .15s, transform .12s; white-space: nowrap;
  }
  .res-btn-lime:hover { background: #daff75; }
  .res-btn-lime:active { transform: scale(0.985); }
  .res-btn-ghost {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    background: #1e1e1e; color: #d4d4d4; border: 1px solid #2d2d2d; border-radius: 10px;
    padding: 8px 11px; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit;
    text-decoration: none; white-space: nowrap; transition: border-color .15s, color .15s, background .15s;
  }
  .res-btn-ghost:hover { border-color: #c8f751; color: #fff; background: #232323; }
  .res-btn-ghost:disabled { opacity: 0.4; cursor: not-allowed; }
  .res-btn-ghost:disabled:hover { border-color: #2d2d2d; color: #d4d4d4; background: #1e1e1e; }
  .res-spot-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-bottom: 22px; }
  .res-spot {
    background: linear-gradient(155deg, #1b2112 0%, #161616 70%); border: 1px solid rgba(200,247,81,0.28);
    border-radius: 18px; padding: 17px; display: flex; flex-direction: column; gap: 10px; cursor: pointer;
    transition: border-color .18s, transform .18s;
  }
  .res-spot:hover { border-color: #c8f751; transform: translateY(-2px); }
  .res-modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.84); backdrop-filter: blur(6px); z-index: 999; display: flex; align-items: center; justify-content: center; padding: 12px; }
  .res-reader { background: #111; border: 1px solid #2a2a2a; border-radius: 18px; width: 100%; max-width: 1280px; height: 92vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 28px 60px rgba(0,0,0,0.65); }
  .res-reader-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-bottom: 1px solid #242424; flex-wrap: wrap; background: #141414; flex-shrink: 0; }
  .res-reader-body { flex: 1; display: grid; grid-template-columns: 1fr 320px; min-height: 0; width: 100%; overflow: hidden; }
  .res-reader-body.no-notes { grid-template-columns: 1fr; }
  .res-reader-body.no-notes .res-side-notes { display: none; }
  .res-pdf-pane { position: relative; width: 100%; height: 100%; min-width: 0; min-height: 0; background: #0c0c0c; display: flex; flex-direction: column; overflow: hidden; }
  .res-side-notes { background: #141414; border-left: 1px solid #242424; padding: 15px; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; min-height: 0; }
  .res-mobile-tabs { display: none; }
  .res-pdf-loader {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 12px; background: #0f0f0f; color: #bdbdbd; z-index: 2; padding: 20px; text-align: center;
  }
  .res-upload { background: #141414; border: 1px solid #2a2a2a; border-radius: 20px; width: 100%; max-width: 560px; max-height: 92vh; display: flex; flex-direction: column; overflow: hidden; }
  .res-input { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid #2b2b2b; background: #0c0c0c; color: #f4f4f4; font-family: inherit; font-size: 13px; outline: none; }
  .res-input:focus { border-color: #c8f751; }
  .res-label { display: block; font-size: 10.5px; font-weight: 700; color: #8c8c8c; text-transform: uppercase; letter-spacing: .06em; margin-bottom: 5px; }
  .res-sync-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 99px; }
  .res-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #c8f751; color: #0b0b0b; font-size: 12.5px; font-weight: 800; padding: 10px 20px; border-radius: 99px; z-index: 1200; box-shadow: 0 12px 28px rgba(0,0,0,0.5); }
  @media (max-width: 900px) {
    .res-kpis { grid-template-columns: repeat(2, 1fr); }
    .res-modal-bg { padding: 0; }
    .res-reader { height: 100vh; height: 100dvh; max-height: 100dvh; border-radius: 0; border: none; }
    .res-reader-head { padding: 10px 12px; gap: 8px; }
    .res-desktop-notes-btn { display: none !important; }
    .res-mobile-tabs {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
      padding: 8px 12px; background: #121212; border-bottom: 1px solid #232323; flex-shrink: 0;
    }
    .res-mobile-tab {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      padding: 8px 10px; border-radius: 10px; border: 1px solid #262626;
      background: #181818; color: #9a9a9a; font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
    }
    .res-mobile-tab.active { background: #c8f751; color: #0b0b0b; border-color: #c8f751; }
    .res-reader-body { display: flex; flex-direction: column; flex: 1; min-height: 0; width: 100%; }
    .res-reader-body[data-mobile-tab="pdf"] .res-pdf-pane { display: flex; flex: 1; width: 100%; height: 100%; }
    .res-reader-body[data-mobile-tab="pdf"] .res-side-notes { display: none; }
    .res-reader-body[data-mobile-tab="notes"] .res-pdf-pane { display: none; }
    .res-reader-body[data-mobile-tab="notes"] .res-side-notes { display: flex; flex: 1; width: 100%; max-height: none; border-left: none; border-top: none; }
    .res-search input { width: 140px; }
  }
  @media (max-width: 520px) {
    .res-hero { padding: 18px; }
    .res-grid { grid-template-columns: 1fr; }
    .res-card-icons { grid-template-columns: repeat(4, 1fr); }
    .res-hide-xs { display: none; }
  }
`;

export default function ResourcesPage({ user }) {
  const [resources, setResources] = useState([]);
  const [myUploads, setMyUploads] = useState([]);
  const [presence, setPresence] = useState({ totalOnline: 1, byResource: {} });
  const [prefs, setPrefs] = useState(getUserResourcePrefs);

  const [subject, setSubject] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All"); // All | Official | Community | Bookmarked | MyUploads
  const [sortBy, setSortBy] = useState("featured"); // featured | views | downloads | rating | newest
  const [queryText, setQueryText] = useState("");

  const [activePdfId, setActivePdfId] = useState(null);
  const [showNotes, setShowNotes] = useState(true);
  const [mobileReaderTab, setMobileReaderTab] = useState("pdf"); // pdf | notes
  const [hoverStar, setHoverStar] = useState(0);
  const [noteSyncState, setNoteSyncState] = useState("idle"); // idle | saving | saved | error | local
  const [uploadOpen, setUploadOpen] = useState(false);
  const [toast, setToast] = useState("");

  const [draft, setDraft] = useState({
    title: "", description: "", subject: "Physics", category: "Short Notes",
    chapter: "", pages: "", fileUrl: "", uploaderName: user?.name || "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState("");

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const noteSaveTimerRef = useRef(null);
  const dirtyNoteRef = useRef(false);
  const deepLinkHandledRef = useRef(false);

  // Derive activePdf from live resources / myUploads so counts, likes & ratings always stay fresh.
  const activePdf = useMemo(() => {
    if (!activePdfId) return null;
    return resources.find((r) => r.id === activePdfId)
      || myUploads.find((r) => r.id === activePdfId)
      || null;
  }, [activePdfId, resources, myUploads]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Real-time approved resources + presence tracking
  useEffect(() => {
    const unsubRes = subscribeApprovedResources(setResources);
    const unsubPres = subscribeActiveReaders(setPresence);

    heartbeatReader("library");
    const timer = setInterval(() => heartbeatReader("library"), 30_000);

    return () => {
      unsubRes();
      unsubPres();
      clearInterval(timer);
      clearReaderHeartbeat("library");
    };
  }, []);

  // Load user's cloud-synced bookmarks, likes, ratings, and study notes from Firestore.
  useEffect(() => {
    let alive = true;
    if (!user?.uid) {
      setNoteSyncState("local");
      return undefined;
    }
    fetchUserResourcePrefs(user.uid)
      .then((merged) => {
        if (!alive) return;
        setPrefs(merged);
        setNoteSyncState("saved");
      })
      .catch(() => {
        if (!alive) return;
        setNoteSyncState("local");
      });
    return () => { alive = false; };
  }, [user?.uid]);

  // Load user's own submissions (pending/approved/rejected)
  useEffect(() => {
    if (!user?.uid) { setMyUploads([]); return; }
    fetchAllResources({ includePending: true })
      .then((all) => setMyUploads(all.filter((r) => r.uploaderUid === user.uid)))
      .catch(() => {});
  }, [user?.uid, uploadOpen]);

  // Per-PDF active reader heartbeat & reset mobile tab
  useEffect(() => {
    setHoverStar(0);
    setMobileReaderTab("pdf");
    if (!activePdfId) return undefined;

    heartbeatReader(activePdfId);
    const hb = setInterval(() => heartbeatReader(activePdfId), 30_000);
    return () => {
      clearInterval(hb);
      clearReaderHeartbeat(activePdfId);
    };
  }, [activePdfId]);

  const flushPrefsToCloud = useCallback(async (nextPrefs, { silent = false } = {}) => {
    if (!user?.uid) {
      setNoteSyncState("local");
      return false;
    }
    try {
      setNoteSyncState("saving");
      await saveUserResourcePrefs(user.uid, nextPrefs);
      dirtyNoteRef.current = false;
      setNoteSyncState("saved");
      return true;
    } catch (_) {
      setNoteSyncState("error");
      if (!silent) setToast("Could not sync to cloud — saved locally");
      return false;
    }
  }, [user?.uid]);

  // Flush unsaved notes on unmount or modal close
  const closeReader = useCallback(() => {
    if (noteSaveTimerRef.current) {
      clearTimeout(noteSaveTimerRef.current);
      noteSaveTimerRef.current = null;
    }
    if (dirtyNoteRef.current && user?.uid) {
      flushPrefsToCloud(prefsRef.current, { silent: true });
    }
    setActivePdfId(null);
  }, [flushPrefsToCloud, user?.uid]);

  useEffect(() => () => {
    if (noteSaveTimerRef.current) clearTimeout(noteSaveTimerRef.current);
    if (dirtyNoteRef.current && user?.uid) {
      saveUserResourcePrefs(user.uid, prefsRef.current).catch(() => {});
    }
  }, [user?.uid]);

  // Keyboard shortcuts inside PDF Reader (Esc to close)
  useEffect(() => {
    if (!activePdfId) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeReader();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activePdfId, closeReader]);

  const openPdf = useCallback((res) => {
    if (noteSaveTimerRef.current) {
      clearTimeout(noteSaveTimerRef.current);
      noteSaveTimerRef.current = null;
    }
    if (dirtyNoteRef.current && user?.uid) {
      flushPrefsToCloud(prefsRef.current, { silent: true });
    }
    setActivePdfId(res.id);
    if (res.status === "approved") {
      bumpResourceMetric(res, "views", 1).then((val) => {
        if (val !== undefined) {
          setResources((prev) => prev.map((r) => (r.id === res.id ? { ...r, views: val } : r)));
        }
      });
    }
  }, [flushPrefsToCloud, user?.uid]);

  const handleDownload = (res, e) => {
    if (e) e.stopPropagation();
    const { downloadUrl } = normalizeResourceUrl(res.fileUrl);
    if (!downloadUrl) return;
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `${res.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf`;
    a.target = "_blank";
    a.rel = "noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (res.status === "approved") {
      bumpResourceMetric(res, "downloads", 1).then((val) => {
        if (val !== undefined) {
          setResources((prev) => prev.map((r) => (r.id === res.id ? { ...r, downloads: val } : r)));
        }
      });
    }
    setToast("Download started");
  };

  const handleBookmark = async (id, e) => {
    if (e) e.stopPropagation();
    const nextBookmarks = toggleLocalBookmark(id, prefsRef.current.bookmarks);
    const nextPrefs = { ...prefsRef.current, bookmarks: nextBookmarks };
    setPrefs(nextPrefs);
    setToast(nextBookmarks.includes(id) ? "Saved to bookmarks" : "Removed bookmark");
    if (user?.uid) {
      await flushPrefsToCloud(nextPrefs);
    }
  };

  const handleLike = async (res, e) => {
    if (e) e.stopPropagation();
    const { likes: nextLikes, added } = toggleLocalLike(res.id, prefsRef.current.likes);
    const nextPrefs = { ...prefsRef.current, likes: nextLikes };
    setPrefs(nextPrefs);

    // Optimistic card/reader count
    const optimistic = Math.max(0, (Number(res.likes) || 0) + (added ? 1 : -1));
    setResources((prev) => prev.map((r) => (r.id === res.id ? { ...r, likes: optimistic } : r)));

    const tasks = [];
    if (res.status === "approved") {
      tasks.push(
        bumpResourceMetric(res, "likes", added ? 1 : -1).then((val) => {
          if (val !== undefined) {
            setResources((prev) => prev.map((r) => (r.id === res.id ? { ...r, likes: val } : r)));
          }
        })
      );
    }
    if (user?.uid) {
      tasks.push(flushPrefsToCloud(nextPrefs, { silent: true }));
    }
    await Promise.all(tasks);
  };

  const handleRate = async (res, stars) => {
    const prevRating = Number(prefsRef.current.ratings?.[res.id]) || 0;
    const nextPrefs = {
      ...prefsRef.current,
      ratings: { ...prefsRef.current.ratings, [res.id]: stars },
    };
    setPrefs(nextPrefs);

    const updated = await submitResourceRating(res, stars, prevRating);
    setResources((prev) => prev.map((r) => (r.id === res.id
      ? { ...r, ratingsSum: updated.ratingsSum, ratingsCount: updated.ratingsCount }
      : r)));
    setToast(`Rated ${stars}/5 stars${user?.uid ? " · saved" : ""}`);
    if (user?.uid) {
      await flushPrefsToCloud(nextPrefs);
    }
  };

  const handleNoteChange = (resourceId, text) => {
    const updatedNotes = saveLocalNote(resourceId, text, prefsRef.current.notes);
    const nextPrefs = { ...prefsRef.current, notes: updatedNotes };
    setPrefs(nextPrefs);
    dirtyNoteRef.current = true;

    if (!user?.uid) {
      setNoteSyncState("local");
      return;
    }
    setNoteSyncState("saving");
    if (noteSaveTimerRef.current) clearTimeout(noteSaveTimerRef.current);
    noteSaveTimerRef.current = setTimeout(() => {
      noteSaveTimerRef.current = null;
      flushPrefsToCloud(prefsRef.current, { silent: true });
    }, 550);
  };

  const handleShare = (res, e) => {
    if (e) e.stopPropagation();
    const url = `${window.location.origin}/resources?doc=${encodeURIComponent(res.id)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setToast("Share link copied!");
  };

  const handleSubmitUpload = async (e) => {
    e.preventDefault();
    setFormErr("");
    if (!draft.title.trim()) { setFormErr("Please enter a title for your study material."); return; }
    if (!normalizeResourceUrl(draft.fileUrl).valid) {
      setFormErr("Paste a valid PDF, Google Drive, or Dropbox link (starting with https://).");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createResource(
        {
          ...draft,
          uploaderName: draft.uploaderName.trim() || user?.name || "EAMCET Aspirant",
        },
        { isAdmin: false, user }
      );
      setMyUploads((prev) => [created, ...prev]);
      setUploadOpen(false);
      setDraft({ title: "", description: "", subject: "Physics", category: "Short Notes", chapter: "", pages: "", fileUrl: "", uploaderName: user?.name || "" });
      setToast("Submitted! Will go live after Admin approval.");
    } catch (err) {
      setFormErr(err?.message || "Could not submit. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-open resource once if ?doc=<id> is in URL
  useEffect(() => {
    if (deepLinkHandledRef.current || !resources.length) return;
    const params = new URLSearchParams(window.location.search);
    const docId = params.get("doc");
    if (docId) {
      const hit = resources.find((r) => r.id === docId);
      if (hit) {
        deepLinkHandledRef.current = true;
        setActivePdfId(hit.id);
      }
    }
  }, [resources]);

  const totalViews = useMemo(() => resources.reduce((s, r) => s + (Number(r.views) || 0), 0), [resources]);
  const totalDownloads = useMemo(() => resources.reduce((s, r) => s + (Number(r.downloads) || 0), 0), [resources]);
  const featuredList = useMemo(() => resources.filter((r) => r.featured).slice(0, 3), [resources]);

  const filtered = useMemo(() => {
    const base = sourceFilter === "MyUploads" ? myUploads : resources;
    const q = queryText.trim().toLowerCase();
    return base
      .filter((r) => (subject === "All" ? true : r.subject === subject))
      .filter((r) => {
        if (sourceFilter === "Official") return r.isOfficial;
        if (sourceFilter === "Community") return !r.isOfficial;
        if (sourceFilter === "Bookmarked") return prefs.bookmarks.includes(r.id);
        return true;
      })
      .filter((r) => !q || [r.title, r.description, r.chapter, r.category, r.uploaderName].join(" ").toLowerCase().includes(q))
      .sort((a, b) => {
        if (sortBy === "views") return (b.views || 0) - (a.views || 0);
        if (sortBy === "downloads") return (b.downloads || 0) - (a.downloads || 0);
        if (sortBy === "rating") {
          const ra = a.ratingsCount ? a.ratingsSum / a.ratingsCount : 0;
          const rb = b.ratingsCount ? b.ratingsSum / b.ratingsCount : 0;
          return rb - ra;
        }
        if (sortBy === "newest") return (b.createdAt || 0) - (a.createdAt || 0);
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.views || 0) - (a.views || 0);
      });
  }, [resources, myUploads, subject, sourceFilter, sortBy, queryText, prefs.bookmarks]);

  const activeIndex = useMemo(
    () => (activePdfId ? filtered.findIndex((r) => r.id === activePdfId) : -1),
    [filtered, activePdfId]
  );

  const avgRating = (r) => (r.ratingsCount ? (r.ratingsSum / r.ratingsCount).toFixed(1) : "New");
  const liveReadersFor = (id) => presence.byResource?.[id] || 0;

  const renderSyncBadge = () => {
    if (!user?.uid || noteSyncState === "local") {
      return (
        <span className="res-sync-pill" style={{ background: "rgba(255,255,255,0.06)", color: "#a3a3a3" }}>
          <CloudOff size={11} /> Local only
        </span>
      );
    }
    if (noteSyncState === "saving") {
      return (
        <span className="res-sync-pill" style={{ background: "rgba(251,191,36,0.12)", color: "#fbbf24" }}>
          <Loader2 size={11} className="res-spin" /> Saving…
        </span>
      );
    }
    if (noteSyncState === "error") {
      return (
        <span className="res-sync-pill" style={{ background: "rgba(248,113,113,0.12)", color: "#f87171" }}>
          <AlertCircle size={11} /> Sync failed
        </span>
      );
    }
    return (
      <span className="res-sync-pill" style={{ background: "rgba(74,222,128,0.12)", color: "#4ade80" }}>
        <Cloud size={11} /> Saved to cloud
      </span>
    );
  };

  return (
    <main className="res-page">
      <style>{STYLES}</style>

      {/* Hero */}
      <section className="res-hero">
        <div style={{ flex: "1 1 360px", minWidth: 0 }}>
          <div className="res-live-pill">
            <span className="res-live-dot" />
            <span className="res-num">{presence.totalOnline}</span> student{presence.totalOnline === 1 ? "" : "s"} currently reading &amp; using resources
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: "clamp(24px, 3.6vw, 32px)", fontWeight: 800, letterSpacing: "-0.02em" }}>
            PDF Resource Library
          </h1>
          <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "#9a9a9a", lineHeight: 1.6, maxWidth: 560 }}>
            Formula sheets, handwritten short notes, and exam strategies curated by EAMCET Pro and top-scoring students. Read in-app, rate, bookmark, and keep cloud-synced study notes.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="res-btn-lime" onClick={() => setUploadOpen(true)}>
              <Upload size={15} /> Share Study Material
            </button>
            <button
              type="button"
              className="res-btn-ghost"
              onClick={() => setSourceFilter(sourceFilter === "MyUploads" ? "All" : "MyUploads")}
            >
              <Clock size={14} /> My Uploads ({myUploads.length})
            </button>
            <button
              type="button"
              className="res-btn-ghost"
              style={sourceFilter === "Bookmarked" ? { borderColor: "#c8f751", color: "#c8f751" } : undefined}
              onClick={() => setSourceFilter(sourceFilter === "Bookmarked" ? "All" : "Bookmarked")}
            >
              <Bookmark size={14} fill={sourceFilter === "Bookmarked" ? "#c8f751" : "none"} /> Saved ({prefs.bookmarks.length})
            </button>
          </div>
        </div>
        <MascotSticker name="books" size={118} alt="Eamy carrying study books" />
      </section>

      {/* KPI Strip */}
      <div className="res-kpis">
        <div className="res-kpi">
          <div className="res-kpi-val" style={{ color: "#4ade80" }}>{presence.totalOnline}</div>
          <div className="res-kpi-lbl">Reading right now</div>
        </div>
        <div className="res-kpi">
          <div className="res-kpi-val" style={{ color: "#c8f751" }}>{resources.length}</div>
          <div className="res-kpi-lbl">Approved PDFs</div>
        </div>
        <div className="res-kpi">
          <div className="res-kpi-val" style={{ color: "#7dd3fc" }}>{totalViews.toLocaleString("en-IN")}</div>
          <div className="res-kpi-lbl">Total reads</div>
        </div>
        <div className="res-kpi">
          <div className="res-kpi-val" style={{ color: "#fbbf77" }}>{totalDownloads.toLocaleString("en-IN")}</div>
          <div className="res-kpi-lbl">Total downloads</div>
        </div>
      </div>

      {/* Featured Spotlight */}
      {featuredList.length > 0 && sourceFilter === "All" && subject === "All" && !queryText && (
        <section style={{ marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 11 }}>
            <Sparkles size={15} color="#c8f751" />
            <h2 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "#d4d4d4" }}>Featured Must-Reads</h2>
          </div>
          <div className="res-spot-grid">
            {featuredList.map((r) => {
              const color = SUBJECT_COLORS[r.subject] || "#c8f751";
              const live = liveReadersFor(r.id);
              return (
                <div key={r.id} className="res-spot" onClick={() => openPdf(r)}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color, textTransform: "uppercase", letterSpacing: "0.06em" }}>{r.subject} · {r.category}</span>
                    {live > 0 && (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: "#86efac", display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <span className="res-live-dot" style={{ width: 6, height: 6 }} /> <span className="res-num">{live}</span> reading
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 800, color: "#fff", lineHeight: 1.3 }}>{r.title}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, color: "#9a9a9a" }}>
                    <span className="res-num" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span>{r.pages ? `${r.pages} ${r.pages === 1 ? "page" : "pages"}` : "PDF"}</span>
                      <span>·</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <Star size={11} fill="#fbbf24" color="#fbbf24" /> {avgRating(r)}
                      </span>
                      {(r.likes || 0) > 0 && (
                        <>
                          <span>·</span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                            <Heart size={11} fill="#f87171" color="#f87171" /> {r.likes}
                          </span>
                        </>
                      )}
                    </span>
                    <span style={{ color: "#c8f751", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 3 }}>Read now <ArrowUpRight size={13} /></span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filters */}
      <div className="res-toolbar">
        <div className="res-tabs">
          {["All", ...RESOURCE_SUBJECTS].map((s) => (
            <button key={s} type="button" className={`res-tab ${subject === s ? "active" : ""}`} onClick={() => setSubject(s)}>{s}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <div className="res-search">
            <Search size={14} color="#6f6f6f" />
            <input placeholder="Search notes, formulas…" value={queryText} onChange={(e) => setQueryText(e.target.value)} />
            {queryText && (
              <button type="button" onClick={() => setQueryText("")} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 0, display: "flex" }} aria-label="Clear search">
                <X size={13} />
              </button>
            )}
          </div>
          <select className="res-select" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="All">All Sources</option>
            <option value="Official">Official Only</option>
            <option value="Community">Community Shared</option>
            <option value="Bookmarked">Bookmarked ({prefs.bookmarks.length})</option>
            <option value="MyUploads">My Uploads ({myUploads.length})</option>
          </select>
          <select className="res-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="featured">Featured</option>
            <option value="views">Most Read</option>
            <option value="downloads">Most Downloaded</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {/* Resource Cards */}
      {filtered.length === 0 ? (
        <div style={{ background: "#141414", border: "1px dashed #2c2c2c", borderRadius: 18, padding: "48px 20px", textAlign: "center", color: "#8c8c8c" }}>
          <MascotSticker name="empty" size={96} alt="No resources found" />
          <p style={{ margin: "12px 0 14px", fontSize: 14 }}>
            {sourceFilter === "MyUploads"
              ? "You haven't shared any study material yet."
              : sourceFilter === "Bookmarked"
                ? "You haven't bookmarked any PDFs yet."
                : "No study PDFs match your filter."}
          </p>
          <button type="button" className="res-btn-lime" onClick={() => {
            if (sourceFilter === "Bookmarked") { setSourceFilter("All"); setSubject("All"); setQueryText(""); }
            else setUploadOpen(true);
          }}>
            {sourceFilter === "Bookmarked" ? "Browse all PDFs" : <><Upload size={14} /> Share the first PDF</>}
          </button>
        </div>
      ) : (
        <div className="res-grid">
          {filtered.map((r) => {
            const color = SUBJECT_COLORS[r.subject] || "#c8f751";
            const bookmarked = prefs.bookmarks.includes(r.id);
            const liked = prefs.likes.includes(r.id);
            const hasNote = Boolean((prefs.notes?.[r.id] || "").trim());
            const live = liveReadersFor(r.id);
            return (
              <article key={r.id} className="res-card">
                <div className="res-card-strip" style={{ background: color }} />
                <div className="res-card-body">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color, background: `${color}16`, border: `1px solid ${color}38`, padding: "2px 8px", borderRadius: 99, textTransform: "uppercase" }}>
                        {r.category}
                      </span>
                      {r.isOfficial ? (
                        <span style={{ fontSize: 10, fontWeight: 800, color: "#4ade80", display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <ShieldCheck size={12} /> Official
                        </span>
                      ) : r.status === "pending" ? (
                        <span style={{ fontSize: 10, fontWeight: 800, color: "#fbbf24", background: "rgba(251,191,36,0.12)", padding: "2px 8px", borderRadius: 99 }}>Pending Approval</span>
                      ) : r.status === "rejected" ? (
                        <span style={{ fontSize: 10, fontWeight: 800, color: "#f87171", background: "rgba(248,113,113,0.12)", padding: "2px 8px", borderRadius: 99 }}>Needs Changes</span>
                      ) : (
                        <span style={{ fontSize: 10, fontWeight: 700, color: "#7dd3fc" }}>Community</span>
                      )}
                      {hasNote && (
                        <span style={{ fontSize: 10, fontWeight: 700, color: "#c8f751", background: "rgba(200,247,81,0.1)", padding: "2px 7px", borderRadius: 99, display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <StickyNote size={10} /> Note
                        </span>
                      )}
                    </div>
                    {live > 0 && (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: "#86efac", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <span className="res-live-dot" style={{ width: 6, height: 6 }} /> <span className="res-num">{live}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="res-card-title" onClick={() => openPdf(r)}>{r.title}</h3>
                  <p className="res-card-desc">{r.description || `Chapter: ${r.chapter || r.subject}`}</p>

                  {r.status === "rejected" && r.rejectReason && (
                    <div style={{ fontSize: 11.5, color: "#fca5a5", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.25)", borderRadius: 9, padding: "7px 10px" }}>
                      Admin note: {r.rejectReason}
                    </div>
                  )}

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11.5, color: "#8a8a8a", borderTop: "1px solid #222", paddingTop: 10, gap: 8, flexWrap: "wrap" }}>
                    <span>
                      By <strong style={{ color: "#d4d4d4" }}>{r.uploaderName || "EAMCET Pro"}</strong>
                      {r.pages ? <span className="res-num" style={{ color: "#6d6d6d" }}> · {r.pages}p</span> : null}
                    </span>
                    <span className="res-num" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <span title="Reads" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Eye size={12} /> {r.views || 0}</span>
                      <span title="Downloads" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Download size={12} /> {r.downloads || 0}</span>
                      <span title="Average rating" style={{ display: "inline-flex", alignItems: "center", gap: 3, color: r.ratingsCount ? "#fbbf24" : "#8a8a8a" }}>
                        <Star size={12} fill={r.ratingsCount ? "#fbbf24" : "none"} color={r.ratingsCount ? "#fbbf24" : "#666"} /> {avgRating(r)}
                      </span>
                    </span>
                  </div>

                  <div className="res-card-actions">
                    <button type="button" className="res-btn-lime" style={{ width: "100%" }} onClick={() => openPdf(r)}>
                      <BookOpen size={14} /> Read PDF
                    </button>
                    <div className="res-card-icons">
                      <button type="button" className="res-btn-ghost" title="Download PDF" onClick={(e) => handleDownload(r, e)}>
                        <Download size={14} />
                      </button>
                      <button
                        type="button"
                        className="res-btn-ghost"
                        title={liked ? "Unlike" : "Like"}
                        style={liked ? { color: "#f87171", borderColor: "rgba(248,113,113,0.45)", background: "rgba(248,113,113,0.08)" } : undefined}
                        onClick={(e) => handleLike(r, e)}
                      >
                        <Heart size={13} fill={liked ? "#f87171" : "none"} />
                        <span className="res-num" style={{ fontSize: 11.5 }}>{r.likes || 0}</span>
                      </button>
                      <button
                        type="button"
                        className="res-btn-ghost"
                        title={bookmarked ? "Remove bookmark" : "Bookmark"}
                        style={bookmarked ? { color: "#c8f751", borderColor: "rgba(200,247,81,0.45)", background: "rgba(200,247,81,0.08)" } : undefined}
                        onClick={(e) => handleBookmark(r.id, e)}
                      >
                        <Bookmark size={14} fill={bookmarked ? "#c8f751" : "none"} />
                      </button>
                      <button type="button" className="res-btn-ghost" title="Copy share link" onClick={(e) => handleShare(r, e)}>
                        <Share2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ── Interactive PDF Reader Modal ──────────────────────────────────── */}
      {activePdf && (() => {
        const { embedUrl, downloadUrl, kind } = normalizeResourceUrl(activePdf.fileUrl);
        const live = Math.max(1, liveReadersFor(activePdf.id));
        const userRating = prefs.ratings?.[activePdf.id] || 0;
        const noteText = prefs.notes?.[activePdf.id] || "";
        const liked = prefs.likes.includes(activePdf.id);
        const bookmarked = prefs.bookmarks.includes(activePdf.id);
        const hasPrev = activeIndex > 0;
        const hasNext = activeIndex >= 0 && activeIndex < filtered.length - 1;
        const displayStar = hoverStar || userRating;

        return (
          <div className="res-modal-bg" onClick={closeReader}>
            <div className="res-reader" onClick={(e) => e.stopPropagation()}>
              <div className="res-reader-head">
                <div style={{ minWidth: 0, flex: "1 1 200px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <FileText size={16} color="#c8f751" style={{ flexShrink: 0 }} />
                  <strong style={{ fontSize: 14, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "min(56vw, 440px)" }}>{activePdf.title}</strong>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: "#86efac", display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(74,222,128,0.1)", padding: "2px 8px", borderRadius: 99 }}>
                    <span className="res-live-dot" style={{ width: 6, height: 6 }} /> <span className="res-num">{live}</span> reading
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  {filtered.length > 1 && activeIndex >= 0 && (
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button
                        type="button"
                        className="res-btn-ghost"
                        style={{ padding: "7px 8px" }}
                        disabled={!hasPrev}
                        onClick={() => hasPrev && openPdf(filtered[activeIndex - 1])}
                        title="Previous PDF"
                        aria-label="Previous PDF"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        className="res-btn-ghost"
                        style={{ padding: "7px 8px" }}
                        disabled={!hasNext}
                        onClick={() => hasNext && openPdf(filtered[activeIndex + 1])}
                        title="Next PDF"
                        aria-label="Next PDF"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  )}
                  <button type="button" className="res-btn-ghost res-desktop-notes-btn" onClick={() => setShowNotes((v) => !v)}>
                    <StickyNote size={14} /> {showNotes ? "Hide Notes" : "Notes"}
                  </button>
                  <button type="button" className="res-btn-ghost" style={{ padding: "7px 10px" }} onClick={(e) => handleDownload(activePdf, e)}>
                    <Download size={14} /> <span className="res-hide-xs">Download</span>
                  </button>
                  <a className="res-btn-ghost" style={{ padding: "7px 10px" }} href={downloadUrl} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Open
                  </a>
                  <button type="button" className="res-btn-ghost" style={{ padding: "7px 9px" }} onClick={closeReader} aria-label="Close reader">
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Mobile view switcher: full-screen PDF or Notes & Rating */}
              <div className="res-mobile-tabs">
                <button
                  type="button"
                  className={`res-mobile-tab ${mobileReaderTab === "pdf" ? "active" : ""}`}
                  onClick={() => setMobileReaderTab("pdf")}
                >
                  <BookOpen size={14} /> PDF View
                </button>
                <button
                  type="button"
                  className={`res-mobile-tab ${mobileReaderTab === "notes" ? "active" : ""}`}
                  onClick={() => setMobileReaderTab("notes")}
                >
                  <StickyNote size={14} /> Notes &amp; Rating{noteText.trim() ? " •" : ""}
                </button>
              </div>

              <div className={`res-reader-body ${showNotes ? "" : "no-notes"}`} data-mobile-tab={mobileReaderTab}>
                <div className="res-pdf-pane">
                  <Suspense
                    fallback={
                      <div className="res-pdf-loader">
                        <Loader2 size={26} color="#c8f751" className="res-spin" />
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#e5e5e5" }}>Loading PDF viewer…</div>
                      </div>
                    }
                  >
                    <PdfCanvasViewer
                      url={embedUrl}
                      downloadUrl={downloadUrl}
                      title={activePdf.title}
                      kind={kind}
                    />
                  </Suspense>
                </div>

                <aside className="res-side-notes">
                    <div>
                      <span className="res-label">Rate this PDF</span>
                      <div style={{ display: "flex", gap: 4, marginTop: 4 }} onMouseLeave={() => setHoverStar(0)}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onMouseEnter={() => setHoverStar(n)}
                            onClick={() => handleRate(activePdf, n)}
                            style={{ background: "none", border: "none", cursor: "pointer", padding: 3, transition: "transform .12s" }}
                            aria-label={`Rate ${n} stars`}
                          >
                            <Star size={22} fill={displayStar >= n ? "#fbbf24" : "none"} color={displayStar >= n ? "#fbbf24" : "#555"} />
                          </button>
                        ))}
                      </div>
                      <div className="res-num" style={{ fontSize: 11.5, color: "#9a9a9a", marginTop: 4, display: "flex", justifyContent: "space-between", gap: 6 }}>
                        <span>Avg: <strong style={{ color: "#e5e5e5" }}>{avgRating(activePdf)}</strong> ({activePdf.ratingsCount || 0})</span>
                        {userRating > 0 && <span style={{ color: "#c8f751", fontWeight: 700 }}>Yours: {userRating}/5</span>}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 7 }}>
                      <button
                        type="button"
                        className="res-btn-ghost"
                        style={{ flex: 1, ...(liked ? { color: "#f87171", borderColor: "rgba(248,113,113,0.45)", background: "rgba(248,113,113,0.08)" } : {}) }}
                        onClick={(e) => handleLike(activePdf, e)}
                      >
                        <Heart size={13} fill={liked ? "#f87171" : "none"} color={liked ? "#f87171" : "#d4d4d4"} />
                        <span className="res-num">{activePdf.likes || 0}</span>
                      </button>
                      <button
                        type="button"
                        className="res-btn-ghost"
                        style={{ flex: 1, ...(bookmarked ? { color: "#c8f751", borderColor: "rgba(200,247,81,0.45)", background: "rgba(200,247,81,0.08)" } : {}) }}
                        onClick={(e) => handleBookmark(activePdf.id, e)}
                      >
                        <Bookmark size={13} fill={bookmarked ? "#c8f751" : "none"} color={bookmarked ? "#c8f751" : "#d4d4d4"} />
                        {bookmarked ? "Saved" : "Save"}
                      </button>
                    </div>

                    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 170 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 6 }}>
                        <span className="res-label" style={{ marginBottom: 0 }}>My Study Notes</span>
                        {renderSyncBadge()}
                      </div>
                      <textarea
                        className="res-input"
                        style={{ flex: 1, minHeight: 150, resize: "none", lineHeight: 1.55 }}
                        placeholder="Jot key formulas, page numbers, or doubts from this PDF…"
                        value={noteText}
                        maxLength={8000}
                        onChange={(e) => handleNoteChange(activePdf.id, e.target.value)}
                      />
                      <div className="res-num" style={{ fontSize: 10.5, color: "#6d6d6d", textAlign: "right", marginTop: 4 }}>
                        {noteText.length}/8000
                      </div>
                    </div>

                    <div style={{ fontSize: 11.5, color: "#8c8c8c", borderTop: "1px solid #222", paddingTop: 10, display: "grid", gap: 4 }}>
                      <div><strong style={{ color: "#d4d4d4" }}>Subject:</strong> {activePdf.subject}</div>
                      <div><strong style={{ color: "#d4d4d4" }}>Chapter:</strong> {activePdf.chapter || "—"}</div>
                      <div><strong style={{ color: "#d4d4d4" }}>Shared by:</strong> {activePdf.uploaderName}</div>
                      <div className="res-num"><strong style={{ color: "#d4d4d4" }}>Stats:</strong> {activePdf.views || 0} reads · {activePdf.downloads || 0} downloads</div>
                    </div>
                  </aside>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Share Community Material Modal ────────────────────────────────── */}
      {uploadOpen && (
        <div className="res-modal-bg" onClick={() => setUploadOpen(false)}>
          <div className="res-upload" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #242424" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#fff" }}>Share Study Material</h3>
                <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "#8c8c8c" }}>Goes public after Admin reviews &amp; approves it.</p>
              </div>
              <button type="button" className="res-btn-ghost" style={{ padding: 6 }} onClick={() => setUploadOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmitUpload} style={{ padding: 18, overflowY: "auto", display: "grid", gap: 12 }}>
              <label>
                <span className="res-label">Title *</span>
                <input className="res-input" placeholder="e.g. Electrostatics Handwritten Short Notes" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </label>
              <label>
                <span className="res-label">PDF / Google Drive / Dropbox Link *</span>
                <input className="res-input" placeholder="https://drive.google.com/file/d/.../view" value={draft.fileUrl} onChange={(e) => setDraft({ ...draft, fileUrl: e.target.value })} />
                {draft.fileUrl && (
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: normalizeResourceUrl(draft.fileUrl).valid ? "#4ade80" : "#f87171" }}>
                    {normalizeResourceUrl(draft.fileUrl).valid ? "✓ Valid link detected (auto-preview enabled)" : "✕ Paste a valid https:// PDF or Google Drive link"}
                  </div>
                )}
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label>
                  <span className="res-label">Subject</span>
                  <select className="res-input" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })}>
                    {RESOURCE_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label>
                  <span className="res-label">Category</span>
                  <select className="res-input" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                    {RESOURCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.6fr", gap: 10 }}>
                <label>
                  <span className="res-label">Chapter / Topic</span>
                  <input className="res-input" placeholder="e.g. Electrostatics" value={draft.chapter} onChange={(e) => setDraft({ ...draft, chapter: e.target.value })} />
                </label>
                <label>
                  <span className="res-label">Pages</span>
                  <input type="number" className="res-input" placeholder="12" value={draft.pages} onChange={(e) => setDraft({ ...draft, pages: e.target.value })} />
                </label>
              </div>
              <label>
                <span className="res-label">Your Name (Credit shown on card)</span>
                <input className="res-input" placeholder="Your name" value={draft.uploaderName} onChange={(e) => setDraft({ ...draft, uploaderName: e.target.value })} />
              </label>
              <label>
                <span className="res-label">Short Description</span>
                <textarea className="res-input" rows={3} style={{ resize: "vertical" }} placeholder="What does this PDF cover? Why will it help?" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </label>
              {formErr && (
                <div style={{ fontSize: 12, color: "#fca5a5", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 10, padding: "9px 11px", display: "flex", alignItems: "center", gap: 7 }}>
                  <AlertCircle size={14} /> {formErr}
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "#9a9a9a", background: "#1b1b1b", borderRadius: 10, padding: "9px 12px" }}>
                <CheckCircle2 size={14} color="#c8f751" style={{ flexShrink: 0 }} />
                Tip: For Google Drive PDFs, set sharing to &ldquo;Anyone with the link can view&rdquo;.
              </div>
              <button type="submit" disabled={submitting} className="res-btn-lime" style={{ padding: "12px 16px" }}>
                {submitting ? "Submitting…" : "Submit for Admin Approval"}
              </button>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="res-toast">{toast}</div>}
    </main>
  );
}
