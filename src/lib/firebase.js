// ============================================================
//  Data layer used across the app.
//  • When Firebase is configured (VITE_FIREBASE_*), every read/write
//    goes to Firestore.
//  • When it is not, the same API falls back to a local store that
//    is persisted in localStorage, so data still survives reloads
//    instead of silently disappearing.
// ============================================================
import {
  getDoc,
  setDoc,
  deleteDoc,
  doc,
  collection,
  getDocs,
  query,
  limit,
  where,
} from "firebase/firestore";

const MOCK_KEY = "eamcet_local_db";

function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(MOCK_KEY)) || {};
  } catch (_) {
    return {};
  }
}

// ─── Local store (used when Firebase is not connected) ────────────────────────
export const MOCK_STORE = readLocal();

let flushTimer = null;
function persistLocal() {
  if (typeof localStorage === "undefined") return;
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    try {
      localStorage.setItem(MOCK_KEY, JSON.stringify(MOCK_STORE));
    } catch (_) {}
  }, 20);
}

const isConnected = () => typeof window !== "undefined" && !!window._firebaseDb;

function localDocs(collectionPath) {
  const prefix = collectionPath.endsWith("/") ? collectionPath : `${collectionPath}/`;
  return Object.entries(MOCK_STORE)
    .filter(([k]) => k.startsWith(prefix) && !k.slice(prefix.length).includes("/"))
    .map(([k, v]) => ({ id: k.slice(prefix.length), ...(v || {}) }));
}

// ─── Public API ───────────────────────────────────────────────────────────────
export const db = {
  /** Get a single document by path (e.g. "users/uid123") */
  async get(path) {
    if (isConnected()) {
      const snap = await getDoc(doc(window._firebaseDb, ...path.split("/")));
      return snap.exists() ? snap.data() : null;
    }
    return MOCK_STORE[path] || null;
  },

  /** Overwrite a document */
  async set(path, data) {
    if (isConnected()) {
      await setDoc(doc(window._firebaseDb, ...path.split("/")), data);
      return true;
    }
    MOCK_STORE[path] = data;
    persistLocal();
    return true;
  },

  /** Merge-update a document */
  async update(path, data) {
    if (isConnected()) {
      await setDoc(doc(window._firebaseDb, ...path.split("/")), data, { merge: true });
      return true;
    }
    MOCK_STORE[path] = { ...(MOCK_STORE[path] || {}), ...data };
    persistLocal();
    return true;
  },

  /** Delete a document */
  async remove(path) {
    if (isConnected()) {
      await deleteDoc(doc(window._firebaseDb, ...path.split("/")));
      return true;
    }
    delete MOCK_STORE[path];
    persistLocal();
    return true;
  },

  /** Fetch all documents in a collection (max 500) */
  async getCollection(collectionPath) {
    if (isConnected()) {
      const q = query(collection(window._firebaseDb, collectionPath), limit(500));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    return localDocs(collectionPath);
  },

  /** Fetch all documents in a collection (max 50) */
  async getCollectionLimited(collectionPath) {
    if (isConnected()) {
      const q = query(collection(window._firebaseDb, collectionPath), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    return localDocs(collectionPath);
  },

  /** Fetch documents in a collection matching a field value */
  async getWhere(collectionPath, field, value) {
    if (isConnected()) {
      const q = query(collection(window._firebaseDb, collectionPath), where(field, "==", value));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    return localDocs(collectionPath).filter((d) => d?.[field] === value);
  },

  /** Fetch users referred by a specific code */
  async getReferrals(referralCode) {
    return this.getWhere("leaderboard", "referredBy", referralCode);
  },
};
