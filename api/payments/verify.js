import crypto from "node:crypto";
import { entitlementForPlan, getAdminServices, onlyPost, requireUser, sendError } from "../_firebaseAdmin.js";

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  try {
    const decoded = await requireUser(req, { requireVerifiedEmail: true });
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
    if (!orderId || !paymentId || !signature) {
      const error = new Error("Incomplete payment response");
      error.statusCode = 400;
      throw error;
    }

    const { db } = getAdminServices();
    const orderRef = db.collection("paymentOrders").doc(orderId);
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists || orderSnap.data().uid !== decoded.uid) {
      const error = new Error("Payment order does not belong to this account");
      error.statusCode = 403;
      throw error;
    }
    const order = orderSnap.data();
    if (order.status === "verified") {
      if (order.paymentId !== paymentId) {
        const error = new Error("This payment order has already been verified");
        error.statusCode = 409;
        throw error;
      }
      return res.status(200).json({ ok: true, entitlement: order.entitlement, paymentId: order.paymentId });
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      const error = new Error("Razorpay server credentials missing");
      error.publicCode = "RAZORPAY_ENV_MISSING";
      error.publicMessage = "Missing Razorpay server credentials on Vercel";
      throw error;
    }

    const expected = crypto.createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    if (!/^[a-f0-9]{64}$/i.test(signature) || expected.length !== signature.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
      const error = new Error("Payment signature verification failed");
      error.statusCode = 400;
      throw error;
    }

    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      },
    });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.order_id !== orderId || payment.amount !== order.amount || payment.currency !== order.currency || payment.status !== "captured") {
      const error = new Error("Payment has not been captured or does not match the order");
      error.statusCode = 409;
      throw error;
    }

    const entitlement = await db.runTransaction(async (transaction) => {
      const freshOrderSnap = await transaction.get(orderRef);
      const freshOrder = freshOrderSnap.data();
      if (freshOrder.status === "verified") {
        if (freshOrder.paymentId !== paymentId) {
          const error = new Error("This payment order has already been verified");
          error.statusCode = 409;
          throw error;
        }
        return freshOrder.entitlement;
      }
      const userRef = db.collection("users").doc(decoded.uid);
      const userSnap = await transaction.get(userRef);
      const entitlementData = entitlementForPlan(order.plan, userSnap.exists ? userSnap.data() : {});
      const now = Date.now();
      transaction.set(userRef, {
        ...entitlementData,
        paymentProvider: "razorpay",
        paymentId,
        orderId,
        paymentAmount: payment.amount,
        paymentCurrency: payment.currency,
        paymentVerifiedAt: now,
        ...(order.couponCode ? { couponCode: order.couponCode } : {}),
      }, { merge: true });
      transaction.set(db.collection("payments").doc(paymentId), {
        paymentId,
        orderId,
        uid: decoded.uid,
        plan: order.plan,
        amount: payment.amount,
        currency: payment.currency,
        couponCode: order.couponCode || null,
        status: "captured",
        source: "verify",
        createdAt: now,
      }, { merge: true });
      transaction.update(orderRef, { status: "verified", paymentId, verifiedAt: now, entitlement: entitlementData });
      return entitlementData;
    });
    return res.status(200).json({ ok: true, paymentId, entitlement });
  } catch (error) {
    sendError(res, error);
  }
}
