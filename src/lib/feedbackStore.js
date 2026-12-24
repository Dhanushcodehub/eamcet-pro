// ============================================================
//  feedbackStore — student reviews & problem reports.
//  • Public submits go through /api/feedback (validated +
//    daily-salted hashed IP rate limiting — zero raw IPs stored).
//  • Admin read / triage / delete uses Firestore `feedback/*`.
// ============================================================
import { getIdToken } from "firebase/auth";
import { db } from "./firebase.js";

export const PROBLEM_CATEGORIES = [
  "Bug / Crash",
  "Wrong Question",
  "Slow Loading",
  "Payment / Plan",
  "Predictor Cutoff",
  "Missing Feature",
];

export const FEEDBACK_STATUSES = [
  "New",
  "In Progress",
  "Resolved",
  "Approved",
  "Hidden",
];

function normalizeFeedback(doc) {
  const createdMs = Number(doc.createdAt) || 0;
  return {
    id: doc.id,
    type: doc.type === "review" ? "review" : "problem",
    rating: Number(doc.rating) || 0,
    category: doc.category || "",
    message: doc.message || "",
    name: doc.name || "",
    email: doc.email || "",
    uid: doc.uid || "",
    plan: doc.plan || "free",
    pagePath: doc.pagePath || "",
    device: doc.device || "",
    allowPublic: Boolean(doc.allowPublic),
    featured: Boolean(doc.featured),
    status: doc.status || "New",
    replyNote: doc.replyNote || "",
    createdMs,
    createdAt: createdMs ? new Date(createdMs).toISOString().slice(0, 10) : "",
  };
}

export async function submitFeedback(payload) {
  const headers = { "Content-Type": "application/json" };
  try {
    const currentUser = window._firebaseAuth?.currentUser;
    if (currentUser) {
      const token = await getIdToken(currentUser);
      if (token) headers.Authorization = `Bearer ${token}`;
    }
  } catch (_) {}

  const res = await fetch("/api/feedback", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const raw = await res.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}

  if (!res.ok) {
    throw new Error(data.error || "Could not submit feedback right now. Please try again.");
  }
  return data;
}

export async function fetchFeedback({ throwOnError = false } = {}) {
  const docs = throwOnError
    ? await db.getCollection("feedback")
    : await db.getCollection("feedback").catch(() => []);
  return docs.map(normalizeFeedback).sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0));
}

export async function updateFeedback(id, patch) {
  await db.update(`feedback/${id}`, { ...patch, updatedAt: Date.now() });
  return true;
}

export async function deleteFeedback(id) {
  await db.remove(`feedback/${id}`);
  return true;
}
