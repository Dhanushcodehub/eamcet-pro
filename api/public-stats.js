import { getAdminServices } from "./_firebaseAdmin.js";

// ============================================================
//  GET /api/public-stats
//  Edge-cached public endpoint returning:
//   • Up to 6 approved public 4–5★ student reviews (NO email,
//     uid, or ipHash ever exposed).
//   • Honest aggregate review rating & counts.
//   • Live registered student count & attempts count.
// ============================================================

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Edge cache for 10 min, stale-while-revalidate for 1 hour.
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");

  try {
    const { db } = getAdminServices();

    // Fetch public-safe approved reviews (avoid leaking emails/UIDs/ipHashes).
    const fbSnap = await db.collection("feedback").get();
    const approvedReviews = [];
    let ratedCount = 0;
    let ratingSum = 0;

    fbSnap.forEach((doc) => {
      const d = doc.data() || {};
      if (d.type !== "review") return;
      const rating = Number(d.rating) || 0;
      if (rating >= 1 && rating <= 5 && d.status !== "Hidden") {
        ratedCount += 1;
        ratingSum += rating;
      }
      const isPubliclyApproved =
        d.status === "Approved" &&
        (Boolean(d.featured) || Boolean(d.allowPublic)) &&
        rating >= 4 &&
        typeof d.message === "string" &&
        d.message.trim().length >= 12;

      if (isPubliclyApproved) {
        approvedReviews.push({
          id: doc.id,
          name: (d.name || "Verified Student").trim().slice(0, 40),
          rating,
          message: d.message.trim().slice(0, 260),
          category: (d.category || "Verified Aspirant").slice(0, 40),
          featured: Boolean(d.featured),
          createdMs: Number(d.createdAt) || 0,
        });
      }
    });

    approvedReviews.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      return b.createdMs - a.createdMs;
    });

    let usersCount = 0;
    try {
      const countSnap = await db.collection("users").count().get();
      usersCount = Number(countSnap.data()?.count) || 0;
    } catch (_) {
      usersCount = 0;
    }

    let leaderboardPapers = 0;
    try {
      const lbSnap = await db.collection("leaderboard").select("papers").get();
      lbSnap.forEach((doc) => {
        leaderboardPapers += Number(doc.data()?.papers) || 0;
      });
    } catch (_) {
      leaderboardPapers = 0;
    }

    return res.status(200).json({
      reviews: approvedReviews.slice(0, 6).map(({ featured, createdMs, ...pub }) => pub),
      avgRating: ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : null,
      reviewCount: ratedCount,
      usersCount,
      totalAttempts: leaderboardPapers,
    });
  } catch (err) {
    console.warn("[public-stats] fallback:", err?.message || err);
    return res.status(200).json({
      reviews: [],
      avgRating: null,
      reviewCount: 0,
      usersCount: 0,
      totalAttempts: 0,
    });
  }
}
