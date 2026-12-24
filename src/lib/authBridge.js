import { getIdToken } from "firebase/auth";
import { APP_HOST, IS_LOCAL_DEV, isAppHost } from "./utils.js";

/**
 * Firebase client persistence is origin-scoped, so a signed-in user cannot be
 * moved between eamcetpro.tech and app.eamcetpro.tech by URL navigation alone.
 * Exchange a short-lived, one-time server handoff for a Firebase custom token.
 */
let handoffPromise = null;

async function requestHandoffCode() {
  const user = window._firebaseAuth?.currentUser;
  if (!user) throw new Error("Please sign in before opening the app.");

  // The token is fresh right after sign-in; do not spend a round trip on a forced refresh.
  const token = await getIdToken(user);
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
  if (!response.ok || !data.code) {
    const error = new Error(data.error || raw || "Could not open the app.");
    error.status = response.status;
    throw error;
  }
  return data.code;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function sanitizeNextPath(nextPath) {
  const raw = String(nextPath || "").trim();
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "";
  if (raw === "/bridge" || raw === "/login" || raw === "/signup") return "";
  return raw;
}

/**
 * Send the current user to the app bridge. Concurrent callers (auth listener
 * and the redirect page) share one attempt so a single failure cannot leave the
 * user stuck on the login page. Transient failures are retried.
 */
export async function handoffToApp(nextPath = "") {
  if (IS_LOCAL_DEV || isAppHost()) return false;
  if (handoffPromise) return handoffPromise;

  const safeNext = sanitizeNextPath(nextPath);

  handoffPromise = (async () => {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const code = await requestHandoffCode();
        const bridgeUrl = new URL(`https://${APP_HOST}/bridge`);
        bridgeUrl.searchParams.set("code", code);
        if (safeNext) bridgeUrl.searchParams.set("next", safeNext);
        window.location.assign(bridgeUrl.toString());
        return true;
      } catch (error) {
        lastError = error;
        const status = error?.status;
        const retryable = !status || status >= 500 || status === 401 || status === 429;
        if (!retryable || attempt === 3) break;
        await wait(attempt * 600);
      }
    }
    throw lastError;
  })();

  try {
    return await handoffPromise;
  } catch (error) {
    handoffPromise = null;
    throw error;
  }
}
