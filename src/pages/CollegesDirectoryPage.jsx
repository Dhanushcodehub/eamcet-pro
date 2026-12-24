import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../components/SEO.jsx";
import MarketingChrome from "../components/MarketingChrome.jsx";
import { COLLEGES } from "../data/predictorData.js";
import { buildIndexedColleges, summarizeCollegeCutoffs } from "../lib/collegeSlug.js";
import { Search, MapPin, Building2, ArrowRight } from "lucide-react";

const INDEXED_COLLEGES = buildIndexedColleges(COLLEGES).map((c) => {
  const { bestOverall, rows } = summarizeCollegeCutoffs(c);
  return {
    slug: c.slug,
    displayName: c.displayName,
    placeTitle: c.placeTitle,
    type: c.type || "Private",
    bestOverall,
    branchCount: rows.length,
  };
}).sort((a, b) => (a.bestOverall || 999999) - (b.bestOverall || 999999));

export default function CollegesDirectoryPage() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDEXED_COLLEGES.filter((c) => {
      if (typeFilter !== "ALL" && c.type !== typeFilter) return false;
      if (!q) return true;
      return c.displayName.toLowerCase().includes(q) || c.placeTitle.toLowerCase().includes(q);
    });
  }, [query, typeFilter]);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "TG EAPCET College Cutoffs", path: "/colleges" },
  ];

  return (
    <MarketingChrome breadcrumbs={breadcrumbs}>
      <SEO
        title="TG EAPCET 2024 Closing Cutoffs — All 177 Telangana Engineering Colleges"
        description="Browse official branch-wise closing ranks (OC, EWS, BC, SC, ST) for all 177 Telangana engineering colleges including JNTUH, OU, CBIT, VNR VJIET, Vasavi, GRIET & CVR."
        path="/colleges"
        breadcrumbs={breadcrumbs}
      />

      <div style={{ maxWidth: 820, marginBottom: 24 }}>
        <h1 style={{ fontSize: "clamp(26px, 4.4vw, 44px)", fontWeight: 800, margin: "0 0 10px", letterSpacing: "-0.03em", lineHeight: 1.08 }}>
          All <span style={{ color: "#c8f751" }}>177 TG EAPCET</span> College Cutoffs
        </h1>
        <p style={{ color: "#a3a3a3", fontSize: 15.5, lineHeight: 1.6, margin: 0 }}>
          Official 2024 branch-wise closing ranks sorted by top competitiveness. Click any college to view OC, EWS, BC-B, BC-D, SC &amp; ST cutoffs.
        </p>
      </div>

      {/* Filters */}
      <div className="mc-card" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginBottom: 22, padding: 16 }}>
        <div style={{ position: "relative", flex: "1 1 260px" }}>
          <Search size={16} color="#9a9a9a" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search college or city (e.g. JNTUH, CBIT, Warangal)..."
            aria-label="Search colleges"
            style={{
              width: "100%", padding: "11px 12px 11px 38px",
              background: "#0d0d0d", border: "1px solid #2b2b2b", borderRadius: 11,
              color: "#f4f4f4", fontSize: 14, outline: "none", fontFamily: "inherit",
            }}
          />
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["ALL", "Govt", "Private"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              style={{
                padding: "9px 14px", borderRadius: 10, cursor: "pointer",
                border: typeFilter === t ? "1px solid #c8f751" : "1px solid #2d2d2d",
                background: typeFilter === t ? "#c8f751" : "#191919",
                color: typeFilter === t ? "#0b0b0b" : "#d4d4d4",
                fontWeight: 800, fontSize: 13, fontFamily: "inherit",
              }}
            >
              {t === "ALL" ? `All (${INDEXED_COLLEGES.length})` : t}
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 12.5, color: "#9a9a9a", marginBottom: 14 }}>
        Showing <strong style={{ color: "#f4f4f4" }}>{filtered.length}</strong> colleges
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 14 }}>
        {filtered.map((c) => (
          <Link
            key={c.slug}
            to={`/colleges/${c.slug}`}
            style={{
              background: "#141414", border: "1px solid #262626", borderRadius: 16,
              padding: 18, textDecoration: "none", color: "#f4f4f4",
              display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12,
              transition: "border-color 0.16s, transform 0.16s",
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                <span style={{
                  fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.7,
                  padding: "3px 8px", borderRadius: 99,
                  background: c.type === "Govt" ? "rgba(200,247,81,0.12)" : "rgba(255,255,255,0.06)",
                  color: c.type === "Govt" ? "#c8f751" : "#cfcfcf",
                }}>
                  {c.type}
                </span>
                <span style={{ fontSize: 11.5, color: "#9a9a9a", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Building2 size={12} /> {c.branchCount} branches
                </span>
              </div>
              <h2 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 6px", lineHeight: 1.35, color: "#f4f4f4" }}>
                {c.displayName}
              </h2>
              <div style={{ fontSize: 12.5, color: "#9a9a9a", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <MapPin size={13} /> {c.placeTitle}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #222", paddingTop: 10 }}>
              <div>
                <div style={{ fontSize: 10.5, color: "#9a9a9a", textTransform: "uppercase", fontWeight: 700 }}>Top OC Closing</div>
                <div className="mc-mono" style={{ fontSize: 16, fontWeight: 800, color: "#c8f751" }}>
                  {c.bestOverall ? c.bestOverall.toLocaleString("en-IN") : "—"}
                </div>
              </div>
              <span style={{ color: "#c8f751", fontSize: 12.5, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                Cutoffs <ArrowRight size={13} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </MarketingChrome>
  );
}
