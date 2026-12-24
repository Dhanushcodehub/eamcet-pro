// ============================================================
//  engagementTracker — privacy-safe, device-level engagement
//  scoring & strict exam/route blocking for the Feedback Popup.
//  • Zero raw IP tracking in the browser (avoids shared campus/
//    Jio/Airtel CGNAT collisions).
//  • Coordinates with Firestore user flags & server-side hashed
//    IP rate limiting in /api/feedback.
// ============================================================

const STORAGE_KEY = "eamcet_engagement_v1";
const SESSION_FLAG = "eamcet_fb_session_counted";
const SESSION_SHOWN_FLAG = "eamcet_fb_session_shown";

// Routes where the feedback / review popup must NEVER appear.
export const BLOCKED_PREFIXES = [
  "/exam",
  "/analysis",
  "/login",
  "/signup",
  "/verify",
  "/bridge",
  "/logout",
  "/onboarding",
  "/admin",
  "/pricing",
];

const DEFAULT_STATE = {
  sessions: 0,
  visitDays: [],
  activeSeconds: 0,
  actions: 0,
  mocksCompleted: 0,
  lastPromptAt: 0,
  lastSubmittedAt: 0,
  cooldownUntil: 0,
  hasReviewed: false,
  dismissCount: 0,
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function readEngagement() {
  if (typeof window === "undefined") return { ...DEFAULT_STATE };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!raw || typeof raw !== "object") return { ...DEFAULT_STATE };
    return {
      ...DEFAULT_STATE,
      ...raw,
      visitDays: Array.isArray(raw.visitDays) ? raw.visitDays.slice(-30) : [],
    };
  } catch (_) {
    return { ...DEFAULT_STATE };
  }
}

function writeEngagement(state) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

export function isFeedbackBlockedPath(pathname = "") {
  const path = String(pathname || "").toLowerCase();
  if (!path || path === "/") return true; // Keep marketing hero clean
  return BLOCKED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function recordSessionVisit() {
  if (typeof window === "undefined") return readEngagement();
  const state = readEngagement();
  const today = todayKey();
  let changed = false;

  try {
    if (!sessionStorage.getItem(SESSION_FLAG)) {
      sessionStorage.setItem(SESSION_FLAG, "1");
      state.sessions = (Number(state.sessions) || 0) + 1;
      changed = true;
    }
  } catch (_) {}

  if (!state.visitDays.includes(today)) {
    state.visitDays = [...state.visitDays, today].slice(-30);
    changed = true;
  }

  if (changed) writeEngagement(state);
  return state;
}

export function addActiveSeconds(seconds = 5) {
  if (typeof window === "undefined") return readEngagement();
  const inc = Math.max(0, Math.min(60, Number(seconds) || 0));
  if (!inc) return readEngagement();
  const state = readEngagement();
  state.activeSeconds = Math.min(86400, (Number(state.activeSeconds) || 0) + inc);
  writeEngagement(state);
  return state;
}

export function recordEngagementAction(kind = "action") {
  if (typeof window === "undefined") return readEngagement();
  const state = readEngagement();
  state.actions = (Number(state.actions) || 0) + 1;
  if (kind === "exam_completed") {
    state.mocksCompleted = (Number(state.mocksCompleted) || 0) + 1;
  }
  writeEngagement(state);
  return state;
}

export function wasShownThisSession() {
  if (typeof window === "undefined") return true;
  try {
    return sessionStorage.getItem(SESSION_SHOWN_FLAG) === "1";
  } catch (_) {
    return false;
  }
}

export function markFeedbackShown() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_SHOWN_FLAG, "1");
  } catch (_) {}
  const state = readEngagement();
  state.lastPromptAt = Date.now();
  writeEngagement(state);
}

export function markFeedbackDismissed(cooldownDays = 7) {
  const days = Math.max(1, Number(cooldownDays) || 7);
  const state = readEngagement();
  state.lastPromptAt = Date.now();
  state.dismissCount = (Number(state.dismissCount) || 0) + 1;
  state.cooldownUntil = Date.now() + days * 24 * 60 * 60 * 1000;
  writeEngagement(state);
  try { sessionStorage.setItem(SESSION_SHOWN_FLAG, "1"); } catch (_) {}
}

export function markFeedbackSubmitted({ type = "problem", rating = 0 } = {}) {
  const now = Date.now();
  const isHappyReview = type === "review" && Number(rating) >= 4;
  const cooldownDays = isHappyReview ? 60 : 14;
  const state = readEngagement();
  state.lastSubmittedAt = now;
  state.lastPromptAt = now;
  state.cooldownUntil = now + cooldownDays * 24 * 60 * 60 * 1000;
  if (isHappyReview) state.hasReviewed = true;
  writeEngagement(state);
  try { sessionStorage.setItem(SESSION_SHOWN_FLAG, "1"); } catch (_) {}
}

export function isEligibleForFeedback(pathname, { settings = {}, sessionsCount = 0 } = {}) {
  if (typeof window === "undefined") return false;
  if (settings?.feedbackEnabled === false) return false;
  if (isFeedbackBlockedPath(pathname)) return false;
  if (wasShownThisSession()) return false;

  // Never stack on top of the PWA install banner or any open modal.
  if (document.querySelector('[aria-label="Install EAMCET Pro App"]')) return false;
  if (document.querySelector('[role="dialog"][aria-modal="true"]')) return false;

  const state = readEngagement();
  const now = Date.now();
  if (state.cooldownUntil && now < state.cooldownUntil) return false;
  if (state.lastPromptAt && now - state.lastPromptAt < 24 * 60 * 60 * 1000) return false;

  const minSessions = Math.max(1, Number(settings?.feedbackMinSessions) || 3);
  const minActiveSeconds = Math.max(30, Number(settings?.feedbackMinActiveSeconds) || 180);

  const returningVisitor =
    (Number(state.sessions) || 0) >= minSessions ||
    (Array.isArray(state.visitDays) ? state.visitDays.length : 0) >= 2;
  const timeEngaged = (Number(state.activeSeconds) || 0) >= minActiveSeconds;
  const actionEngaged =
    (Number(state.mocksCompleted) || 0) >= 1 ||
    (Number(sessionsCount) || 0) >= 1 ||
    (Number(state.actions) || 0) >= 4;

  return returningVisitor || timeEngaged || actionEngaged;
}
