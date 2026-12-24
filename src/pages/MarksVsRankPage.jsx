import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import SEO from "../components/SEO.jsx";
import MarketingChrome from "../components/MarketingChrome.jsx";
import { SCORE_BANDS } from "../lib/collegeSlug.js";
import { buildShareUrl, shareNativeOrWhatsApp } from "../lib/share.js";
import { ArrowRight, Share2, Sparkles, Building2 } from "lucide-react";

const MVR_FAQS = [
  {
    q: "What rank can I get with 100 marks in TG EAPCET 2027?",
    a: "Historically, scoring 100 to 104 out of 160 in TG EAPCET / TS EAMCET lands roughly around rank 8,500 to 11,200 (varies slightly by shift normalization and competition).",
  },
  {
    q: "How many marks are needed for JNTUH Hyderabad CSE?",
    a: "For OC General (OU region), JNTUH Hyderabad CSE typically closes under rank ~750–1,000, which corresponds to roughly 135+ marks out of 160.",
  },
  {
    q: "Is there negative marking in TG EAPCET or AP EAPCET?",
    a: "No. Both TG EAPCET and AP EAPCET have 160 multiple-choice questions (80 Maths, 40 Physics, 40 Chemistry) with +1 mark for every correct answer and zero negative marking.",
  },
  {
    q: "Does Inter (IPE) weightage count in TG EAPCET 2027?",
    a: "In recent cycles Telangana removed the 25% IPE weightage so ranks are calculated purely from the 160-mark entrance exam score (normalized across shifts). Always verify the latest official TGCHE notification.",
  },
];

export default function MarksVsRankPage() {
  const [score, setScore] = useState(112);

  const match = useMemo(() => {
    return SCORE_BANDS.find((b) => score >= b.min && score <= b.max) || SCORE_BANDS[SCORE_BANDS.length - 1];
  }, [score]);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Marks vs Rank Guide", path: "/marks-vs-rank" },
  ];

  const handleShare = () => {
    const url = buildShareUrl("/marks-vs-rank", null, { utmSource: "whatsapp_mvr" });
    shareNativeOrWhatsApp({
      title: "TG EAPCET Marks vs Rank 2027",
      text: `📊 With ${score}/160 in TG EAPCET, estimated rank is ${match.rank} (${match.tier}). Check the full Marks vs Rank table:`,
      url,
    });
  };

  return (
    <MarketingChrome breadcrumbs={breadcrumbs}>
      <SEO
        title="TG EAPCET 2027 Marks vs Rank Calculator & Table (TS EAMCET)"
        description="Interactive TG EAPCET / TS EAMCET 2027 Marks vs Rank estimator (0–160 marks) with complete 25-band lookup table and target engineering college tiers."
        path="/marks-vs-rank"
        breadcrumbs={breadcrumbs}
        faq={MVR_FAQS}
      />

      <div style={{ textAlign: "center", maxWidth: 760, margin: "0 auto 30px" }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.28)",
          color: "#c8f751", borderRadius: 99, padding: "5px 12px",
          fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 14,
        }}>
          <Sparkles size={13} /> TG EAPCET / TS EAMCET 2026 &amp; 2027
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4.6vw, 48px)", fontWeight: 800, letterSpacing: "-0.03em", margin: "0 0 12px", lineHeight: 1.08 }}>
          Marks vs Rank <span style={{ color: "#c8f751" }}>Calculator &amp; Table</span>
        </h1>
        <p style={{ color: "#a3a3a3", fontSize: 15.5, lineHeight: 1.65, margin: 0 }}>
          Drag the slider to convert your mock score (out of 160) into an expected state rank and likely engineering college tier.
        </p>
      </div>

      {/* Interactive Calculator */}
      <section className="mc-card" style={{ maxWidth: 820, margin: "0 auto 28px", borderColor: "rgba(200,247,81,0.28)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 12 }}>
          <label htmlFor="mvr-slider" style={{ fontWeight: 700, color: "#d4d4d4", fontSize: 14 }}>Your Expected Score</label>
          <span className="mc-mono" style={{ fontSize: 32, fontWeight: 800, color: "#c8f751" }}>
            {score} <span style={{ fontSize: 14, color: "#8c8c8c" }}>/ 160</span>
          </span>
        </div>
        <input
          id="mvr-slider"
          type="range"
          min="20"
          max="160"
          value={score}
          onChange={(e) => setScore(Number(e.target.value))}
          style={{ width: "100%", accentColor: "#c8f751", cursor: "pointer", height: 10, marginBottom: 20 }}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 18 }}>
          <div style={{ background: "#191919", border: "1px solid #282828", borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#a3a3a3", marginBottom: 4 }}>Estimated Rank</div>
            <div className="mc-mono" style={{ fontSize: 26, fontWeight: 800, color: "#f4f4f4" }}>{match.rank}</div>
          </div>
          <div style={{ background: "#191919", border: "1px solid #282828", borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#a3a3a3", marginBottom: 4 }}>Likely College Tier</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#7dd3fc", lineHeight: 1.35 }}>{match.tier}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link to="/predictor" className="mc-btn-lime">
            Predict Exact Colleges &amp; PDF <ArrowRight size={15} />
          </Link>
          <button type="button" onClick={handleShare} className="mc-btn-ghost" style={{ color: "#4ade80", borderColor: "rgba(74,222,128,0.4)" }}>
            <Share2 size={15} /> Share on WhatsApp
          </button>
          <Link to="/colleges" className="mc-btn-ghost">
            <Building2 size={15} /> Browse 177 Colleges
          </Link>
        </div>
      </section>

      {/* Complete 25-Band Table */}
      <section className="mc-card" style={{ marginBottom: 28 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 22, fontWeight: 800 }}>Complete TG EAPCET Marks vs Rank Table</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520, fontSize: 14 }}>
            <thead>
              <tr style={{ background: "#1b1b1b", color: "#a3a3a3", textAlign: "left" }}>
                <th style={{ padding: "12px 14px", borderBottom: "1px solid #2a2a2a" }}>Marks (out of 160)</th>
                <th style={{ padding: "12px 14px", borderBottom: "1px solid #2a2a2a" }}>Expected Rank Range</th>
                <th style={{ padding: "12px 14px", borderBottom: "1px solid #2a2a2a" }}>Typical College Tier (OC)</th>
              </tr>
            </thead>
            <tbody>
              {SCORE_BANDS.map((band) => {
                const active = score >= band.min && score <= band.max;
                return (
                  <tr
                    key={band.score}
                    onClick={() => setScore(Math.round((band.min + band.max) / 2))}
                    style={{
                      cursor: "pointer",
                      background: active ? "rgba(200,247,81,0.1)" : "transparent",
                      borderBottom: "1px solid #222",
                    }}
                  >
                    <td className="mc-mono" style={{ padding: "11px 14px", fontWeight: 700, color: active ? "#c8f751" : "#f4f4f4" }}>{band.score}</td>
                    <td className="mc-mono" style={{ padding: "11px 14px", fontWeight: 700, color: active ? "#c8f751" : "#e5e5e5" }}>{band.rank}</td>
                    <td style={{ padding: "11px 14px", color: "#b5b5b5" }}>{band.tier}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: 12, color: "#9a9a9a" }}>
          * Estimates are based on historical TS EAMCET / TG EAPCET trends. Actual normalized ranks depend on shift difficulty and total candidates.
        </p>
      </section>

      {/* FAQ */}
      <section className="mc-card">
        <h2 style={{ margin: "0 0 14px", fontSize: 22, fontWeight: 800 }}>Marks vs Rank FAQs</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {MVR_FAQS.map((f) => (
            <div key={f.q} style={{ background: "#191919", border: "1px solid #262626", borderRadius: 12, padding: 16 }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#f4f4f4" }}>{f.q}</h3>
              <p style={{ margin: 0, color: "#a3a3a3", fontSize: 13.5, lineHeight: 1.6 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingChrome>
  );
}
