import { getAdminServices, grantEntitlement, onlyPost, requireUser, sendError } from "../_firebaseAdmin.js";
import { calculateAmount, PLANS } from "./_pricing.js";

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  try {
    const decoded = await requireUser(req, { requireVerifiedEmail: true });
    const { plan, coupon } = req.body || {};
    const pricing = calculateAmount(plan, coupon);
    const { db } = getAdminServices();

    if (pricing.amount === 0) {
      const redemptionRef = db.collection("couponRedemptions").doc(`${decoded.uid}_${pricing.couponCode}`);
      const entitlement = await grantEntitlement(db, {
        uid: decoded.uid,
        plan,
        couponCode: pricing.couponCode,
        redemptionRef,
      });
      return res.status(200).json({
        free: true,
        paymentId: `FREE-${pricing.couponCode}-${Date.now()}`,
        plan,
        entitlement,
      });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) throw new Error("Razorpay server credentials are not configured");

    const orderResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: pricing.amount * 100,
        currency: "INR",
        receipt: `eamcet_${decoded.uid.slice(0, 10)}_${Date.now()}`,
        notes: { uid: decoded.uid, plan, coupon: pricing.couponCode || "NONE" },
      }),
    });
    const order = await orderResponse.json();
    if (!orderResponse.ok) {
      const error = new Error(order.error?.description || "Unable to create payment order");
      error.statusCode = 502;
      throw error;
    }

    await db.collection("paymentOrders").doc(order.id).set({
      uid: decoded.uid,
      plan,
      amount: pricing.amount * 100,
      currency: "INR",
      couponCode: pricing.couponCode,
      status: "created",
      createdAt: Date.now(),
    });

    return res.status(200).json({
      orderId: order.id,
      keyId,
      amount: order.amount,
      currency: order.currency,
      plan,
      couponCode: pricing.couponCode,
      durationDays: PLANS[plan].durationDays,
    });
  } catch (error) {
    sendError(res, error);
  }
}
