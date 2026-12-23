import {
  badRequest,
  extendEntitlementByDays,
  getAdminServices,
  onlyPost,
  requireUser,
  sendError,
} from "../_firebaseAdmin.js";

// Single source of truth for referral reward tiers (total cumulative Pro days earned).
export const REFERRAL_MILESTONES = [
  { referrals: 1, totalDays: 7, label: "1 Week Pro Free" },
  { referrals: 3, totalDays: 30, label: "1 Month Pro Free" },
  { referrals: 5, totalDays: 90, label: "3 Months Pro Free" },
  { referrals: 10, totalDays: 180, label: "6 Months Pro + Badge" },
];

export const REFEREE_BONUS_DAYS = 7;

export function makeReferralCode(uid) {
  return `EAMCET-${String(uid || "").slice(0, 8).toUpperCase()}`;
}

export function referralDaysForCount(count) {
  const c = Math.max(0, Number(count) || 0);
  let total = 0;
  for (const tier of REFERRAL_MILESTONES) {
    if (c >= tier.referrals) total = tier.totalDays;
  }
  return total;
}

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  try {
    const decoded = await requireUser(req, { requireVerifiedEmail: true });
    const rawCode = String(req.body?.code || "").trim().toUpperCase();
    if (!/^EAMCET-[A-Z0-9]{6,12}$/.test(rawCode)) {
      throw badRequest("Invalid referral code format.");
    }

    const myCode = makeReferralCode(decoded.uid);
    if (rawCode === myCode) {
      throw badRequest("You cannot use your own referral code.");
    }

    const { db } = getAdminServices();
    const claimRef = db.collection("referralClaims").doc(decoded.uid);
    const existingClaim = await claimRef.get();
    if (existingClaim.exists) {
      return res.status(200).json({ ok: true, alreadyClaimed: true, claim: existingClaim.data() });
    }

    // Resolve referrer by explicit referralCode field first, then by UID prefix match.
    let referrerDoc = null;
    const byField = await db.collection("users").where("referralCode", "==", rawCode).limit(1).get();
    if (!byField.empty) {
      referrerDoc = byField.docs[0];
    } else {
      const usersSnap = await db.collection("users").limit(500).get();
      referrerDoc = usersSnap.docs.find((d) => makeReferralCode(d.id) === rawCode) || null;
    }

    if (!referrerDoc) {
      throw badRequest("Referral code not found. Double-check the code with your friend.");
    }
    if (referrerDoc.id === decoded.uid) {
      throw badRequest("You cannot refer yourself.");
    }

    const result = await db.runTransaction(async (tx) => {
      const freshClaim = await tx.get(claimRef);
      if (freshClaim.exists) {
        return { alreadyClaimed: true, claim: freshClaim.data() };
      }

      const refereeRef = db.collection("users").doc(decoded.uid);
      const referrerRef = db.collection("users").doc(referrerDoc.id);
      const [refereeSnap, referrerSnap] = await Promise.all([tx.get(refereeRef), tx.get(referrerRef)]);

      const refereeData = refereeSnap.exists ? refereeSnap.data() : {};
      if (refereeData.referralCredited === true) {
        return { alreadyClaimed: true };
      }

      const referrerData = referrerSnap.exists ? referrerSnap.data() : {};
      const now = Date.now();
      const newCount = (Number(referrerData.referralCount) || 0) + 1;
      const prevAwarded = Number(referrerData.referralRewardDays) || 0;
      const targetAwarded = referralDaysForCount(newCount);
      const deltaDays = Math.max(0, targetAwarded - prevAwarded);

      // Referee receives +7 days welcome Pro; referrer receives exact milestone delta.
      const refereeEnt = extendEntitlementByDays(refereeData, REFEREE_BONUS_DAYS, now);
      const referrerEnt = deltaDays > 0 ? extendEntitlementByDays(referrerData, deltaDays, now) : null;

      tx.set(
        refereeRef,
        {
          referralCode: myCode,
          referredBy: rawCode,
          referrerUid: referrerDoc.id,
          referralCredited: true,
          referralCreditedAt: now,
          ...(refereeEnt || {}),
        },
        { merge: true }
      );

      tx.set(
        referrerRef,
        {
          referralCode: rawCode,
          referralCount: newCount,
          referralRewardDays: Math.max(prevAwarded, targetAwarded),
          ...(referrerEnt || {}),
        },
        { merge: true }
      );

      // Keep leaderboard referral field aligned cleanly.
      tx.set(db.collection("leaderboard").doc(decoded.uid), { referredBy: rawCode }, { merge: true });

      const claim = {
        refereeUid: decoded.uid,
        refereeName: refereeData.name || decoded.name || decoded.email?.split("@")[0] || "Student",
        refereeEmail: decoded.email || "",
        referrerUid: referrerDoc.id,
        referrerName: referrerData.name || referrerData.email?.split("@")[0] || "Referrer",
        referralCode: rawCode,
        refereeBonusDays: REFEREE_BONUS_DAYS,
        referrerDeltaDays: deltaDays,
        newReferrerCount: newCount,
        totalReferrerDays: Math.max(prevAwarded, targetAwarded),
        status: "verified",
        createdAt: now,
      };
      tx.set(claimRef, claim);
      return { alreadyClaimed: false, claim };
    });

    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}
