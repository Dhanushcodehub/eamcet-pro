import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured");
  }

  const parsed = JSON.parse(raw);
  return {
    projectId: parsed.projectId || parsed.project_id,
    clientEmail: parsed.clientEmail || parsed.client_email,
    privateKey: (parsed.privateKey || parsed.private_key || "").replace(/\\n/g, "\n"),
  };
}

export function getAdminServices() {
  const app = getApps()[0] || initializeApp({ credential: cert(getServiceAccount()) });
  return { auth: getAuth(app), db: getFirestore(app) };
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
  const decoded = await auth.verifyIdToken(token);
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
  res.status(status).json({ error: status >= 500 ? "Server configuration error" : error.message });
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
