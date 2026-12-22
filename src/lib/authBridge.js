import { getIdToken } from "firebase/auth";
import { APP_HOST, IS_LOCAL_DEV, isAppHost } from "./utils.js";

/**
 * Firebase client persistence is origin-scoped, so a signed-in user cannot be
 * moved between eamcetpro.tech and app.eamcetpro.tech by URL navigation alone.
 * Exchange a short-lived, one-time server handoff for a Firebase custom token.
 */
let handoffInProgress = false;

export async function handoffToApp() {
  if (IS_LOCAL_DEV || isAppHost()) return false;
  if (handoffInProgress) return true;
  const user = window._firebaseAuth?.currentUser;
  if (!user) throw new Error("Please sign in before opening the app.");

  handoffInProgress = true;
  try {
    const token = await getIdToken(user, true);
    const response = await fetch("/api/auth/bridge", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "create" }),
    });
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
    if (!response.ok || !data.code) throw new Error(data.error || raw || "Could not open the app.");
    window.location.assign(`https://${APP_HOST}/bridge?code=${encodeURIComponent(data.code)}`);
    return true;
  } catch (error) {
    handoffInProgress = false;
    throw error;
  }
}
