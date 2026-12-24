import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import SEO from "../components/SEO.jsx";
import MarketingChrome from "../components/MarketingChrome.jsx";
import { COLLEGES } from "../data/predictorData.js";
import { buildIndexedColleges, summarizeCollegeCutoffs } from "../lib/collegeSlug.js";
import { buildShareUrl, shareNativeOrWhatsApp } from "../lib/share.js";
import { MapPin, ArrowRight, Share2, ArrowLeft, Check } from "lucide-react";

const ALL_COLLEGES = buildIndexedColleges(COLLEGES).map((c) => {
  const summary = summarizeCollegeCutoffs(c);
  return { ...c, ...summary };
});

const BY_SLUG = new Map(ALL_COLLEGES.map((c) => [c.slug, c]));

const fmt = (n) => (typeof n === "number" && n > 0 ? n.toLocaleString("en-IN") : "—");

export default function CollegeDetailPage() {
  const { slug } = useParams();
  const college = BY_SLUG.get(slug);
  const [shareNote, setShareNote] = useState("");

  const nearby = useMemo(() => {
    if (!college) return [];
    const target = college.bestOverall || 50000;
    return ALL_COLLEGES
      .filter((c) => c.slug !== college.slug)
      .sort((a, b) => Math.abs((a.bestOverall || 999999) - target) - Math.abs((b.bestOverall || 999999) - target))
      .slice(0, 6);
  }, [college]);

  if (!college) {
    return (
      <MarketingChrome breadcrumbs={[{ name: "Home", path: "/" }, { name: "Colleges", path: "/colleges" }]}>
        <SEO title="College Not Found" description="Explore all 177 TG EAPCET engineering college cutoffs." path={`/colleges/${slug || ""}`} noindex />
        <div className="mc-card" style={{ textAlign: "center", padding: "48px 24px" }}>
          <h1 style={{ margin: "0 0 10px" }}>College not found</h1>
          <p style={{ color: "#a3a3a3", marginBottom: 22 }}>Browse all 177 Telangana engineering colleges and their official 2024 cutoffs.</p>
          <Link to="/colleges" className="mc-btn-lime">Browse All Colleges</Link>
        </div>
      </MarketingChrome>
    );
  }

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "College Cutoffs", path: "/colleges" },
    { name: college.displayName, path: `/colleges/${college.slug}` },
  ];

  const topBranch = college.rows[0];
  const faqs = [
    {
      q: `What is the cutoff rank for ${college.displayName} in TG EAPCET?`,
      a: topBranch
        ? `Based on official 2024 TG EAPCET counseling data, ${topBranch.label} closed around rank ${fmt(topBranch.ocBoys || topBranch.best)} for OC General at ${college.displayName} (${college.placeTitle}).`
        : `Check the branch-wise closing rank table above for ${college.displayName}.`,
    },
    {
      q: `How many branches are offered at ${college.displayName}?`,
      a: `${college.displayName} (${college.type}) has ${college.rows.length} engineering branches mapped in EAMCET Pro with official category-wise closing ranks.`,
    },
    {
      q: `How can I check my exact admission chance at ${college.displayName}?`,
      a: `Use the free EAMCET Pro College Predictor with your exact rank, reservation category (OC/EWS/BC/SC/ST), gender, and region (OU/UR) to see Safe, Good, and Stretch seat chances plus download a Top-50 PDF report.`,
    },
  ];

  const handleShare = async () => {
    const url = buildShareUrl(`/colleges/${college.slug}`, null, { utmSource: "whatsapp_college" });
    try {
      await navigator.clipboard?.writeText(url);
    } catch (_) {}
    const mode = await shareNativeOrWhatsApp({
      title: `${college.displayName} Cutoff Ranks`,
      text: `🎓 ${college.displayName} (${college.placeTitle}) — TG EAPCET Branch-Wise Cutoffs${topBranch ? `\nTop ${topBranch.code} Closing: ${fmt(topBranch.ocBoys || topBranch.best)}` : ""}`,
      url,
    });
    if (mode !== "cancelled") {
      setShareNote("Cutoff link copied!");
      window.setTimeout(() => setShareNote(""), 2600);
    }
  };

  return (
    <MarketingChrome breadcrumbs={breadcrumbs}>
      <SEO
        title={`${college.displayName} Cutoff Rank 2024–2027 (TG EAPCET)`}
        description={`Official branch-wise TG EAPCET / TS EAMCET closing ranks for ${college.displayName}, ${college.placeTitle} (${college.type}). Compare OC, EWS, BC-B, BC-D, SC & ST cutoffs across ${college.rows.length} branches.`}
        path={`/colleges/${college.slug}`}
        breadcrumbs={breadcrumbs}
        faq={faqs}
      />

      <section className="mc-card" style={{ marginBottom: 24, background: "linear-gradient(135deg, #171f0e 0%, #141414 70%)", borderColor: "rgba(200,247,81,0.28)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", padding: "4px 10px", borderRadius: 99, background: "rgba(200,247,81,0.12)", color: "#c8f751" }}>
            {college.type}
          </span>
          <span style={{ fontSize: 12, color: "#b5b5b5", display: "inline-flex", alignItems: "center", gap: 5 }}>
            <MapPin size={13} /> {college.placeTitle}, Telangana
          </span>
        </div>
        <h1 style={{ fontSize: "clamp(24px, 4vw, 38px)", fontWeight: 800, margin: "0 0 10px", lineHeight: 1.12, letterSpacing: "-0.02em" }}>
          {college.displayName} — Cutoff Ranks
        </h1>
        <p style={{ color: "#b5b5b5", fontSize: 14.5, lineHeight: 1.6, margin: "0 0 20px", maxWidth: 720 }}>
          Official 2024 TG EAPCET / TS EAMCET closing ranks across <strong style={{ color: "#f4f4f4" }}>{college.rows.length} branches</strong>.
          {college.bestOverall ? <> Most competitive OC closing rank: <strong className="mc-mono" style={{ color: "#c8f751" }}>{fmt(college.bestOverall)}</strong>.</> : null}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link to="/predictor" className="mc-btn-lime">
            Check My Seat Chance <ArrowRight size={15} />
          </Link>
          <button type="button" onClick={handleShare} className="mc-btn-ghost" style={{ color: "#4ade80", borderColor: "rgba(74,222,128,0.4)" }}>
            {shareNote ? <><Check size={15} /> {shareNote}</> : <><Share2 size={15} /> Share Cutoffs</>}
          </button>
          <Link to="/colleges" className="mc-btn-ghost">
            <ArrowLeft size={15} /> All Colleges
          </Link>
        </div>
      </section>

      <section className="mc-card" style={{ marginBottom: 24 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 800 }}>Branch-Wise Closing Ranks (2024 Official)</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680, fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "#1b1b1b", color: "#a3a3a3", textAlign: "left" }}>
                <th style={{ padding: "11px 12px", borderBottom: "1px solid #2b2b2b" }}>Branch</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>OC Boys</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>OC Girls</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>EWS</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>BC-B</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>BC-D</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>SC</th>
                <th style={{ padding: "11px 10px", borderBottom: "1px solid #2b2b2b" }}>ST</th>
              </tr>
            </thead>
            <tbody>
              {college.rows.map((r) => (
                <tr key={r.code} style={{ borderBottom: "1px solid #222" }}>
                  <td style={{ padding: "11px 12px" }}>
                    <div style={{ fontWeight: 700, color: "#f4f4f4" }}>{r.label}</div>
                    <div style={{ fontSize: 11.5, color: "#9a9a9a" }}>{r.code} · {r.categoriesCount} seat categories</div>
                  </td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#c8f751", fontWeight: 700 }}>{fmt(r.ocBoys)}</td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#e5e5e5" }}>{fmt(r.ocGirls)}</td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#e5e5e5" }}>{fmt(r.ews)}</td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#e5e5e5" }}>{fmt(r.bcB)}</td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#e5e5e5" }}>{fmt(r.bcD)}</td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#e5e5e5" }}>{fmt(r.sc)}</td>
                  <td className="mc-mono" style={{ padding: "11px 10px", color: "#e5e5e5" }}>{fmt(r.st)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: 12, color: "#9a9a9a" }}>
          * Shows OU-region (or UR fallback) closing ranks. For all 300+ exact sub-categories including Girls, PH, NCC, Sports &amp; CAP quotas, run the free <Link to="/predictor" style={{ color: "#c8f751" }}>College Predictor</Link>.
        </p>
      </section>

      <section className="mc-card" style={{ marginBottom: 24 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 800 }}>Similar Rank Range Colleges</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
          {nearby.map((n) => (
            <Link key={n.slug} to={`/colleges/${n.slug}`} style={{ background: "#191919", border: "1px solid #282828", borderRadius: 12, padding: 14, textDecoration: "none", color: "#f4f4f4" }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4, lineHeight: 1.35 }}>{n.displayName}</div>
              <div style={{ fontSize: 12, color: "#9a9a9a" }}>{n.placeTitle} · OC ~{fmt(n.bestOverall)}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mc-card">
        <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 800 }}>FAQs</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faqs.map((f) => (
            <div key={f.q} style={{ background: "#191919", border: "1px solid #262626", borderRadius: 12, padding: 14 }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 14.5, fontWeight: 700 }}>{f.q}</h3>
              <p style={{ margin: 0, color: "#a3a3a3", fontSize: 13.5, lineHeight: 1.6 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingChrome>
  );
}
