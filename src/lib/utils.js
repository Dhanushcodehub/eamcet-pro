// ─── Constants ─────────────────────────────────────────────────────────────────
export const SUBJECTS = ["Physics", "Chemistry", "Mathematics", "Biology"];

// ─── Session Local-Cache Helpers ───────────────────────────────────────────────
export function localSave(uid, sessions) {
  try {
    localStorage.setItem(`eamcet_sessions_${uid}`, JSON.stringify(sessions));
  } catch (_) {}
}

export function localLoad(uid) {
  try {
    return JSON.parse(localStorage.getItem(`eamcet_sessions_${uid}`)) || [];
  } catch (_) {
    return [];
  }
}

export function sessionKey(session) {
  if (!session) return "";
  return session.sessionId || [
    session.paperId || "paper",
    session.date || "date",
    session.startedAt || session.completedAt || "time",
  ].join("|");
}

/** Merge local and remote attempts without silently dropping offline work. */
export function mergeSessions(remote = [], local = []) {
  const merged = new Map();
  [...remote, ...local].forEach((session) => {
    const key = sessionKey(session);
    if (key) merged.set(key, session);
  });
  return [...merged.values()].sort((a, b) => {
    const aTime = a.completedAt || a.startedAt || a.date || "";
    const bTime = b.completedAt || b.startedAt || b.date || "";
    return String(aTime).localeCompare(String(bTime));
  });
}

export function getActivePlan(profile, now = Date.now()) {
  const expiresAt = getPlanExpiresAt(profile);
  return expiresAt && expiresAt > now ? profile.plan : "free";
}

export function getPlanExpiresAt(profile) {
  if (!profile || !["pro", "annual"].includes(profile.plan)) return null;
  const asMillis = (value) => typeof value?.toMillis === "function" ? value.toMillis() : Number(value);
  const updatedAt = asMillis(profile.planUpdatedAt);
  const storedExpiry = asMillis(profile.planExpiresAt);
  const fallbackExpiry = Number.isFinite(updatedAt)
    ? updatedAt + (profile.plan === "annual" ? 365 : 30) * 86400000
    : 0;
  return storedExpiry || fallbackExpiry || null;
}

// ─── Date / Streak Utilities ───────────────────────────────────────────────────
// ─── App / Marketing Domain Helpers ───────────────────────────────────────────
// Industry-level split: marketing site at the root domain, the app at app.*
export const MARKETING_HOST = "eamcetpro.tech";
export const APP_HOST = "app.eamcetpro.tech";
export const IS_LOCAL_DEV =
  typeof window !== "undefined" &&
  (/localhost|127\.0\.0\.1/.test(window.location.hostname) || window.location.hostname === "");

export function isAppHost() {
  if (IS_LOCAL_DEV) return true; // dev serves both on localhost
  return window.location.hostname === APP_HOST;
}

// Navigate without a full reload in dev / same-host SPA context.
function spaNavigate(target) {
  try {
    window.history.pushState({}, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
  } catch (_) {
    window.location.assign(target);
  }
}

// Navigate to a path inside the app, crossing to the app subdomain in production.
export function goToApp(path = "/dashboard") {
  const target = path.startsWith("/") ? path : `/${path}`;
  if (IS_LOCAL_DEV) {
    spaNavigate(target);
  } else if (isAppHost()) {
    spaNavigate(target);
  } else {
    window.location.assign(`https://${APP_HOST}${target}`);
  }
}

// Navigate to a path on the marketing site.
export function appUrl(path = "/") {
  const target = path.startsWith("/") ? path : `/${path}`;
  if (IS_LOCAL_DEV || isAppHost()) return target;
  return `https://${APP_HOST}${target}`;
}

export function marketingUrl(path = "/") {
  const target = path.startsWith("/") ? path : `/${path}`;
  if (IS_LOCAL_DEV) return target;
  return `https://${MARKETING_HOST}${target}`;
}

export function goToMarketing(path = "/") {
  const target = path.startsWith("/") ? path : `/${path}`;
  if (IS_LOCAL_DEV) {
    spaNavigate(target);
  } else {
    window.location.assign(`https://${MARKETING_HOST}${target}`);
  }
}

export function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

export function calcStreak(sessions) {
  if (!sessions || sessions.length === 0) return 0;
  const dates = [...new Set(sessions.map((s) => s.date))].sort().reverse();
  let streak = 0;
  let curr = new Date();
  curr.setHours(0, 0, 0, 0);
  for (const d of dates) {
    const dDate = new Date(d);
    const diff = Math.round((curr - dDate) / 86400000);
    if (diff <= 1) {
      streak++;
      curr = dDate;
    } else break;
  }
  return streak;
}

export function calcAccuracy(sessions) {
  if (!sessions?.length) return 0;
  const total = sessions.reduce((a, s) => a + (s.total || 0), 0);
  const correct = sessions.reduce((a, s) => a + (s.correct || 0), 0);
  return total ? Math.round((correct / total) * 100) : 0;
}
