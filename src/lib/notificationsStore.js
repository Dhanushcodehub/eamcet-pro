// ============================================================
//  notificationsStore — admin-authored, user-facing notifications.
//  Stored in config/notifications so the admin console and the
//  student app read/write the same source (Firestore when
//  connected, persistent local store otherwise).
// ============================================================

import { db } from "./firebase.js";

const DOC_PATH = "config/notifications";
const READ_KEY = (uid) => `eamcet_notif_read_${uid || "guest"}`;

export const NOTIF_TYPES = [
  { id: "info", label: "Info", color: "#3b82f6" },
  { id: "success", label: "Success", color: "#10b981" },
  { id: "warning", label: "Warning", color: "#f59e0b" },
  { id: "promo", label: "Promo", color: "#8b5cf6" },
];

export const NOTIF_AUDIENCES = [
  { id: "all", label: "Everyone" },
  { id: "free", label: "Free users" },
  { id: "pro", label: "Pro users" },
];

export function notifType(id) {
  return NOTIF_TYPES.find((t) => t.id === id) || NOTIF_TYPES[0];
}

export function notifAudience(id) {
  return NOTIF_AUDIENCES.find((a) => a.id === id) || NOTIF_AUDIENCES[0];
}

function normalize(n) {
  return {
    id: n.id,
    title: n.title || "",
    body: n.body || "",
    type: n.type || "info",
    audience: n.audience || "all",
    link: n.link || "",
    published: !!n.published,
    createdAt: Number(n.createdAt) || Date.now(),
    sentAt: n.sentAt ? Number(n.sentAt) : null,
    expiresAt: n.expiresAt ? Number(n.expiresAt) : null,
  };
}

/** All notifications (drafts + sent), newest first. */
export async function fetchNotifications() {
  const doc = await db.get(DOC_PATH).catch(() => null);
  const items = Array.isArray(doc?.items) ? doc.items : [];
  return items.map(normalize).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

/** Persist the full list (admin only). */
export async function saveNotifications(items) {
  const normalized = (items || []).map(normalize);
  await db.set(DOC_PATH, { items: normalized, updatedAt: Date.now() });
  return normalized;
}

/** Build a new notification record from an admin draft. */
export function newNotification(draft = {}) {
  return normalize({
    id: `notif_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    ...draft,
  });
}

/** Which notifications a user on `plan` should see right now. */
export function activeNotifications(items, plan) {
  const now = Date.now();
  return (items || []).filter((n) => {
    if (!n.published) return false;
    if (n.expiresAt && n.expiresAt <= now) return false;
    if (n.audience === "free") return plan === "free";
    if (n.audience === "pro") return plan === "pro" || plan === "annual";
    return true;
  });
}

/** Per-user read state (local cache + best-effort Firestore mirror). */
export function getReadIds(uid) {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY(uid))) || [];
  } catch (_) {
    return [];
  }
}

export function setReadIds(uid, ids) {
  try {
    localStorage.setItem(READ_KEY(uid), JSON.stringify(ids));
  } catch (_) {}
  if (typeof window !== "undefined" && window._firebaseDb && uid) {
    db.update(`users/${uid}`, { readNotifications: ids }).catch(() => {});
  }
}
