import crypto from "node:crypto";
import { getAdminServices, badRequest, onlyPost, requireUser, sendError } from "../_firebaseAdmin.js";

const HANDOFF_TTL_MS = 90_000;

function hashCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  try {
    const { action, code } = req.body || {};

    if (action === "create") {
      const decoded = await requireUser(req, { requireVerifiedEmail: true });
      const { db } = getAdminServices();
      const handoffCode = crypto.randomBytes(32).toString("base64url");
      await db.collection("authBridges").doc(hashCode(handoffCode)).set({
        uid: decoded.uid,
        createdAt: Date.now(),
        expiresAt: Date.now() + HANDOFF_TTL_MS,
      });
      return res.status(200).json({ code: handoffCode, expiresAt: Date.now() + HANDOFF_TTL_MS });
    }

    if (action === "exchange") {
      if (typeof code !== "string" || code.length < 32 || code.length > 128) {
        throw badRequest("Invalid sign-in handoff");
      }
      const { auth, db } = getAdminServices();
      const bridgeRef = db.collection("authBridges").doc(hashCode(code));
      const uid = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(bridgeRef);
        const data = snapshot.exists ? snapshot.data() : null;
        if (!data || Number(data.expiresAt) <= Date.now()) throw badRequest("This sign-in handoff has expired");
        transaction.delete(bridgeRef);
        return data.uid;
      });
      const customToken = await auth.createCustomToken(uid);
      return res.status(200).json({ customToken });
    }

    throw badRequest("Invalid bridge action");
  } catch (error) {
    sendError(res, error);
  }
}
