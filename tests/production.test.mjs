import test from "node:test";
import assert from "node:assert/strict";
import { getActivePlan, getPlanExpiresAt } from "../src/lib/utils.js";
import { calculateAmount } from "../api/payments/_pricing.js";
import { entitlementForPlan } from "../api/_firebaseAdmin.js";
import { PAPER_SETS, QUESTION_BANK } from "../src/data/index.js";

test("an entitlement is active only before its persisted expiry", () => {
  const now = Date.now();
  const profile = { plan: "pro", planUpdatedAt: now - 1000, planExpiresAt: now + 60_000 };
  assert.equal(getActivePlan(profile, now), "pro");
  assert.equal(getActivePlan(profile, now + 60_001), "free");
});

test("legacy paid profiles get a deterministic expiry fallback", () => {
  const updatedAt = Date.now() - 1000;
  const expiry = getPlanExpiresAt({ plan: "annual", planUpdatedAt: updatedAt });
  assert.equal(expiry, updatedAt + 365 * 86400000);
});

test("renewals extend from the current active expiry", () => {
  const now = Date.now();
  const currentExpiry = now + 10_000;
  const entitlement = entitlementForPlan("pro", { plan: "pro", planExpiresAt: currentExpiry });
  assert.equal(entitlement.plan, "pro");
  assert.equal(entitlement.entitlementStatus, "active");
  assert.ok(entitlement.planExpiresAt > currentExpiry);
});

test("server pricing applies coupons and rejects unknown coupons", () => {
  assert.deepEqual(calculateAmount("pro", "EAMCET30"), { amount: 69, couponCode: "EAMCET30" });
  assert.throws(() => calculateAmount("annual", "NOT_A_COUPON"), /Invalid coupon code/);
});

test("the imported 2026 engineering papers are complete and registered", () => {
  for (const id of ["2026_may11_s1_urdu", "2026_may9_s2"]) {
    const paper = PAPER_SETS.find((entry) => entry.id === id);
    const bank = QUESTION_BANK[id];
    assert.equal(paper?.available, true);
    assert.deepEqual(
      Object.fromEntries(Object.entries(bank).map(([subject, questions]) => [subject, questions.length])),
      { Mathematics: 80, Physics: 40, Chemistry: 40 },
    );
    assert.equal(Object.values(bank).flat().length, 160);
    assert.ok(Object.values(bank).flat().every((question) => question.options.length === 4 && question.ans >= 0 && question.ans < 4));
  }
});
