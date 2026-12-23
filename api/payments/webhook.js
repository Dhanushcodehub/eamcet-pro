import crypto from "node:crypto";
import { entitlementForPlan, getAdminServices, sendError } from "../_firebaseAdmin.js";

export const config = { api: { bodyParser: false } };

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return Buffer.from(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const rawBody = await readRawBody(req);
    const signature = req.headers["x-razorpay-signature"] || "";
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return res.status(400).json({ error: "Invalid webhook signature" });
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return res.status(400).json({ error: "Invalid webhook signature" });

    const event = JSON.parse(rawBody.toString("utf8"));
    const payment = event.payload?.payment?.entity;
    if (event.event !== "payment.captured" || !payment?.order_id) return res.status(200).json({ received: true });

    const { db } = getAdminServices();
    const orderRef = db.collection("paymentOrders").doc(payment.order_id);
    const result = await db.runTransaction(async (transaction) => {
      const orderSnap = await transaction.get(orderRef);
      if (!orderSnap.exists) return "ignored";
      const order = orderSnap.data();
      if (order.status === "verified") return "already_verified";
      if (order.amount !== payment.amount || order.currency !== payment.currency) throw new Error("Webhook payment does not match order");
      const userRef = db.collection("users").doc(order.uid);
      const userSnap = await transaction.get(userRef);
      const entitlement = entitlementForPlan(order.plan, userSnap.exists ? userSnap.data() : {});
      const now = Date.now();
      transaction.set(userRef, {
        ...entitlement,
        paymentProvider: "razorpay",
        paymentId: payment.id,
        orderId: payment.order_id,
        paymentAmount: payment.amount,
        paymentCurrency: payment.currency,
        paymentVerifiedAt: now,
        ...(order.couponCode ? { couponCode: order.couponCode } : {}),
      }, { merge: true });
      transaction.set(db.collection("payments").doc(payment.id), {
        paymentId: payment.id,
        orderId: payment.order_id,
        uid: order.uid,
        plan: order.plan,
        amount: payment.amount,
        currency: payment.currency,
        couponCode: order.couponCode || null,
        status: "captured",
        source: "webhook",
        createdAt: now,
      }, { merge: true });
      transaction.update(orderRef, { status: "verified", paymentId: payment.id, verifiedAt: now, entitlement });
      return "verified";
    });
    return res.status(200).json({ received: true, result });
  } catch (error) {
    sendError(res, error);
  }
}
