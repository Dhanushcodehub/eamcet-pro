import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function configError(publicCode, message) {
  const error = new Error(message);
  error.publicCode = publicCode;
  return error;
}

function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw configError("ENV_MISSING", "FIREBASE_SERVICE_ACCOUNT_JSON is not configured");
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw configError("ENV_INVALID_JSON", error.message);
  }

  const wasQuoted = typeof raw === "string" && /^\s*"[\s\S]*"\s*$/.test(raw);
  const account = {
    projectId: parsed.projectId || parsed.project_id,
    clientEmail: parsed.clientEmail || parsed.client_email,
    privateKey: (parsed.privateKey || parsed.private_key || "").replace(/\\n/g, "\n"),
  };
  if (!account.projectId || !account.clientEmail || !account.privateKey) {
    throw configError(wasQuoted ? "ENV_DOUBLE_ENCODED" : "ENV_INCOMPLETE", "Firebase service account is incomplete");
  }
  return account;
}

export function getAdminServices() {
  const app = getApps()[0];
  if (app) return { auth: getAuth(app), db: getFirestore(app) };
  try {
    const initialized = initializeApp({ credential: cert(getServiceAccount()) });
    return { auth: getAuth(initialized), db: getFirestore(initialized) };
  } catch (error) {
    if (!error.publicCode) error.publicCode = `SERVICE_ACCOUNT_${error.code || "INIT_FAILED"}`;
    throw error;
  }
}

export async function requireUser(req, { requireVerifiedEmail = false } = {}) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    const error = new Error("Authentication required");
    error.statusCode = 401;
    throw error;
  }

  const { auth } = getAdminServices();
  let decoded;
  try {
    decoded = await auth.verifyIdToken(token);
  } catch (error) {
    if (!error.publicCode) error.publicCode = `TOKEN_${error.code || "VERIFY_FAILED"}`;
    throw error;
  }
  if (requireVerifiedEmail && !decoded.email_verified) {
    const error = new Error("Please verify your email before starting a paid plan");
    error.statusCode = 403;
    throw error;
  }
  return decoded;
}

export function sendError(res, error) {
  const status = error.statusCode || (error.code === "auth/id-token-expired" ? 401 : 500);
  if (status >= 500) console.error("API error:", error);
  res.status(status).json({
    error: status >= 500 ? (error.publicMessage || "Server configuration error") : error.message,
    ...(status >= 500 && error.publicCode ? { code: error.publicCode } : {}),
  });
}

export function onlyPost(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return false;
  }
  return true;
}

export function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export function entitlementForPlan(plan, current = {}) {
  const now = Date.now();
  const duration = plan === "annual" ? 365 : 30;
  const currentExpiry = Number(current.planExpiresAt);
  const startsAt = current.plan && current.plan !== "free" && currentExpiry > now ? currentExpiry : now;
  const expiresAt = startsAt + duration * 86400000;
  return {
    plan,
    entitlementStatus: "active",
    planUpdatedAt: now,
    planExpiresAt: expiresAt,
  };
}

/** Extend a user's active Pro/Annual access by `days` without ever downgrading Annual to Pro. */
export function extendEntitlementByDays(current = {}, days = 7, now = Date.now()) {
  const safeDays = Math.max(0, Number(days) || 0);
  if (safeDays === 0) return null;
  const currentExpiry = Number(current.planExpiresAt);
  const isActivePaid = current.plan && current.plan !== "free" && currentExpiry > now;
  const startsAt = isActivePaid ? currentExpiry : now;
  const nextPlan = current.plan === "annual" && isActivePaid ? "annual" : "pro";
  return {
    plan: nextPlan,
    entitlementStatus: "active",
    planUpdatedAt: now,
    planExpiresAt: startsAt + safeDays * 86400000,
  };
}

export async function grantEntitlement(db, { uid, plan, payment = {}, couponCode = null, redemptionRef = null }) {
  const userRef = db.collection("users").doc(uid);
  const paymentId = payment.paymentId || null;

  return db.runTransaction(async (transaction) => {
    const userSnap = await transaction.get(userRef);
    const redemptionSnap = redemptionRef ? await transaction.get(redemptionRef) : null;
    if (redemptionSnap?.exists) {
      const error = new Error("This coupon has already been used on this account");
      error.statusCode = 409;
      throw error;
    }
    const current = userSnap.exists ? userSnap.data() : {};
    const entitlement = entitlementForPlan(plan, current);
    const update = {
      ...entitlement,
      ...(paymentId ? {
        paymentProvider: "razorpay",
        paymentId,
        orderId: payment.orderId,
        paymentAmount: payment.amount,
        paymentCurrency: payment.currency || "INR",
        paymentVerifiedAt: Date.now(),
      } : {}),
      ...(couponCode ? { couponCode } : {}),
    };
    transaction.set(userRef, update, { merge: true });
    if (redemptionRef) {
      transaction.create(redemptionRef, { uid, couponCode, redeemedAt: Date.now() });
    }
    return { ...update };
  });
}
