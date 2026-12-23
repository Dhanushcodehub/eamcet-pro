// ============================================================
//  resourcesStore — Community & Official PDF Resource Library.
//  • Official PDFs + approved community submissions live in `resources/{id}`.
//  • Pending student uploads wait for Admin approval in /admin.
//  • Live reader presence heartbeats live in `resourceReaders/{docId}`.
//  • Includes 4 real bundled sample PDFs under /resources/*.pdf so
//    the library always opens with crisp, readable documents.
// ============================================================

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  increment,
  runTransaction,
  query,
  where,
  limit,
} from "firebase/firestore";
import { db } from "./firebase.js";

const BOOKMARKS_KEY = "eamcet_resource_bookmarks";
const LIKES_KEY = "eamcet_resource_likes";
const NOTES_KEY = "eamcet_resource_notes";
const RATINGS_KEY = "eamcet_resource_ratings";
const READER_ID_KEY = "eamcet_reader_client_id";
const LOCAL_RESOURCES_KEY = "eamcet_local_resources";

export const RESOURCE_SUBJECTS = ["Physics", "Chemistry", "Mathematics", "Strategy & General"];
export const RESOURCE_CATEGORIES = [
  "Formula Sheet",
  "Short Notes",
  "Handwritten Notes",
  "Chapter PDF",
  "PYQ Solutions",
  "Study Strategy",
  "Mind Map",
  "Other",
];
export const RESOURCE_STATUSES = ["approved", "pending", "rejected"];

export const SUBJECT_COLORS = {
  Physics: "#c8f751",
  Chemistry: "#7dd3fc",
  Mathematics: "#fbbf77",
  "Strategy & General": "#c084fc",
};

// Bundled real EAMCET PDFs in public/resources/
export const SEED_RESOURCES = [
  {
    id: "seed_physics_formulas",
    title: "Physics Master Formula Sheet",
    description: "Complete rapid-revision formula sheet covering Kinematics, Work-Energy, Rotation, Gravitation, Thermodynamics, Electrostatics, Optics & Modern Physics.",
    subject: "Physics",
    category: "Formula Sheet",
    chapter: "All High-Yield Chapters",
    pages: 2,
    fileUrl: "/resources/physics-formula-sheet.pdf",
    uploaderName: "EAMCET Pro Team",
    uploaderEmail: "dhanushmathe@gmail.com",
    uploaderUid: "official",
    status: "approved",
    isOfficial: true,
    featured: true,
    views: 0,
    downloads: 0,
    likes: 0,
    ratingsSum: 0,
    ratingsCount: 0,
    createdAt: 1734825600000,
    approvedAt: 1734825600000,
  },
  {
    id: "seed_chemistry_organic",
    title: "Organic Reactions & Inorganic Trends",
    description: "Must-know named reactions (Wurtz, Cannizzaro, Aldol, Friedel-Crafts), chemical tests, hybridization table, periodic trends & Nernst/kinetics shortcuts.",
    subject: "Chemistry",
    category: "Short Notes",
    chapter: "Organic & Periodic Trends",
    pages: 2,
    fileUrl: "/resources/chemistry-organic-reactions.pdf",
    uploaderName: "EAMCET Pro Team",
    uploaderEmail: "dhanushmathe@gmail.com",
    uploaderUid: "official",
    status: "approved",
    isOfficial: true,
    featured: true,
    views: 0,
    downloads: 0,
    likes: 0,
    ratingsSum: 0,
    ratingsCount: 0,
    createdAt: 1734825500000,
    approvedAt: 1734825500000,
  },
  {
    id: "seed_maths_calculus",
    title: "Mathematics Calculus & Vectors Handbook",
    description: "High-frequency limits, differentiation & integration identities, definite integral properties (King's rule), matrix determinants & 3D vector formulas.",
    subject: "Mathematics",
    category: "Formula Sheet",
    chapter: "Calculus, Matrices & Vectors",
    pages: 2,
    fileUrl: "/resources/maths-calculus-handbook.pdf",
    uploaderName: "EAMCET Pro Team",
    uploaderEmail: "dhanushmathe@gmail.com",
    uploaderUid: "official",
    status: "approved",
    isOfficial: true,
    featured: false,
    views: 0,
    downloads: 0,
    likes: 0,
    ratingsSum: 0,
    ratingsCount: 0,
    createdAt: 1734825400000,
    approvedAt: 1734825400000,
  },
  {
    id: "seed_exam_strategy",
    title: "TS EAMCET 2026 High-Weightage Plan",
    description: "Exam blueprint with zero-negative-marking strategy, top 15 chapters to lock 95+ marks, daily 3-block Pomodoro routine, and final 30-day mock calendar.",
    subject: "Strategy & General",
    category: "Study Strategy",
    chapter: "Exam Blueprint & Planning",
    pages: 1,
    fileUrl: "/resources/eamcet-90-day-roadmap.pdf",
    uploaderName: "EAMCET Pro Team",
    uploaderEmail: "dhanushmathe@gmail.com",
    uploaderUid: "official",
    status: "approved",
    isOfficial: true,
    featured: true,
    views: 0,
    downloads: 0,
    likes: 0,
    ratingsSum: 0,
    ratingsCount: 0,
    createdAt: 1734825300000,
    approvedAt: 1734825300000,
  },
];

// ─── URL Converter (Direct PDF, Google Drive, Dropbox) ───────────────────────
export function normalizeResourceUrl(rawUrl) {
  const url = String(rawUrl || "").trim();
  if (!url) return { valid: false, embedUrl: "", downloadUrl: "", kind: "invalid" };

  // Local bundled PDF
  if (url.startsWith("/resources/") || url.startsWith("./resources/")) {
    return { valid: true, embedUrl: url, downloadUrl: url, kind: "pdf" };
  }

  // Google Drive file link
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    const id = driveMatch[1];
    return {
      valid: true,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      kind: "gdrive",
    };
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch) {
    const id = driveOpenMatch[1];
    return {
      valid: true,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      kind: "gdrive",
    };
  }

  // Basic HTTP(S) check
  if (!/^https?:\/\//i.test(url)) {
    return { valid: false, embedUrl: "", downloadUrl: "", kind: "invalid" };
  }

  // Dropbox share link
  if (url.includes("dropbox.com")) {
    const preview = url.replace(/[?&]dl=1/g, "").replace(/[?&]dl=0/g, "");
    const sep = preview.includes("?") ? "&" : "?";
    return {
      valid: true,
      embedUrl: `${preview}${sep}raw=1`,
      downloadUrl: `${preview}${sep}dl=1`,
      kind: "dropbox",
    };
  }

  return { valid: true, embedUrl: url, downloadUrl: url, kind: url.toLowerCase().includes(".pdf") ? "pdf" : "link" };
}

function readLocalJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function writeLocalJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
}

function getClientId() {
  try {
    let id = sessionStorage.getItem(READER_ID_KEY);
    if (!id) {
      id = `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(READER_ID_KEY, id);
    }
    return id;
  } catch (_) {
    return `r_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function isDbConnected() {
  return typeof window !== "undefined" && !!window._firebaseDb;
}

function mergeWithSeeds(remoteList = []) {
  const byId = new Map();
  SEED_RESOURCES.forEach((r) => byId.set(r.id, { ...r }));
  remoteList.forEach((r) => {
    if (!r?.id) return;
    byId.set(r.id, { ...(byId.get(r.id) || {}), ...r, id: r.id });
  });
  return [...byId.values()].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────
export async function fetchAllResources({ includePending = false, realOnly = false, throwOnError = false } = {}) {
  if (realOnly) {
    const docs = throwOnError ? await db.getCollection("resources") : await db.getCollection("resources").catch(() => []);
    const list = docs
      .filter((r) => r?.id)
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    return includePending ? list : list.filter((r) => r.status === "approved");
  }
  try {
    const docs = await db.getCollection("resources");
    const merged = mergeWithSeeds(docs);
    writeLocalJson(LOCAL_RESOURCES_KEY, merged);
    return includePending ? merged : merged.filter((r) => r.status === "approved");
  } catch (_) {
    const cached = readLocalJson(LOCAL_RESOURCES_KEY, SEED_RESOURCES);
    const merged = mergeWithSeeds(Array.isArray(cached) ? cached : []);
    return includePending ? merged : merged.filter((r) => r.status === "approved");
  }
}

export function subscribeApprovedResources(callback) {
  if (!isDbConnected()) {
    const local = mergeWithSeeds(readLocalJson(LOCAL_RESOURCES_KEY, [])).filter((r) => r.status === "approved");
    callback(local);
    return () => {};
  }
  const q = query(collection(window._firebaseDb, "resources"), where("status", "==", "approved"), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const merged = mergeWithSeeds(remote).filter((r) => r.status === "approved");
      callback(merged);
    },
    () => {
      callback(mergeWithSeeds(readLocalJson(LOCAL_RESOURCES_KEY, [])).filter((r) => r.status === "approved"));
    }
  );
}

export async function createResource(input, { isAdmin = false, user = null } = {}) {
  const id = input.id || `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = Date.now();
  const status = isAdmin ? (input.status || "approved") : "pending";
  const record = {
    title: String(input.title || "").trim().slice(0, 140),
    description: String(input.description || "").trim().slice(0, 600),
    subject: String(input.subject || "Physics").slice(0, 40),
    category: String(input.category || "Formula Sheet").slice(0, 40),
    chapter: String(input.chapter || "General").trim().slice(0, 100),
    pages: Math.max(0, Math.min(2000, Number(input.pages) || 0)),
    fileUrl: String(input.fileUrl || "").trim().slice(0, 600),
    uploaderName: String(input.uploaderName || user?.name || (isAdmin ? "EAMCET Pro Team" : "Student")).trim().slice(0, 80),
    uploaderEmail: String(input.uploaderEmail || user?.email || "").trim().slice(0, 160),
    uploaderUid: String(input.uploaderUid || user?.uid || (isAdmin ? "official" : "guest")).slice(0, 80),
    status,
    isOfficial: Boolean(isAdmin && (input.isOfficial !== false)),
    featured: Boolean(isAdmin && input.featured),
    rejectReason: "",
    views: Number(input.views) || 0,
    downloads: Number(input.downloads) || 0,
    likes: Number(input.likes) || 0,
    ratingsSum: Number(input.ratingsSum) || 0,
    ratingsCount: Number(input.ratingsCount) || 0,
    createdAt: input.createdAt || now,
    approvedAt: status === "approved" ? now : 0,
  };
  await db.set(`resources/${id}`, record);
  const full = { id, ...record };
  const local = readLocalJson(LOCAL_RESOURCES_KEY, []);
  writeLocalJson(LOCAL_RESOURCES_KEY, [full, ...local.filter((r) => r.id !== id)]);
  return full;
}

export async function updateResource(id, patch) {
  await db.update(`resources/${id}`, patch);
  const local = readLocalJson(LOCAL_RESOURCES_KEY, []);
  writeLocalJson(LOCAL_RESOURCES_KEY, local.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return true;
}

export async function removeResource(id) {
  await db.remove(`resources/${id}`);
  const local = readLocalJson(LOCAL_RESOURCES_KEY, []);
  writeLocalJson(LOCAL_RESOURCES_KEY, local.filter((r) => r.id !== id));
  return true;
}

function sanitizePrefs(raw = {}) {
  const bookmarks = Array.isArray(raw.bookmarks)
    ? [...new Set(raw.bookmarks.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()))].slice(0, 500)
    : [];
  const likes = Array.isArray(raw.likes)
    ? [...new Set(raw.likes.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()))].slice(0, 500)
    : [];
  const ratings = {};
  if (raw.ratings && typeof raw.ratings === "object") {
    Object.entries(raw.ratings).forEach(([k, v]) => {
      const n = Math.round(Number(v) || 0);
      if (k && n >= 1 && n <= 5) ratings[k] = n;
    });
  }
  const notes = {};
  if (raw.notes && typeof raw.notes === "object") {
    Object.entries(raw.notes).forEach(([k, v]) => {
      if (k && typeof v === "string") notes[k] = v.slice(0, 8000);
    });
  }
  return { bookmarks, likes, ratings, notes };
}

export async function bumpResourceMetric(resource, field, delta = 1) {
  if (!resource?.id || !["views", "downloads", "likes"].includes(field)) return;
  const fallbackVal = Math.max(0, (Number(resource[field]) || 0) + delta);
  let nextVal = fallbackVal;

  if (isDbConnected()) {
    const ref = doc(window._firebaseDb, "resources", resource.id);
    try {
      if (delta < 0) {
        // Use a transaction when decrementing so likes can never go below 0 under concurrency.
        nextVal = await runTransaction(window._firebaseDb, async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists()) return fallbackVal;
          const cur = Math.max(0, Number(snap.data()?.[field]) || 0);
          const updated = Math.max(0, cur + delta);
          tx.update(ref, { [field]: updated });
          return updated;
        });
      } else {
        await updateDoc(ref, { [field]: increment(delta) });
        const fresh = await getDoc(ref).catch(() => null);
        if (fresh?.exists()) {
          nextVal = Math.max(0, Number(fresh.data()?.[field]) || fallbackVal);
        }
      }
    } catch (_) {
      // Keep local cache consistent if offline or document not yet seeded.
      nextVal = fallbackVal;
    }
  }

  const local = readLocalJson(LOCAL_RESOURCES_KEY, []);
  writeLocalJson(
    LOCAL_RESOURCES_KEY,
    mergeWithSeeds(local).map((r) => (r.id === resource.id ? { ...r, [field]: nextVal } : r))
  );
  return nextVal;
}

export async function submitResourceRating(resource, stars, prevRating = undefined) {
  const s = Math.max(1, Math.min(5, Math.round(Number(stars) || 0)));
  const ratings = readLocalJson(RATINGS_KEY, {});
  const prev = prevRating !== undefined ? Math.max(0, Math.min(5, Math.round(Number(prevRating) || 0))) : (Number(ratings[resource.id]) || 0);
  ratings[resource.id] = s;
  writeLocalJson(RATINGS_KEY, ratings);

  let nextSum = Math.max(0, (Number(resource.ratingsSum) || 0) - prev + s);
  let nextCount = Math.max(1, (Number(resource.ratingsCount) || 0) + (prev ? 0 : 1));

  if (isDbConnected()) {
    const ref = doc(window._firebaseDb, "resources", resource.id);
    try {
      const res = await runTransaction(window._firebaseDb, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return null;
        const data = snap.data() || {};
        const curSum = Math.max(0, Number(data.ratingsSum) || 0);
        const curCount = Math.max(0, Number(data.ratingsCount) || 0);
        const updatedSum = Math.max(s, curSum - prev + s);
        const updatedCount = Math.max(1, curCount + (prev ? 0 : 1));
        tx.update(ref, { ratingsSum: updatedSum, ratingsCount: updatedCount });
        return { ratingsSum: updatedSum, ratingsCount: updatedCount };
      });
      if (res) {
        nextSum = res.ratingsSum;
        nextCount = res.ratingsCount;
      }
    } catch (_) {
      // Fall back to optimistic values when offline.
    }
  }

  const local = readLocalJson(LOCAL_RESOURCES_KEY, []);
  writeLocalJson(
    LOCAL_RESOURCES_KEY,
    mergeWithSeeds(local).map((r) =>
      r.id === resource.id ? { ...r, ratingsSum: nextSum, ratingsCount: nextCount } : r
    )
  );
  return { ratingsSum: nextSum, ratingsCount: nextCount, userRating: s };
}

export function getUserResourcePrefs() {
  return sanitizePrefs({
    bookmarks: readLocalJson(BOOKMARKS_KEY, []),
    likes: readLocalJson(LIKES_KEY, []),
    notes: readLocalJson(NOTES_KEY, {}),
    ratings: readLocalJson(RATINGS_KEY, {}),
  });
}

function writeLocalPrefs(prefs) {
  const clean = sanitizePrefs(prefs);
  writeLocalJson(BOOKMARKS_KEY, clean.bookmarks);
  writeLocalJson(LIKES_KEY, clean.likes);
  writeLocalJson(NOTES_KEY, clean.notes);
  writeLocalJson(RATINGS_KEY, clean.ratings);
  return clean;
}

export async function fetchUserResourcePrefs(uid) {
  const local = getUserResourcePrefs();
  if (!uid || !isDbConnected()) return local;
  try {
    const snap = await getDoc(doc(window._firebaseDb, "users", uid));
    const remote = sanitizePrefs(snap.exists() ? snap.data()?.resourcePrefs : {});
    // Prefer cloud state while preserving any local-only unsynced items created while offline/guest.
    const merged = sanitizePrefs({
      bookmarks: [...remote.bookmarks, ...local.bookmarks],
      likes: [...remote.likes, ...local.likes],
      ratings: { ...local.ratings, ...remote.ratings },
      notes: { ...local.notes, ...remote.notes },
    });
    Object.entries(local.notes).forEach(([id, txt]) => {
      if (!merged.notes[id] && txt) merged.notes[id] = txt;
    });
    writeLocalPrefs(merged);
    // Only push back if local had anything missing from remote.
    const diffBookmarks = merged.bookmarks.length !== remote.bookmarks.length;
    const diffLikes = merged.likes.length !== remote.likes.length;
    const diffRatings = Object.keys(merged.ratings).length !== Object.keys(remote.ratings).length;
    const diffNotes = Object.keys(merged.notes).some((k) => merged.notes[k] !== remote.notes[k]);
    if (diffBookmarks || diffLikes || diffRatings || diffNotes) {
      await db.update(`users/${uid}`, { resourcePrefs: merged }).catch(() => {});
    }
    return merged;
  } catch (_) {
    return local;
  }
}

export async function saveUserResourcePrefs(uid, prefs) {
  const clean = writeLocalPrefs(prefs);
  if (!uid || !isDbConnected()) return false;
  await db.update(`users/${uid}`, { resourcePrefs: clean });
  return true;
}

export function toggleLocalBookmark(id, currentList) {
  const list = new Set(Array.isArray(currentList) ? currentList : readLocalJson(BOOKMARKS_KEY, []));
  if (list.has(id)) list.delete(id);
  else list.add(id);
  const arr = [...list];
  writeLocalJson(BOOKMARKS_KEY, arr);
  return arr;
}

export function toggleLocalLike(id, currentList) {
  const list = new Set(Array.isArray(currentList) ? currentList : readLocalJson(LIKES_KEY, []));
  let added = false;
  if (list.has(id)) list.delete(id);
  else { list.add(id); added = true; }
  const arr = [...list];
  writeLocalJson(LIKES_KEY, arr);
  return { likes: arr, added };
}

export function saveLocalNote(id, text, currentNotes) {
  const notes = { ...(currentNotes || readLocalJson(NOTES_KEY, {})), [id]: text };
  writeLocalJson(NOTES_KEY, notes);
  return notes;
}

// ─── Real-Time Active Readers Presence ───────────────────────────────────────
const PRESENCE_TTL_MS = 90_000;

export async function heartbeatReader(resourceId = "library") {
  if (!isDbConnected()) return;
  const clientId = getClientId();
  const key = `${resourceId}_${clientId}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
  try {
    await setDoc(doc(window._firebaseDb, "resourceReaders", key), {
      resourceId: String(resourceId || "library").slice(0, 80),
      updatedAt: Date.now(),
    });
  } catch (_) {}
}

export async function clearReaderHeartbeat(resourceId = "library") {
  if (!isDbConnected()) return;
  const clientId = getClientId();
  const key = `${resourceId}_${clientId}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
  try {
    await deleteDoc(doc(window._firebaseDb, "resourceReaders", key));
  } catch (_) {}
}

export function subscribeActiveReaders(callback, { exactCount = false } = {}) {
  if (!isDbConnected()) {
    callback({ totalOnline: exactCount ? 0 : 1, byResource: {} });
    return () => {};
  }
  const q = query(collection(window._firebaseDb, "resourceReaders"), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const cutoff = Date.now() - PRESENCE_TTL_MS;
      const byResource = {};
      let total = 0;
      snap.docs.forEach((d) => {
        const data = d.data() || {};
        if ((Number(data.updatedAt) || 0) < cutoff) return;
        total++;
        const rid = data.resourceId || "library";
        byResource[rid] = (byResource[rid] || 0) + 1;
      });
      callback({ totalOnline: exactCount ? total : Math.max(1, total), byResource });
    },
    () => callback({ totalOnline: exactCount ? 0 : 1, byResource: {} })
  );
}
