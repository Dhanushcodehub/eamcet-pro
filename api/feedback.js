import crypto from "crypto";
import { getAdminServices, onlyPost, badRequest, sendError } from "./_firebaseAdmin.js";

const VALID_TYPES = new Set(["review", "problem"]);
const MAX_PER_WINDOW = 6;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return req.socket?.remoteAddress || "unknown";
}

function hashIpDaily(ip) {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.FEEDBACK_IP_SALT || process.env.VERCEL_PROJECT_ID || "eamcetpro-fb";
  return crypto.createHash("sha256").update(`${day}:${salt}:${ip}`).digest("hex").slice(0, 32);
}

function cleanText(val, max) {
  return String(val || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const type = VALID_TYPES.has(body.type) ? body.type : "problem";
    const rating = Math.round(Number(body.rating) || 0);
    const category = cleanText(body.category, 60);
    const message = cleanText(body.message, 2000);
    const name = cleanText(body.name, 100);
    const email = cleanText(body.email, 160);
    const pagePath = cleanText(body.pagePath, 160);
    const device = cleanText(body.device, 80);
    const plan = cleanText(body.plan || "free", 24);
    const allowPublic = type === "review" && Boolean(body.allowPublic);

    if (rating < 0 || rating > 5) throw badRequest("Invalid rating value.");
    if (type === "review" && rating < 1) throw badRequest("Please select a star rating.");
    if (!message && type === "problem") throw badRequest("Please describe the problem you faced.");
    if (type === "review" && message.length === 0 && rating === 0) {
      throw badRequest("Please add a rating or short review.");
    }

    const { auth, db } = getAdminServices();

    // Optional Firebase Auth verification — never required so engaged guests can report bugs too.
    let uid = "";
    let authEmail = "";
    let authName = "";
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      try {
        const decoded = await auth.verifyIdToken(authHeader.slice(7));
        uid = decoded.uid || "";
        authEmail = decoded.email || "";
        authName = decoded.name || "";
      } catch (_) {}
    }

    // Daily-salted hashed IP rate-limit (raw IP is NEVER persisted).
    const ipHash = hashIpDaily(getClientIp(req));
    const rateRef = db.collection("feedbackRateLimits").doc(ipHash);
    const now = Date.now();
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(rateRef);
      const data = snap.exists ? snap.data() || {} : {};
      const windowStart = Number(data.windowStart) || 0;
      const count = now - windowStart > WINDOW_MS ? 0 : (Number(data.count) || 0);
      if (count >= MAX_PER_WINDOW) {
        const err = new Error("Too many submissions. Please try again in a little while.");
        err.statusCode = 429;
        throw err;
      }
      tx.set(rateRef, {
        count: count + 1,
        windowStart: count === 0 ? now : windowStart,
        updatedAt: now,
      });
    });

    const id = `fb_${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    const record = {
      type,
      rating,
      category: category || (type === "review" ? "Student Review" : "General Issue"),
      message,
      name: name || authName || "",
      email: email || authEmail || "",
      uid,
      plan,
      pagePath,
      device,
      allowPublic,
      featured: false,
      status: "New",
      replyNote: "",
      ipHash,
      createdAt: now,
    };

    await db.collection("feedback").doc(id).set(record);

    // Sync lightweight prompt state on signed-in user profile (non-blocking).
    if (uid) {
      db.collection("users").doc(uid).set(
        {
          lastFeedbackAt: now,
          ...(type === "review" && rating >= 4 ? { hasReviewed: true } : {}),
        },
        { merge: true }
      ).catch(() => {});
    }

    return res.status(200).json({ ok: true, id, type, rating });
  } catch (error) {
    return sendError(res, error);
  }
}
