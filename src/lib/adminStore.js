// ============================================================
//  adminStore — real data access for the /admin console.
//  Everything is read from the same store the app writes to
//  (Firestore when connected, persistent local store otherwise).
//  There is no demo seed data.
// ============================================================

import { db } from "./firebase.js";
import { getActivePlan, getPlanExpiresAt } from "./utils.js";

const PAPER_CACHE_KEY = "eamcet_paper_overrides";

export const LEAD_STATUSES = ["New", "Contacted", "Interested", "Converted", "Lost"];
export const LEAD_SOURCES = ["Website", "Instagram", "WhatsApp", "Referral", "Walk-in", "Other"];
export const PLANS = ["free", "pro", "annual"];
export const ROLES = ["student", "admin"];
export const USER_STATUSES = ["active", "suspended"];

export const PRO_PRICE = 99;
export const ANNUAL_PRICE = 699;

const toDateStr = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return new Date(n).toISOString().slice(0, 10);
};

export function isFirebaseConnected() {
  return typeof window !== "undefined" && !!window._firebaseDb;
}

// ─── Users ─────────────────────────────────────────────────────────────────────
/** Real accounts: `users/*` documents merged with `leaderboard/*` stats. */
export async function fetchUsers({ throwOnError = false } = {}) {
  const [userDocs, boardDocs] = await Promise.all([
    throwOnError ? db.getCollection("users") : db.getCollection("users").catch(() => []),
    db.getCollection("leaderboard").catch(() => []),
  ]);

  const merged = new Map();
  boardDocs.forEach((d) => merged.set(d.id, { ...d }));
  userDocs.forEach((d) => merged.set(d.id, { ...(merged.get(d.id) || {}), ...d, id: d.id }));

  return [...merged.values()]
    .map((x) => {
      const name = x.name || x.displayName || (x.email ? String(x.email).split("@")[0] : "Student");
      const joinedRaw = x.joinedAt || x.createdAt || x.updatedAt || 0;
      const rawPlan = x.plan || "free";
      const planExpiresAt = getPlanExpiresAt(x);
      const effectivePlan = getActivePlan(x);
      const isExpired = rawPlan !== "free" && effectivePlan === "free";
      const lastPaymentId = x.lastPaymentId || x.paymentId || "";
      const hasVerifiedPayment = Boolean(lastPaymentId && !String(lastPaymentId).startsWith("FREE-") && x.paymentProvider === "razorpay");
      const referralCode = x.referralCode || `EAMCET-${String(x.id).slice(0, 8).toUpperCase()}`;
      return {
        id: x.id,
        name,
        email: x.email || "",
        plan: effectivePlan,
        rawPlan,
        isExpired,
        planExpiresAt,
        lastPaymentId,
        orderId: x.orderId || "",
        paymentProvider: x.paymentProvider || "",
        paymentAmount: Number(x.paymentAmount) || 0,
        paymentVerifiedAt: Number(x.paymentVerifiedAt) || 0,
        hasVerifiedPayment,
        role: x.role || "student",
        status: x.status || "active",
        papers: Array.isArray(x.sessions) ? x.sessions.length : Number(x.papers || 0),
        joinedAt: toDateStr(joinedRaw),
        joinedMs: Number(joinedRaw) || 0,
        referralCode,
        referredBy: x.referredBy || "",
        referralCredited: Boolean(x.referralCredited),
        referralCount: Number(x.referralCount) || 0,
        referralRewardDays: Number(x.referralRewardDays) || 0,
        // Onboarding profile stored in Firestore users/{id}
        onboardingChoice: x.onboardingChoice || "",
        onboardingCompleted: Boolean(x.onboardingCompleted || x.onboardingChoice),
        examTarget: x.examTarget || "",
        examYear: x.examYear || "",
        currentClass: x.currentClass || "",
        targetRank: Number(x.targetRank) || 0,
        firebase: true,
      };
    })
    .sort((a, b) => b.joinedMs - a.joinedMs);
}

/** Merge a patch into users/{id} (and keep the leaderboard name in sync). */
export async function saveUserRecord(id, patch) {
  await db.update(`users/${id}`, patch);
  if (patch.name) await db.update(`leaderboard/${id}`, { name: patch.name }).catch(() => {});
  return true;
}

export async function deleteUserRecord(id) {
  await Promise.all([
    db.remove(`users/${id}`).catch(() => {}),
    db.remove(`leaderboard/${id}`).catch(() => {}),
  ]);
  return true;
}

// ─── Leads ─────────────────────────────────────────────────────────────────────
function normalizeLead(doc) {
  return {
    id: doc.id,
    name: doc.name || "",
    email: doc.email || "",
    phone: doc.phone || "",
    city: doc.city || "",
    examYear: doc.examYear || "",
    source: doc.source || "Website",
    status: doc.status || "New",
    notes: doc.notes || "",
    followUp: toDateStr(doc.followUp),
    createdAt: toDateStr(doc.createdAt) || toDateStr(Date.now()),
    createdMs: Number(doc.createdAt) || 0,
  };
}

export async function fetchLeads({ throwOnError = false } = {}) {
  const docs = throwOnError ? await db.getCollection("leads") : await db.getCollection("leads").catch(() => []);
  return docs.map(normalizeLead).sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0));
}

export async function createLead(lead) {
  const id = `lead_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const record = {
    name: lead.name || "",
    email: lead.email || "",
    phone: lead.phone || "",
    city: lead.city || "",
    examYear: lead.examYear || "",
    source: lead.source || "Website",
    status: lead.status || "New",
    notes: lead.notes || "",
    followUp: lead.followUp || "",
    createdAt: Date.now(),
  };
  await db.set(`leads/${id}`, record);
  return { ...record, id, createdMs: record.createdAt, createdAt: toDateStr(record.createdAt) };
}

export async function saveLeadRecord(id, patch) {
  await db.update(`leads/${id}`, patch);
  return true;
}

export async function deleteLeadRecord(id) {
  await db.remove(`leads/${id}`);
  return true;
}

// ─── Papers ───────────────────────────────────────────────────────────────────
/** Synchronous cache read so the papers list renders without a flash. */
export function cachedPaperOverrides() {
  try {
    return JSON.parse(localStorage.getItem(PAPER_CACHE_KEY)) || {};
  } catch (_) {
    return {};
  }
}

/** Real availability overrides, shared across devices through config/papers. */
export async function fetchPaperOverrides() {
  const doc = await db.get("config/papers").catch(() => null);
  const overrides = doc?.overrides && typeof doc.overrides === "object" ? doc.overrides : {};
  try {
    localStorage.setItem(PAPER_CACHE_KEY, JSON.stringify(overrides));
  } catch (_) {}
  return overrides;
}

export async function savePaperOverrides(overrides) {
  try {
    localStorage.setItem(PAPER_CACHE_KEY, JSON.stringify(overrides));
  } catch (_) {}
  await db.set("config/papers", { overrides, updatedAt: Date.now() });
  return overrides;
}

export function isPaperAvailable(paper, overrides = cachedPaperOverrides()) {
  const override = overrides?.[paper.id];
  if (typeof override === "boolean") return override;
  return paper.available !== false;
}

// ─── Export ───────────────────────────────────────────────────────────────────
export function exportCsv(filename, headers, rows) {
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
