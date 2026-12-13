export const PLANS = {
  pro: { amount: 99, durationDays: 30 },
  annual: { amount: 699, durationDays: 365 },
};

export const COUPONS = {
  EAMCET30: { type: "percent", value: 30 },
  FIRST50: { type: "percent", value: 50 },
  STUDENT99: { type: "flat", value: 100 },
  CRACK2025: { type: "percent", value: 25 },
  AKSHARA100: { type: "percent", value: 100 },
};

export function calculateAmount(plan, rawCoupon) {
  const selected = PLANS[plan];
  if (!selected) {
    const error = new Error("Invalid plan");
    error.statusCode = 400;
    throw error;
  }
  const coupon = rawCoupon ? COUPONS[String(rawCoupon).trim().toUpperCase()] : null;
  if (rawCoupon && !coupon) {
    const error = new Error("Invalid coupon code");
    error.statusCode = 400;
    throw error;
  }

  let amount = selected.amount;
  if (coupon?.type === "percent") amount = Math.round(amount * (1 - coupon.value / 100));
  if (coupon?.type === "flat") amount -= coupon.value;
  return {
    amount: Math.max(0, amount),
    couponCode: coupon ? String(rawCoupon).trim().toUpperCase() : null,
  };
}
