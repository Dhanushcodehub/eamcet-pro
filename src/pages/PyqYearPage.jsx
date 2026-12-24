import { useParams, Link } from "react-router-dom";
import SEO from "../components/SEO.jsx";
import MarketingChrome from "../components/MarketingChrome.jsx";
import { PAPER_SETS } from "../data/paperSets.js";
import { marketingUrl } from "../lib/utils.js";
import { BookOpen, Clock, ArrowRight, CheckCircle2, Smartphone } from "lucide-react";

const ALL_YEARS = [...new Set(PAPER_SETS.map((p) => String(p.year)))].sort((a, b) => Number(b) - Number(a));

export default function PyqYearPage() {
  const { year } = useParams();
  const safeYear = ALL_YEARS.includes(String(year)) ? String(year) : ALL_YEARS[0];
  const papers = PAPER_SETS.filter((p) => String(p.year) === safeYear && p.available);
  const examName = Number(safeYear) >= 2024 ? "TG EAPCET" : "TS EAMCET";

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "PYQ Papers", path: "/papers" },
    { name: `${examName} ${safeYear}`, path: `/pyq/${safeYear}` },
  ];

  const faqs = [
    {
      q: `How many ${examName} ${safeYear} shift papers are available on EAMCET Pro?`,
      a: `EAMCET Pro includes ${papers.length} full-length official ${examName} ${safeYear} engineering question papers with 160 questions each (Mathematics, Physics, Chemistry) in a real 180-minute CBT interface.`,
    },
    {
      q: `Are ${examName} ${safeYear} papers available offline on Android?`,
      a: `Yes. Download the EAMCET Pro Android app to attempt all 30 bundled 2020–2026 mock papers completely offline with instant scoring and solutions.`,
    },
  ];

  return (
    <MarketingChrome breadcrumbs={breadcrumbs}>
      <SEO
        title={`${examName} ${safeYear} Question Papers & Mock Tests (With Solutions)`}
        description={`Attempt ${papers.length} official ${examName} ${safeYear} engineering previous year question papers online in a real 160Q CBT exam simulator with instant accuracy analysis.`}
        path={`/pyq/${safeYear}`}
        breadcrumbs={breadcrumbs}
        faq={faqs}
      />

      <div style={{ maxWidth: 820, marginBottom: 24 }}>
        <h1 style={{ fontSize: "clamp(26px, 4.4vw, 44px)", fontWeight: 800, margin: "0 0 10px", letterSpacing: "-0.03em", lineHeight: 1.08 }}>
          {examName} <span style={{ color: "#c8f751" }}>{safeYear}</span> Question Papers
        </h1>
        <p style={{ color: "#a3a3a3", fontSize: 15.5, lineHeight: 1.6, margin: 0 }}>
          Practice {papers.length} official {safeYear} shift{papers.length === 1 ? "" : "s"} in an authentic 160-question, 3-hour CBT mock test interface with instant topic-wise analysis.
        </p>
      </div>

      {/* Year switcher */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 22 }}>
        {ALL_YEARS.map((y) => (
          <Link
            key={y}
            to={`/pyq/${y}`}
            style={{
              padding: "8px 15px", borderRadius: 10, textDecoration: "none", fontWeight: 800, fontSize: 13.5,
              border: y === safeYear ? "1px solid #c8f751" : "1px solid #2b2b2b",
              background: y === safeYear ? "#c8f751" : "#151515",
              color: y === safeYear ? "#0b0b0b" : "#d4d4d4",
            }}
          >
            {y}
          </Link>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14, marginBottom: 28 }}>
        {papers.map((paper) => (
          <div key={paper.id} className="mc-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
            <div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 800, padding: "3px 9px", borderRadius: 99, background: "rgba(200,247,81,0.12)", color: "#c8f751" }}>
                  {paper.shift || "Shift"}
                </span>
                {paper.language && (
                  <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: "rgba(125,211,252,0.12)", color: "#7dd3fc" }}>
                    {paper.language}
                  </span>
                )}
              </div>
              <h2 style={{ margin: "0 0 8px", fontSize: 16.5, fontWeight: 800, lineHeight: 1.35 }}>{paper.label}</h2>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12.5, color: "#a3a3a3" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><BookOpen size={13} /> {paper.questions} Questions</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Clock size={13} /> {paper.duration} mins</span>
              </div>
            </div>
            <Link to="/papers" className="mc-btn-lime" style={{ width: "100%" }}>
              Attempt Mock Test <ArrowRight size={15} />
            </Link>
          </div>
        ))}
      </div>

      <section className="mc-card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 18, marginBottom: 24, borderColor: "rgba(125,211,252,0.3)" }}>
        <div>
          <h2 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 800 }}>Want to practice {safeYear} papers offline?</h2>
          <p style={{ margin: 0, color: "#a3a3a3", fontSize: 14 }}>All 30 official 2020–2026 mock papers are bundled inside our free Android app.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/download" className="mc-btn-ghost" style={{ color: "#7dd3fc", borderColor: "rgba(125,211,252,0.4)" }}>
            <Smartphone size={15} /> Get Android App
          </Link>
          <a href={marketingUrl("/signup")} className="mc-btn-lime">Create Free Account →</a>
        </div>
      </section>

      <section className="mc-card">
        <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 800 }}>FAQs</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faqs.map((f) => (
            <div key={f.q} style={{ background: "#191919", border: "1px solid #262626", borderRadius: 12, padding: 14 }}>
              <div style={{ display: "flex", gap: 8, fontWeight: 700, marginBottom: 5 }}>
                <CheckCircle2 size={16} color="#c8f751" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{f.q}</span>
              </div>
              <p style={{ margin: "0 0 0 24px", color: "#a3a3a3", fontSize: 13.5, lineHeight: 1.6 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingChrome>
  );
}
