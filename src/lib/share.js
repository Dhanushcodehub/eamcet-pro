// ============================================================
//  share.js — Viral WhatsApp & native Web Share helpers
//  Automatically attaches the signed-in student's ?ref=CODE
//  referral code (when present) to drive organic word-of-mouth.
// ============================================================
import { SITE_URL } from "./brand.js";

export function getReferralCode(user) {
  if (user?.referralCode) return String(user.referralCode).trim().toUpperCase();
  const uid = user?.uid || (typeof window !== "undefined" ? window._firebaseAuth?.currentUser?.uid : "");
  if (!uid) return "";
  return `EAMCET-${String(uid).slice(0, 8).toUpperCase()}`;
}

export function buildShareUrl(path = "/", user = null, { utmSource = "whatsapp" } = {}) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${SITE_URL}${normalized}`);
  const ref = getReferralCode(user);
  if (ref) url.searchParams.set("ref", ref);
  if (utmSource) {
    url.searchParams.set("utm_source", utmSource);
    url.searchParams.set("utm_medium", "share");
  }
  return url.toString();
}

export function buildWhatsAppUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(String(text || ""))}`;
}

export function openWhatsAppShare(text) {
  const url = buildWhatsAppUrl(text);
  if (typeof window !== "undefined") {
    window.open(url, "_blank", "noopener,noreferrer");
  }
  return url;
}

export async function shareNativeOrWhatsApp({ title = "EAMCET Pro", text = "", url = "" }) {
  const fullText = url ? `${text}\n\n${url}` : text;
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url: url || undefined });
      return "native";
    } catch (err) {
      if (err?.name === "AbortError") return "cancelled";
    }
  }
  openWhatsAppShare(fullText);
  return "whatsapp";
}
