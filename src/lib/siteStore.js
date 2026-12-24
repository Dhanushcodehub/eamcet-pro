// ============================================================
//  siteStore — real Firestore access for:
//   • Contact Us inbox (`contacts/{id}`)
//   • Site Settings & Coupons (`config/siteSettings`)
//   • Payment / Order logs (`payments`, `paymentOrders`)
//   • Custom Flashcards (`config/flashcards`)
// ============================================================

import { db } from "./firebase.js";

const SITE_SETTINGS_CACHE_KEY = "eamcet_site_settings";
const FLASHCARDS_CACHE_KEY = "eamcet_custom_flashcards";

export const CONTACT_CATEGORIES = [
  "General Query",
  "Technical Issue",
  "Payment / Refund",
  "College Predictor",
  "Bug Report",
  "Feature Request",
  "Partnership",
];

export const CONTACT_STATUSES = ["Open", "In Progress", "Resolved", "Spam"];

const toDateStr = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return new Date(n).toISOString().slice(0, 10);
};

// ─── Contacts ─────────────────────────────────────────────────────────────────
function normalizeContact(doc) {
  return {
    id: doc.id,
    name: doc.name || "",
    email: doc.email || "",
    phone: doc.phone || "",
    category: doc.category || "General Query",
    subject: doc.subject || "",
    message: doc.message || "",
    status: doc.status || "Open",
    replyNote: doc.replyNote || "",
    createdAt: toDateStr(doc.createdAt) || toDateStr(Date.now()),
    createdMs: Number(doc.createdAt) || 0,
  };
}

export async function createContactMessage(input) {
  const id = `msg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const record = {
    name: String(input.name || "").trim().slice(0, 120),
    email: String(input.email || "").trim().slice(0, 160),
    phone: String(input.phone || "").trim().slice(0, 30),
    category: String(input.category || "General Query").slice(0, 60),
    subject: String(input.subject || "").trim().slice(0, 180),
    message: String(input.message || "").trim().slice(0, 4000),
    status: "Open",
    replyNote: "",
    createdAt: Date.now(),
  };
  await db.set(`contacts/${id}`, record);
  return { ...record, id, createdMs: record.createdAt, createdAt: toDateStr(record.createdAt) };
}

export async function fetchContacts({ throwOnError = false } = {}) {
  const docs = throwOnError ? await db.getCollection("contacts") : await db.getCollection("contacts").catch(() => []);
  return docs.map(normalizeContact).sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0));
}

export async function saveContactMessage(id, patch) {
  await db.update(`contacts/${id}`, patch);
  return true;
}

export async function deleteContactMessage(id) {
  await db.remove(`contacts/${id}`);
  return true;
}

// ─── Site Settings & Coupons ──────────────────────────────────────────────────
export const DEFAULT_SITE_SETTINGS = {
  announcementEnabled: false,
  announcementText: "TS EAMCET 2026 mock papers are now live!",
  announcementLink: "/papers",
  supportEmail: "dhanushmathe@gmail.com",
  whatsappNumber: "",
  maintenanceMode: false,
  maintenanceMessage: "Scheduled maintenance in progress. Please check back in a few minutes.",
  displayProPrice: 99,
  displayAnnualPrice: 699,
  coupons: [],
  feedbackEnabled: true,
  feedbackMinSessions: 3,
  feedbackMinActiveSeconds: 180,
  feedbackDismissDays: 7,
};

// Old addresses are treated as unset so the new support email shows everywhere.
const LEGACY_SUPPORT_EMAILS = ["support@eamcetpro.tech"];
function normalizeSupportEmail(value) {
  const v = String(value || "").trim();
  return !v || LEGACY_SUPPORT_EMAILS.includes(v.toLowerCase()) ? DEFAULT_SITE_SETTINGS.supportEmail : v;
}

export function cachedSiteSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SITE_SETTINGS_CACHE_KEY));
    if (!raw) return DEFAULT_SITE_SETTINGS;
    const merged = { ...DEFAULT_SITE_SETTINGS, ...raw };
    merged.supportEmail = normalizeSupportEmail(merged.supportEmail);
    return merged;
  } catch (_) {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchSiteSettings() {
  const doc = await db.get("config/siteSettings").catch(() => null);
  const merged = {
    ...DEFAULT_SITE_SETTINGS,
    ...(doc && typeof doc === "object" ? doc : {}),
    coupons: Array.isArray(doc?.coupons) ? doc.coupons : DEFAULT_SITE_SETTINGS.coupons,
  };
  merged.supportEmail = normalizeSupportEmail(merged.supportEmail);
  try {
    localStorage.setItem(SITE_SETTINGS_CACHE_KEY, JSON.stringify(merged));
  } catch (_) {}
  return merged;
}

export async function saveSiteSettings(settings) {
  const payload = { ...DEFAULT_SITE_SETTINGS, ...settings, updatedAt: Date.now() };
  await db.set("config/siteSettings", payload);
  try {
    localStorage.setItem(SITE_SETTINGS_CACHE_KEY, JSON.stringify(payload));
  } catch (_) {}
  return payload;
}

// ─── Payments & Orders (admin read-only) ──────────────────────────────────────
export async function fetchPaymentLogs({ throwOnError = false } = {}) {
  const [payments, orders, redemptions, referralClaims] = await Promise.all([
    throwOnError ? db.getCollection("payments") : db.getCollection("payments").catch(() => []),
    throwOnError ? db.getCollection("paymentOrders") : db.getCollection("paymentOrders").catch(() => []),
    db.getCollection("couponRedemptions").catch(() => []),
    db.getCollection("referralClaims").catch(() => []),
  ]);
  return {
    payments: payments.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)),
    orders: orders.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)),
    redemptions,
    referralClaims: referralClaims.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)),
  };
}

// ─── Custom Flashcards ────────────────────────────────────────────────────────
export function cachedCustomFlashcards() {
  try {
    const raw = JSON.parse(localStorage.getItem(FLASHCARDS_CACHE_KEY));
    return raw && typeof raw === "object" ? raw : {};
  } catch (_) {
    return {};
  }
}

export async function fetchCustomFlashcards() {
  const doc = await db.get("config/flashcards").catch(() => null);
  const decks = doc?.decks && typeof doc.decks === "object" ? doc.decks : {};
  try {
    localStorage.setItem(FLASHCARDS_CACHE_KEY, JSON.stringify(decks));
  } catch (_) {}
  return decks;
}

export async function saveCustomFlashcards(decks) {
  await db.set("config/flashcards", { decks, updatedAt: Date.now() });
  try {
    localStorage.setItem(FLASHCARDS_CACHE_KEY, JSON.stringify(decks));
  } catch (_) {}
  return decks;
}

/** Merge built-in FLASHCARDS with admin-added chapters/cards per subject. */
export function mergeFlashcards(builtIn = {}, custom = {}) {
  const subjects = ["Physics", "Chemistry", "Mathematics"];
  const result = {};
  subjects.forEach((subj) => {
    const base = Array.isArray(builtIn[subj]) ? builtIn[subj].map((ch) => ({ ...ch, cards: [...(ch.cards || [])] })) : [];
    const extra = Array.isArray(custom[subj]) ? custom[subj] : [];
    extra.forEach((ch) => {
      if (!ch?.chapter || !Array.isArray(ch.cards)) return;
      const idx = base.findIndex((b) => b.chapter.toLowerCase() === ch.chapter.toLowerCase());
      if (idx >= 0) base[idx] = { ...base[idx], ...ch, cards: ch.cards, custom: true };
      else base.push({ ...ch, custom: true });
    });
    result[subj] = base;
  });
  return result;
}
