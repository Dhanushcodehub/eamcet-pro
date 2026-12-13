import { useState, useMemo, useEffect, useRef } from "react";
import {
  COLLEGES, BRANCHES, CATEGORIES, CATEGORY_MULTIPLIERS,
  TOTAL_CANDIDATES, predictRank,
} from "../data/predictorData.js";
import {
  Target, GraduationCap, ChevronRight, ChevronLeft, CheckCircle,
  AlertCircle, Building2, MapPin, Award, TrendingDown, Info,
  ArrowLeft, SlidersHorizontal, Search, X, BookOpen, Download,
} from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 12;

const TYPE_COLORS = {
  "Govt":         { bg: "rgba(200,247,81,0.10)", color: "#c8f751", border: "rgba(200,247,81,0.30)" },
  "Central Govt": { bg: "rgba(200,247,81,0.10)", color: "#c8f751", border: "rgba(200,247,81,0.30)" },
  "Private-Aided":{ bg: "rgba(200,247,81,0.10)", color: "#c8f751", border: "rgba(200,247,81,0.30)" },
  "Private":      { bg: "#232323", color: "#c9c9c9", border: "#272727" },
  "Deemed":       { bg: "rgba(147,51,234,0.12)", color: "#d8b4fe", border: "rgba(147,51,234,0.40)" },
};

const CHANCE_STYLE = {
  Safe:     { bg: "rgba(200,247,81,0.10)", color: "#c8f751", border: "rgba(200,247,81,0.30)" },
  Good:     { bg: "rgba(125,211,252,0.10)", color: "#7dd3fc", border: "rgba(125,211,252,0.30)" },
  Moderate: { bg: "rgba(251,191,119,0.10)", color: "#fbbf77", border: "rgba(251,191,119,0.25)" },
  Low:      { bg: "rgba(251,146,60,0.10)", color: "#fb923c", border: "rgba(251,146,60,0.30)" },
  Stretch:  { bg: "rgba(240,135,135,0.10)", color: "#f08787", border: "rgba(240,135,135,0.30)" },
};

const BRANCH_LABELS = {
  CSM:  "CSE (AI & ML)",
  CSD:  "CSE (Data Science)",
  CSC:  "CSE (Cyber Security)",
  CIC:  "CSE (IoT)",
  CSBS: "CS & Business Systems",
  CSIT: "CS & Info Technology",
  AID:  "AI & Data Science",
  AIM:  "AI & Machine Learning",
  ECM:  "Electronics & Computer",
  EIE:  "Electronics & Instrumentation",
  IT:   "Information Technology",
  CHEM: "Chemical Engineering",
  MINE: "Mining Engineering",
  MET:  "Metallurgical Engineering",
  AERO: "Aeronautical Engineering",
  BT:   "Biotechnology",
  PHARM:"Pharmaceutical Engineering",
  FT:   "Food Technology",
  PET:  "Petroleum Technology",
  CIVIL:"Civil Engineering",
  MECH: "Mechanical Engineering",
  EEE:  "Electrical & Electronics",
  ECE:  "Electronics & Communication",
  CSE:  "Computer Science Engineering",
};

const CASTE_OPTIONS = [
  { value: "OC",     label: "OC (Open Category)" },
  { value: "EWS",    label: "EWS" },
  { value: "BC_A",   label: "BC-A" },
  { value: "BC_B",   label: "BC-B" },
  { value: "BC_C",   label: "BC-C" },
  { value: "BC_D",   label: "BC-D" },
  { value: "BC_E",   label: "BC-E" },
  { value: "SC_I",   label: "SC-I" },
  { value: "SC_II",  label: "SC-II" },
  { value: "SC_III", label: "SC-III" },
  { value: "ST",     label: "ST" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatRank(r) {
  if (r >= 100000) return `${(r / 100000).toFixed(1)}L`;
  if (r >= 1000)   return `${(r / 1000).toFixed(1)}K`;
  return String(r);
}

function Chip({ label, color, bg, border, size = "sm" }) {
  const sz = size === "xs" ? { fontSize: 9, padding: "1px 6px" } : { fontSize: 10, padding: "2px 8px" };
  return (
    <span style={{
      ...sz, fontWeight: 700, borderRadius: 20,
      background: bg, color, border: `1px solid ${border}`,
      display: "inline-block", lineHeight: 1.5,
    }}>
      {label}
    </span>
  );
}

function deriveSeatCategories(caste, region, gender, specials) {
  const cats = new Set();
  const isFemale = gender === "F";
  cats.add(`${caste}_GEN_${region}`);
  if (isFemale) cats.add(`${caste}_GIRLS_${region}`);
  if (specials.includes("PHO")) {
    for (const t of ["PHO", "PHA", "PHH", "PHM", "PHV"]) {
      cats.add(`${caste}_${t}_GEN_${region}`);
      if (isFemale) cats.add(`${caste}_${t}_GIRLS_${region}`);
    }
  }
  if (specials.includes("NCC")) {
    cats.add(`${caste}_NCC_GEN_${region}__PREFIX__`);
    if (isFemale) cats.add(`${caste}_NCC_GIRLS_${region}__PREFIX__`);
  }
  if (specials.includes("SG")) {
    cats.add(`${caste}_SG_GEN_${region}__PREFIX__`);
    if (isFemale) cats.add(`${caste}_SG_GIRLS_${region}__PREFIX__`);
  }
  if (specials.includes("CAP")) {
    cats.add(`${caste}_CAP_GEN_${region}__PREFIX__`);
    if (isFemale) cats.add(`${caste}_CAP_GIRLS_${region}__PREFIX__`);
  }
  return [...cats];
}

function seatCatMatches(dataCat, queryCat) {
  if (queryCat.endsWith("__PREFIX__")) {
    const prefix = queryCat.replace("__PREFIX__", "");
    return dataCat === prefix || dataCat.startsWith(prefix + "(");
  }
  return dataCat === queryCat;
}

// ── Global CSS (injected once) ─────────────────────────────────────────────────
const STYLES = `
  @keyframes prFadeUp   { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
  @keyframes prSlideIn  { from{opacity:0;transform:translateX(24px)} to{opacity:1;transform:translateX(0)} }
  .pr-fade   { animation: prFadeUp  0.30s ease both; }
  .pr-slide  { animation: prSlideIn 0.28s ease both; }

  .pr-input { width:100%; padding:11px 14px; border:1.5px solid #272727; border-radius:11px; font-size:14px; font-family:'Plus Jakarta Sans',sans-serif; color:#f4f4f4; background:#141414; outline:none; transition:all 0.18s; box-sizing:border-box; }
  .pr-input:focus { border-color:#c8f751; box-shadow:0 0 0 3px rgba(200,247,81,0.10); background:#191919; }
  .pr-select { appearance:none; cursor:pointer; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23c8f751' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 12px center; padding-right:36px; }

  .pr-btn-primary { width:100%; padding:14px; border:none; border-radius:13px; background:linear-gradient(135deg,#c8f751,#a8d43a); color:#0b0b0b; font-size:15px; font-weight:700; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all 0.2s; box-shadow:0 6px 20px rgba(200,247,81,0.28); display:flex; align-items:center; justify-content:center; gap:8px; box-sizing:border-box; }
  .pr-btn-primary:hover { transform:translateY(-2px); box-shadow:0 12px 28px rgba(200,247,81,0.34); }
  .pr-btn-primary:active { transform:translateY(0); }

  .pr-tab-container { display:inline-flex; gap:4px; background:#141414; border-radius:14px; padding:4px; margin-bottom:24px; }
  .pr-tab { flex:1; padding:10px 24px; border:none; border-radius:11px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; font-weight:700; transition:all 0.18s; min-width:160px; display:flex; align-items:center; justify-content:center; gap:8px; }

  .radio-btn { flex:1; padding:10px 12px; border:1.5px solid #272727; border-radius:10px; background:#141414; font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; font-weight:600; color:#8c8c8c; cursor:pointer; transition:all 0.15s; text-align:center; }
  .radio-btn.active { background:rgba(200,247,81,0.10); border-color:#c8f751; color:#c8f751; }

  .special-chip { padding:7px 13px; border:1.5px solid #272727; border-radius:10px; background:#141414; font-family:'Plus Jakarta Sans',sans-serif; font-size:12px; font-weight:600; color:#8c8c8c; cursor:pointer; transition:all 0.15s; }
  .special-chip.active { background:rgba(147,51,234,0.12); border-color:rgba(147,51,234,0.45); color:#d8b4fe; }

  .filter-chip { padding:6px 14px; border-radius:10px; font-size:12px; font-weight:600; cursor:pointer; transition:all 0.15s; border:1px solid #272727; background:#191919; color:#8c8c8c; }
  .filter-chip.active { background:rgba(200,247,81,0.10); border-color:#c8f751; color:#c8f751; }

  .college-card { border-radius:14px; padding:18px 20px; border:1.5px solid #272727; background:#191919; transition:all 0.2s cubic-bezier(0.4,0,0.2,1); cursor:default; }
  .college-card:hover { transform:translateY(-2px); border-color:rgba(200,247,81,0.30); box-shadow:0 10px 30px rgba(200,247,81,0.07); }
  .college-card.stretch { opacity:0.65; border-style:dashed; }

  .pg-btn { width:38px; height:38px; border-radius:10px; border:1.5px solid #272727; background:#191919; display:flex; align-items:center; justify-content:center; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; font-weight:600; color:#c9c9c9; transition:all 0.15s; }
  .pg-btn:hover:not(:disabled) { border-color:#c8f751; color:#c8f751; background:rgba(200,247,81,0.10); }
  .pg-btn:disabled { opacity:0.35; cursor:not-allowed; }
  .pg-btn.active { background:#c8f751; border-color:#c8f751; color:#0b0b0b; }

  .seat-pill { display:inline-flex; align-items:center; background:rgba(200,247,81,0.10); border:1px solid rgba(200,247,81,0.30); color:#c8f751; padding:2px 9px; border-radius:20px; font-size:9px; font-weight:700; font-family:'Space Grotesk',sans-serif; }

  .divider-label { display:flex; align-items:center; gap:10px; margin:18px 0 10px; }
  .divider-label span { font-size:11px; font-weight:700; color:#6f6f6f; text-transform:uppercase; letter-spacing:1px; white-space:nowrap; }
  .divider-label::before,.divider-label::after { content:''; flex:1; height:1px; background:#272727; }

  .pr-select option { background:#191919; color:#f4f4f4; }
  .pr-input::placeholder { color:#6f6f6f; }
  main input::placeholder { color:#6f6f6f; }

  @media(max-width:900px) {
    .pr-main-grid { grid-template-columns:1fr !important; }
    .pr-form-grid  { grid-template-columns:1fr 1fr !important; }
  }
  @media(max-width:600px) {
    .pr-form-grid  { grid-template-columns:1fr !important; }
    .pr-tab-container { width:100%; display:flex; flex-direction:column; gap:6px; }
    .pr-tab { min-width:0; width:100%; }
    .header-row { flex-direction:column; align-items:flex-start !important; }
  }
`;

// ══════════════════════════════════════════════════════════════════════════════
export default function PredictorPage() {
  const [tab,  setTab]  = useState("rank");
  const topRef          = useRef(null);

  // ── Rank predictor state
  const [score,    setScore]    = useState("");
  const [rankCat,  setRankCat]  = useState("OC");
  const [rankResult, setRankResult] = useState(null);

  // ── College predictor — form state
  const [rank,         setRank]         = useState("");
  const [caste,        setCaste]        = useState("OC");
  const [region,       setRegion]       = useState("OU");
  const [gender,       setGender]       = useState("M");
  const [specials,     setSpecials]     = useState([]);
  const [branchFilter, setBranchFilter] = useState("ALL");

  // ── College predictor — results view state
  const [view,        setView]        = useState("form");   // "form" | "results"
  const [colResults,  setColResults]  = useState(null);
  const [searchTerm,  setSearchTerm]  = useState("");
  const [typeFilter,  setTypeFilter]  = useState("All");
  const [resultBranch,setResultBranch]= useState("ALL");
  const [page,        setPage]        = useState(1);

  // ── Derived seat categories preview
  const derivedSeatCats = useMemo(() =>
    deriveSeatCategories(caste, region, gender, specials).map(s => s.replace("__PREFIX__", "*")),
    [caste, region, gender, specials]
  );

  // ── Filtered results (applied in results view)
  const filteredResults = useMemo(() => {
    if (!colResults) return [];
    return colResults.results.filter(c => {
      const term = searchTerm.toLowerCase();
      const matchSearch = !term ||
        c.name.toLowerCase().includes(term) ||
        c.place.toLowerCase().includes(term) ||
        (BRANCH_LABELS[c.branch] || c.branch).toLowerCase().includes(term);
      const matchType   = typeFilter === "All" || c.type === typeFilter;
      const matchBranch = resultBranch === "ALL" || c.branch === resultBranch;
      return matchSearch && matchType && matchBranch;
    });
  }, [colResults, searchTerm, typeFilter, resultBranch]);

  const eligible = useMemo(() => filteredResults.filter(c =>  c.eligible), [filteredResults]);
  const stretch  = useMemo(() => filteredResults.filter(c => !c.eligible), [filteredResults]);

  // Combined for pagination: eligible then stretch
  const allForPage = useMemo(() => [...eligible, ...stretch], [eligible, stretch]);
  const totalPages = Math.max(1, Math.ceil(allForPage.length / PAGE_SIZE));
  const pageItems  = allForPage.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // eligible/stretch boundary within current page slice
  const eligCountOnPage = pageItems.filter(c => c.eligible).length;

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [searchTerm, typeFilter, resultBranch]);

  // Scroll to top of predictor on view change
  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [view, tab]);

  // ── Rank prediction ────────────────────────────────────────────────────────
  const handlePredictRank = () => {
    const s = Number(score);
    if (isNaN(s) || s < 0 || s > 160) return;
    const generalRank = predictRank(s);
    const mult  = CATEGORY_MULTIPLIERS[rankCat] || 1;
    const catRank = Math.round(generalRank / mult);
    const percentile = ((1 - generalRank / TOTAL_CANDIDATES) * 100).toFixed(2);
    setRankResult({ generalRank, catRank, percentile, score: s, category: rankCat });
  };

  // ── College prediction ─────────────────────────────────────────────────────
  const handlePredictCollege = () => {
    const r = Number(rank);
    if (isNaN(r) || r < 1) return;

    const queryCats = deriveSeatCategories(caste, region, gender, specials);
    const results   = [];

    for (const col of COLLEGES) {
      for (const [brCode, catMap] of Object.entries(col.branches)) {
        if (branchFilter !== "ALL" && brCode !== branchFilter) continue;

        let bestClosing = null, bestSeatCat = null;
        for (const [dataSC, cr] of Object.entries(catMap)) {
          if (!queryCats.some(qc => seatCatMatches(dataSC, qc))) continue;
          if (bestClosing === null || cr < bestClosing) { bestClosing = cr; bestSeatCat = dataSC; }
        }
        if (bestClosing === null) continue;

        const ratio = r / bestClosing;
        let chance = ratio <= 0.60 ? "Safe" : ratio <= 0.85 ? "Good" : ratio <= 1.0 ? "Moderate" : ratio <= 1.25 ? "Low" : "Stretch";

        results.push({
          name: col.name, place: col.place, type: col.type,
          branch: brCode, closing: bestClosing, seatCategory: bestSeatCat,
          ratio, chance, eligible: ratio <= 1.0,
        });
      }
    }

    results.sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return a.closing - b.closing;
    });

    setColResults({
      results, rank: r, caste, region, gender, specials,
      queryCats: derivedSeatCats, branchFilter,
    });
    setSearchTerm(""); setTypeFilter("All"); setResultBranch("ALL"); setPage(1);
    setView("results");
  };

  const copyResults = () => {
    if (!colResults) return;
    const top = eligible.slice(0, 10);
    const text = top.map((c, i) =>
      `${i + 1}. ${c.name} (${c.place}) — ${BRANCH_LABELS[c.branch] || c.branch} — Closing: ${c.closing.toLocaleString()} [${c.chance}]`
    ).join("\n");
    navigator.clipboard.writeText(
      `TG EAMCET Prediction (${colResults.caste} / ${colResults.region} / ${colResults.gender === "F" ? "Female" : "Male"})\nRank: ${colResults.rank.toLocaleString()}\n\n${text}`
    );
    alert("Top 10 eligible results copied!");
  };

  const goBackToForm = () => { setView("form"); };

  // ════════════════════════════════════════════════════════════════════════════
  return (
    <main ref={topRef} style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", paddingBottom: 40 }}>
      <style>{STYLES}</style>

      {/* ── Page header ── */}
      {view === "form" && (
        <div className="pr-fade" style={{ marginBottom: 24 }}>
          <div className="header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
            <div>
              <h1 style={{ margin: "0 0 4px", color: "#f4f4f4", fontSize: 24, fontWeight: 700, letterSpacing: -0.6 }}>
                College Predictor <span style={{ color: "#c8f751" }}>Pro</span>
              </h1>
              <p style={{ margin: 0, color: "#8c8c8c", fontSize: 13 }}>
                Real 2024 TG EAMCET allotment data — 177 colleges, 21 branches, exact closing ranks per caste × region × gender.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          RESULTS VIEW — full-page results experience
          ════════════════════════════════════════════════════════════════ */}
      {view === "results" && colResults && (
        <ResultsView
          colResults={colResults}
          eligible={eligible}
          stretch={stretch}
          allForPage={allForPage}
          pageItems={pageItems}
          eligCountOnPage={eligCountOnPage}
          page={page}
          totalPages={totalPages}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          resultBranch={resultBranch}
          setResultBranch={setResultBranch}
          setPage={setPage}
          onBack={goBackToForm}
          copyResults={copyResults}
        />
      )}

      {/* ════════════════════════════════════════════════════════════════
          FORM VIEW — tabs (rank + college predictor form)
          ════════════════════════════════════════════════════════════════ */}
      {view === "form" && (
        <>
          {/* Tabs */}
          <div className="pr-fade pr-tab-container">
            {[
              { id: "rank",    label: "Rank Predictor",    icon: <Target size={14} /> },
              { id: "college", label: "College Predictor", icon: <GraduationCap size={14} /> },
            ].map(t => (
              <button key={t.id} className="pr-tab" onClick={() => setTab(t.id)}
                style={{
                  background:  tab === t.id ? "rgba(200,247,81,0.10)" : "transparent",
                  color:       tab === t.id ? "#f4f4f4" : "#8c8c8c",
                  boxShadow:   tab === t.id ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
                }}>
                <span style={{ color: tab === t.id ? "#c8f751" : "#6f6f6f" }}>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── RANK PREDICTOR ── */}
          {tab === "rank" && (
            <RankTab
              score={score} setScore={setScore}
              rankCat={rankCat} setRankCat={setRankCat}
              rankResult={rankResult}
              onPredict={handlePredictRank}
              onGoCollege={(catRank, category) => {
                setRank(String(catRank));
                const map = { "OC":"OC","EWS":"EWS","BC-A":"BC_A","BC-B":"BC_B","BC-C":"BC_C","BC-D":"BC_D","BC-E":"BC_E","SC-I":"SC_I","SC-II":"SC_II","SC-III":"SC_III","ST":"ST" };
                setCaste(map[category] || "OC");
                setTab("college");
              }}
            />
          )}

          {/* ── COLLEGE PREDICTOR FORM ── */}
          {tab === "college" && (
            <CollegeForm
              rank={rank} setRank={setRank}
              caste={caste} setCaste={setCaste}
              region={region} setRegion={setRegion}
              gender={gender} setGender={setGender}
              specials={specials} setSpecials={setSpecials}
              branchFilter={branchFilter} setBranchFilter={setBranchFilter}
              derivedSeatCats={derivedSeatCats}
              onPredict={handlePredictCollege}
            />
          )}
        </>
      )}
    </main>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// RESULTS VIEW
// ══════════════════════════════════════════════════════════════════════════════
function ResultsView({
  colResults, eligible, stretch, allForPage, pageItems, eligCountOnPage,
  page, totalPages, searchTerm, setSearchTerm, typeFilter, setTypeFilter,
  resultBranch, setResultBranch, setPage, onBack, copyResults,
}) {
  // Unique branches in results for the branch quick-filter
  const branchesInResults = useMemo(() => {
    const set = new Set(colResults.results.map(c => c.branch));
    return [...set].sort();
  }, [colResults]);

  const eligibleTotal = colResults.results.filter(c => c.eligible).length;
  const stretchTotal  = colResults.results.filter(c => !c.eligible).length;

  // Custom function to generate a print-friendly PDF report
  const downloadPDF = () => {
    if (!colResults) return;
    
    // Get top 50 items from the overall matched list (eligible first, then stretch)
    const top50 = allForPage.slice(0, 50);
    
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to download/print the PDF report.");
      return;
    }
    
    const casteText = colResults.caste.replace("_", "-");
    const genderText = colResults.gender === "F" ? "Female" : "Male";
    const specialsText = colResults.specials?.length > 0 ? colResults.specials.join(", ") : "None";
    
    const rowsHtml = top50.map((c, i) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${!c.eligible ? 'background-color: #fffaf0;' : ''}">
        <td style="padding: 10px 8px; text-align: center; font-weight: bold; color: #475569;">${i + 1}</td>
        <td style="padding: 10px 8px; font-weight: 600; color: #0f172a;">${c.name}</td>
        <td style="padding: 10px 8px; color: #475569;">${c.place}</td>
        <td style="padding: 10px 8px; font-weight: 500; color: #0f172a;">${BRANCH_LABELS[c.branch] || c.branch}</td>
        <td style="padding: 10px 8px; font-family: monospace; font-size: 13px; text-align: right; font-weight: bold;">${c.closing.toLocaleString()}</td>
        <td style="padding: 10px 8px; text-align: center;">
          <span style="display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; background-color: ${
            c.chance === 'Safe' ? '#f0fdf4' :
            c.chance === 'Good' ? '#eff6ff' :
            c.chance === 'Moderate' ? '#fffbeb' :
            c.chance === 'Low' ? '#fff7ed' : '#fef2f2'
          }; color: ${
            c.chance === 'Safe' ? '#16a34a' :
            c.chance === 'Good' ? '#2563eb' :
            c.chance === 'Moderate' ? '#d97706' :
            c.chance === 'Low' ? '#ea580c' : '#dc2626'
          }; border: 1px solid ${
            c.chance === 'Safe' ? '#bbf7d0' :
            c.chance === 'Good' ? '#bfdbfe' :
            c.chance === 'Moderate' ? '#fde68a' :
            c.chance === 'Low' ? '#fed7aa' : '#fecaca'
          };">
            ${c.chance}
          </span>
        </td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>TG EAMCET Predicted Colleges Report - EAMCET Pro</title>
          <meta charset="utf-8">
          <style>
            body {
              font-family: 'Plus Jakarta Sans', 'Segoe UI', -apple-system, sans-serif;
              color: #1e293b;
              margin: 0;
              padding: 40px;
              line-height: 1.5;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #2563eb;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .brand-title {
              font-size: 28px;
              font-weight: 800;
              color: #1e3a8a;
              margin: 0;
              letter-spacing: -1px;
            }
            .brand-title span {
              color: #2563eb;
            }
            .brand-subtitle {
              font-size: 12px;
              color: #64748b;
              margin: 4px 0 0 0;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .report-date {
              text-align: right;
              font-size: 12px;
              color: #64748b;
            }
            .meta-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 15px;
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              padding: 16px;
              margin-bottom: 30px;
            }
            .meta-item {
              display: flex;
              flex-direction: column;
            }
            .meta-label {
              font-size: 10px;
              text-transform: uppercase;
              color: #64748b;
              font-weight: 700;
              letter-spacing: 0.5px;
              margin-bottom: 4px;
            }
            .meta-val {
              font-size: 16px;
              font-weight: 700;
              color: #0f172a;
            }
            .meta-val-highlight {
              color: #2563eb;
              font-family: monospace;
              font-size: 18px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 35px;
            }
            th {
              background-color: #f1f5f9;
              color: #475569;
              font-size: 11px;
              text-transform: uppercase;
              font-weight: 700;
              letter-spacing: 0.5px;
              padding: 12px 8px;
              border-bottom: 2px solid #cbd5e1;
            }
            td {
              font-size: 13px;
            }
            .disclaimer {
              background-color: #fffbeb;
              border: 1px solid #fde68a;
              border-radius: 12px;
              padding: 16px 20px;
              margin-top: 40px;
              page-break-inside: avoid;
            }
            .disclaimer-title {
              font-size: 13px;
              font-weight: 700;
              color: #b45309;
              margin-bottom: 6px;
            }
            .disclaimer-text {
              font-size: 11px;
              color: #92400e;
              margin: 0;
              line-height: 1.6;
            }
            .footer {
              margin-top: 60px;
              text-align: center;
              font-size: 11px;
              color: #94a3b8;
              border-top: 1px solid #e2e8f0;
              padding-top: 15px;
            }
            @media print {
              body {
                padding: 20px;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <img src="https://eamcetpro.tech/logo.png" alt="EAMCET Pro Logo" style="width:72px;height:48px;object-fit:contain;background:#000;border-radius:10px;margin-bottom:12px;">
              <h1 class="brand-title">EAMCET<span>Pro</span></h1>
              <p class="brand-subtitle">TG EAMCET College Predictor Report · eamcetpro.tech</p>
            </div>
            <div class="report-date">
              Generated on: ${new Date().toLocaleDateString()}<br>
              Status: Verified Official 2024 Cutoff Data
            </div>
          </div>
          
          <div class="meta-grid">
            <div class="meta-item">
              <span class="meta-label">Student Rank</span>
              <span class="meta-val meta-val-highlight">${colResults.rank.toLocaleString()}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Category (Caste)</span>
              <span class="meta-val">${casteText}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Region & Gender</span>
              <span class="meta-val">${colResults.region} · ${genderText}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Special Quotas</span>
              <span class="meta-val">${specialsText}</span>
            </div>
          </div>
          
          <h2 style="font-size: 15px; font-weight: 700; margin-bottom: 15px; border-left: 4px solid #2563eb; padding-left: 10px; color: #0f172a;">Top 50 Predicted College Allocations</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 5%; text-align: center;">S.No</th>
                <th style="width: 45%; text-align: left;">College Name</th>
                <th style="width: 15%; text-align: left;">Place</th>
                <th style="width: 15%; text-align: left;">Branch</th>
                <th style="width: 10%; text-align: right;">Cutoff Rank</th>
                <th style="width: 10%; text-align: center;">Admission Chance</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          
          <div class="disclaimer">
            <div class="disclaimer-title">⚠️ Disclaimer Statement</div>
            <p class="disclaimer-text">
              Predicted college allotments are based strictly on the previous year's (2024) TG EAMCET official seat allocation last-round closing ranks. They are intended for preparatory planning and educational guidance only. Actual allocations for the current academic session may vary significantly due to changes in student choices, modifications to the seat matrix, counseling dynamics, and individual shift normalizations. EAMCET Pro does not guarantee seat allocation in any college.
            </p>
          </div>
          
          <div class="footer">
            Report generated by EAMCET Pro College Predictor (eamcetpro.tech). Verified Official 2024 Cutoff Data.
          </div>
          
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="pr-slide">
      {/* ── Results Header Bar ── */}
      <div style={{
        background: "linear-gradient(135deg, #232323 0%, #151515 100%)",
        borderRadius: 20, padding: "24px 28px", marginBottom: 20,
        color: "#fff", display: "flex", flexDirection: "column", gap: 16,
      }}>
        {/* Top row: back + title */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <button onClick={onBack} style={{
            background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 10,
            padding: "8px 14px", color: "#fff", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6,
            fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 13, fontWeight: 700,
            transition: "background 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.25)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
          >
            <ArrowLeft size={14} /> Modify Search
          </button>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: -0.4 }}>
              Results for Rank&nbsp;
              <span style={{ fontFamily: "'Space Grotesk',sans-serif", color: "#c8f751" }}>
                {colResults.rank.toLocaleString()}
              </span>
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 2 }}>
              {colResults.caste.replace("_", "-")} · {colResults.region} · {colResults.gender === "F" ? "Female" : "Male"}
              {colResults.specials?.length > 0 && ` · ${colResults.specials.join(", ")}`}
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {[
            { label: "Eligible",    value: eligibleTotal, color: "#c8f751" },
            { label: "Stretch",     value: stretchTotal,  color: "#f08787" },
            { label: "Total Found", value: colResults.results.length, color: "#d8b4fe" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{
              background: "rgba(255,255,255,0.1)", borderRadius: 12,
              padding: "10px 18px", border: "1px solid rgba(255,255,255,0.15)",
              minWidth: 90,
            }}>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 22, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.6)", fontWeight: 600, textTransform: "uppercase", marginTop: 3 }}>{label}</div>
            </div>
          ))}
          {/* Seat categories queried */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginLeft: "auto" }}>
            {colResults.queryCats.map(sc => (
              <span key={sc} style={{
                background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)",
                color: "#fff", padding: "3px 10px", borderRadius: 20,
                fontSize: 9, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif",
              }}>{sc}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Filters Bar ── */}
      <div style={{
        background: "#191919", border: "1px solid #272727", borderRadius: 16,
        padding: "16px 20px", marginBottom: 16,
        display: "flex", flexDirection: "column", gap: 14,
      }}>
        {/* Row 1: Search + copy */}
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 220px", minWidth: 180 }}>
            <Search size={14} color="#6f6f6f" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }} />
            <input type="text" placeholder="Search college or branch…"
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: "100%", padding: "10px 36px 10px 36px",
                borderRadius: 11, border: "1.5px solid #272727",
                background: "#141414", color: "#f4f4f4",
                fontSize: 13, outline: "none", fontFamily: "'Plus Jakarta Sans',sans-serif", boxSizing: "border-box",
                transition: "border-color 0.18s",
              }}
              onFocus={e => e.target.style.borderColor = "#c8f751"}
              onBlur={e => e.target.style.borderColor = "#272727"}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm("")} style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                background: "none", border: "none", cursor: "pointer", padding: 2,
              }}>
                <X size={13} color="#6f6f6f" />
              </button>
            )}
          </div>
          {/* Copy button */}
          <button onClick={copyResults} style={{
            background: "transparent", border: "1.5px solid #272727", borderRadius: 10,
            color: "#c8f751", fontSize: 12, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6, padding: "9px 14px",
            fontFamily: "'Plus Jakarta Sans',sans-serif", transition: "all 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(200,247,81,0.10)"; e.currentTarget.style.borderColor = "#c8f751"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "#272727"; }}
          >
            <CheckCircle size={14} /> Copy Top 10
          </button>
          
          {/* PDF Download button */}
          <button onClick={downloadPDF} style={{
            background: "linear-gradient(135deg,#c8f751,#a8d43a)", border: "none", borderRadius: 10,
            color: "#0b0b0b", fontSize: 12, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6, padding: "10px 16px",
            fontFamily: "'Plus Jakarta Sans',sans-serif", transition: "all 0.15s",
            boxShadow: "0 4px 12px rgba(200,247,81,0.15)",
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 6px 16px rgba(200,247,81,0.25)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(200,247,81,0.15)"; }}
          >
            <Download size={14} /> Export PDF (Top 50)
          </button>
        </div>

        {/* Row 2: Type filter chips */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#6f6f6f", textTransform: "uppercase", letterSpacing: 1 }}>Type:</span>
          {["All", "Govt", "Private-Aided", "Private", "Deemed"].map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`filter-chip ${typeFilter === t ? "active" : ""}`}>{t}</button>
          ))}
        </div>

        {/* Row 3: Branch filter chips */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#6f6f6f", textTransform: "uppercase", letterSpacing: 1 }}>Branch:</span>
          <button onClick={() => setResultBranch("ALL")}
            className={`filter-chip ${resultBranch === "ALL" ? "active" : ""}`}>All</button>
          {branchesInResults.map(b => (
            <button key={b} onClick={() => setResultBranch(b)}
              className={`filter-chip ${resultBranch === b ? "active" : ""}`}>
              {BRANCH_LABELS[b] || b}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {Object.entries(CHANCE_STYLE).map(([l, cs]) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: cs.color }} />
              <span style={{ fontSize: 11, color: "#8c8c8c" }}>{l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Showing info ── */}
      <div style={{ fontSize: 12, color: "#8c8c8c", fontWeight: 600, marginBottom: 12, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <span>
          Showing <strong>{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, allForPage.length)}</strong> of <strong>{allForPage.length}</strong> results
          {allForPage.length !== colResults.results.length && ` (filtered from ${colResults.results.length})`}
        </span>
        {totalPages > 1 && (
          <span style={{ color: "#6f6f6f" }}>Page {page} of {totalPages}</span>
        )}
      </div>

      {/* ── College Cards (paginated) ── */}
      {pageItems.length > 0 ? (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {pageItems.map((col, i) => {
              const globalIdx = (page - 1) * PAGE_SIZE + i;
              // Show divider before first stretch item on this page
              const showDivider = col.chance === "Low" || col.chance === "Stretch"
                ? (i === 0 && !pageItems[i - 1]?.eligible) || (i > 0 && pageItems[i - 1]?.eligible)
                : false;
              const isFirstStretch = !col.eligible && (i === 0 || pageItems[i - 1]?.eligible);
              return (
                <div key={col.name + col.branch + globalIdx}>
                  {isFirstStretch && (
                    <div className="divider-label">
                      <span>Stretch — last year's cutoff was stricter than your rank</span>
                    </div>
                  )}
                  <CollegeCard col={col} rank={colResults.rank} idx={globalIdx} />
                </div>
              );
            })}
          </div>

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </>
      ) : (
        <div style={{ padding: "60px 40px", textAlign: "center", background: "#141414", borderRadius: 16, border: "1px dashed #272727" }}>
          <div style={{ fontSize: 14, color: "#6f6f6f", marginBottom: 8 }}>
            No colleges match your current filters.
          </div>
          <button onClick={() => { setSearchTerm(""); setTypeFilter("All"); setResultBranch("ALL"); }}
            style={{ background: "none", border: "none", color: "#c8f751", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
            Clear filters
          </button>
        </div>
      )}

      {/* Disclaimer statement */}
      <div style={{
        marginTop: 32, background: "rgba(251,191,119,0.07)", border: "1px solid rgba(251,191,119,0.25)",
        borderRadius: 16, padding: "16px 20px", display: "flex", gap: 12,
        alignItems: "flex-start", textAlign: "left",
      }}>
        <AlertCircle size={18} color="#fbbf77" style={{ marginTop: 2, flexShrink: 0 }} />
        <div>
          <h4 style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 700, color: "#fbbf77" }}>⚠️ Disclaimer Statement</h4>
          <p style={{ margin: 0, fontSize: 11, color: "#e0b27a", lineHeight: 1.6 }}>
            Predicted college allotments are based strictly on the previous year's (2024) TG EAMCET official seat allocation last-round closing ranks. They are intended for reference and preparation guidelines only. Actual allotments in current counselling depend on student preference submissions, seat matrix modifications, candidate choices, and real-time merit ranks. EAMCET Pro does not guarantee seat allocation in any college.
          </p>
        </div>
      </div>

      {/* Bottom back button */}
      <div style={{ marginTop: 24, display: "flex", justifyContent: "center" }}>
        <button onClick={onBack} style={{
          background: "#141414", border: "1.5px solid #272727", borderRadius: 12,
          padding: "12px 28px", cursor: "pointer",
          display: "flex", alignItems: "center", gap: 8,
          fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 14, fontWeight: 700, color: "#c9c9c9",
          transition: "all 0.15s",
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "#c8f751"; e.currentTarget.style.color = "#c8f751"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "#272727"; e.currentTarget.style.color = "#c9c9c9"; }}
        >
          <ArrowLeft size={15} /> Modify Search
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGINATION COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
function Pagination({ page, totalPages, onPageChange }) {
  // Build page number list with ellipsis
  const pages = useMemo(() => {
    const result = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) result.push(i);
    } else {
      result.push(1);
      if (page > 3) result.push("...");
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) result.push(i);
      if (page < totalPages - 2) result.push("...");
      result.push(totalPages);
    }
    return result;
  }, [page, totalPages]);

  return (
    <div style={{
      display: "flex", justifyContent: "center", alignItems: "center",
      gap: 6, marginTop: 24, flexWrap: "wrap",
    }}>
      {/* Prev */}
      <button className="pg-btn" onClick={() => onPageChange(page - 1)} disabled={page === 1}
        title="Previous page">
        <ChevronLeft size={15} />
      </button>

      {/* Page numbers */}
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`ellipsis-${i}`} style={{ fontSize: 13, color: "#6f6f6f", padding: "0 4px" }}>…</span>
        ) : (
          <button key={p} className={`pg-btn ${page === p ? "active" : ""}`}
            onClick={() => onPageChange(p)}>
            {p}
          </button>
        )
      )}

      {/* Next */}
      <button className="pg-btn" onClick={() => onPageChange(page + 1)} disabled={page === totalPages}
        title="Next page">
        <ChevronRight size={15} />
      </button>

      {/* Page jump (for large lists) */}
      {totalPages > 10 && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 8 }}>
          <span style={{ fontSize: 12, color: "#6f6f6f" }}>Go to</span>
          <input type="number" min={1} max={totalPages}
            defaultValue={page}
            key={page}  // reset when page changes externally
            onKeyDown={e => {
              if (e.key === "Enter") {
                const v = Math.max(1, Math.min(totalPages, Number(e.target.value)));
                onPageChange(v);
              }
            }}
            style={{
              width: 52, padding: "6px 8px", borderRadius: 8,
              border: "1.5px solid #272727", fontSize: 13,
              background: "#141414", color: "#f4f4f4",
              fontFamily: "'Plus Jakarta Sans',sans-serif", outline: "none", textAlign: "center",
            }}
          />
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// COLLEGE CARD
// ══════════════════════════════════════════════════════════════════════════════
function CollegeCard({ col, rank, idx }) {
  const cs = CHANCE_STYLE[col.chance] || CHANCE_STYLE.Stretch;
  const tc = TYPE_COLORS[col.type]   || TYPE_COLORS["Private"];
  return (
    <div className={`college-card${col.eligible ? "" : " stretch"}`}
      style={{ animationDelay: `${Math.min(idx, 11) * 0.025}s` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {/* Status icon */}
        <div style={{
          width: 46, height: 46, borderRadius: 14, flexShrink: 0,
          background: cs.bg, border: `1.5px solid ${cs.border}`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Building2 size={20} color={cs.color} />
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 5, marginBottom: 6, flexWrap: "wrap" }}>
            <Chip label={col.type}   {...tc} />
            <Chip label={col.chance} bg={cs.bg} color={cs.color} border={cs.border} />
            <Chip label={BRANCH_LABELS[col.branch] || col.branch}
              bg="#232323" color="#d4d4d4" border="#272727" />
          </div>
          <div style={{ color: "#f4f4f4", fontSize: 14, fontWeight: 700, marginBottom: 3, lineHeight: 1.3 }}>
            {col.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#8c8c8c", fontSize: 11 }}>
              <MapPin size={11} /> {col.place}
            </div>
            <span className="seat-pill">{col.seatCategory}</span>
          </div>
        </div>

        {/* Closing rank */}
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 10, color: "#6f6f6f", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 }}>
            Closing Rank
          </div>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 20, fontWeight: 700, color: "#f4f4f4" }}>
            {col.closing.toLocaleString()}
          </div>
          <div style={{ fontSize: 10, color: cs.color, fontWeight: 700, marginTop: 3 }}>
            {col.eligible ? `Your rank: ${rank.toLocaleString()}` : `Over by ${(rank - col.closing).toLocaleString()}`}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// COLLEGE FORM
// ══════════════════════════════════════════════════════════════════════════════
function CollegeForm({
  rank, setRank, caste, setCaste, region, setRegion,
  gender, setGender, specials, setSpecials,
  branchFilter, setBranchFilter, derivedSeatCats, onPredict,
}) {
  const toggleSpecial = v => setSpecials(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]);
  const isValid = Number(rank) >= 1;

  return (
    <div className="pr-fade">
      <div style={{
        background: "#191919", border: "1px solid #272727", borderRadius: 20,
        padding: "32px", boxShadow: "0 4px 16px rgba(0,0,0,0.03)",
      }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
          <div style={{ width: 44, height: 44, borderRadius: 13, background: "rgba(200,247,81,0.10)", border: "1px solid rgba(200,247,81,0.30)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GraduationCap size={22} color="#c8f751" />
          </div>
          <div>
            <div style={{ color: "#f4f4f4", fontSize: 16, fontWeight: 700 }}>Eligibility Matcher</div>
            <div style={{ color: "#8c8c8c", fontSize: 12 }}>Exact 2024 closing ranks by caste, region & gender</div>
          </div>
        </div>

        <div className="pr-form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 24px" }}>
          {/* Rank */}
          <div>
            <label style={LABEL}>Your EAMCET Rank</label>
            <input type="number" min="1" placeholder="e.g. 15000"
              value={rank} onChange={e => setRank(e.target.value)}
              className="pr-input" />
          </div>

          {/* Caste */}
          <div>
            <label style={LABEL}>Caste Category</label>
            <select value={caste} onChange={e => setCaste(e.target.value)}
              className="pr-input pr-select">
              {CASTE_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {/* Region */}
          <div>
            <label style={LABEL}>Region</label>
            <div style={{ display: "flex", gap: 8 }}>
              {[{ v: "OU", l: "OU — Osmania" }, { v: "UR", l: "UR — Ungrouped" }].map(({ v, l }) => (
                <button key={v} className={`radio-btn ${region === v ? "active" : ""}`}
                  onClick={() => setRegion(v)}>{l}</button>
              ))}
            </div>
          </div>

          {/* Gender */}
          <div>
            <label style={LABEL}>Gender</label>
            <div style={{ display: "flex", gap: 8 }}>
              {[{ v: "M", l: "♂  Male" }, { v: "F", l: "♀  Female" }].map(({ v, l }) => (
                <button key={v} className={`radio-btn ${gender === v ? "active" : ""}`}
                  onClick={() => setGender(v)}>{l}</button>
              ))}
            </div>
          </div>

          {/* Branch filter */}
          <div>
            <label style={LABEL}>Branch (optional)</label>
            <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)}
              className="pr-input pr-select">
              <option value="ALL">All Branches</option>
              {BRANCHES.map(b => <option key={b} value={b}>{BRANCH_LABELS[b] || b}</option>)}
            </select>
          </div>

          {/* Special reservations */}
          <div>
            <label style={LABEL}>Special Reservation (optional)</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                { v: "PHO", l: "PH (Handicapped)" },
                { v: "NCC", l: "NCC" },
                { v: "SG",  l: "Sports" },
                { v: "CAP", l: "CAP" },
              ].map(({ v, l }) => (
                <button key={v} className={`special-chip ${specials.includes(v) ? "active" : ""}`}
                  onClick={() => toggleSpecial(v)}>
                  {specials.includes(v) ? "✓ " : ""}{l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Seat category preview */}
        <div style={{
          marginTop: 22, padding: "14px 16px",
          background: "#141414", border: "1px solid #272727", borderRadius: 13,
          display: "flex", alignItems: "flex-start", gap: 10,
        }}>
          <Info size={15} color="#8c8c8c" style={{ marginTop: 2, flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#c9c9c9", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>
              Will query seat {derivedSeatCats.length > 1 ? "categories" : "category"}:
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {derivedSeatCats.map(sc => (
                <span key={sc} className="seat-pill" style={{ fontSize: 10, padding: "3px 10px" }}>{sc}</span>
              ))}
            </div>
            {gender === "F" && (
              <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 6 }}>
                ♀ Female students are eligible for both GEN and GIRLS seats — both are included.
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer */}
        <div style={{ marginTop: 20, display: "flex", gap: 10, background: "rgba(251,191,119,0.07)", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(251,191,119,0.25)", textAlign: "left" }}>
          <AlertCircle size={15} color="#fbbf77" style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontSize: 11, color: "#e0b27a", margin: 0, lineHeight: 1.6 }}>
            <strong>Disclaimer:</strong> Predicted college allotments are based strictly on 2024 TG EAMCET last-round closing ranks. They are intended for reference and preparation guidelines only. Actual allotments in current counselling depend on student preference submissions, seat matrix modifications, candidate choices, and real-time merit ranks.
          </p>
        </div>

        {/* Submit */}
        <button className="pr-btn-primary" onClick={onPredict} disabled={!isValid}
          style={{ marginTop: 24, opacity: isValid ? 1 : 0.5 }}>
          <GraduationCap size={17} />
          Find Eligible Colleges
          <ChevronRight size={17} />
        </button>
      </div>

      {/* Empty-state hint */}
      <div style={{
        marginTop: 20, background: "#141414", border: "2px dashed #272727",
        borderRadius: 20, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: "40px 40px", gap: 12, textAlign: "center",
      }}>
        <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#191919", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 20px rgba(0,0,0,0.04)" }}>
          <BookOpen size={28} color="#4a4a4a" />
        </div>
        <div>
          <div style={{ color: "#8c8c8c", fontSize: 15, fontWeight: 600, marginBottom: 6 }}>
            177 colleges · 21 branches · 300 seat categories
          </div>
          <div style={{ color: "#6f6f6f", fontSize: 13, maxWidth: 380, lineHeight: 1.7 }}>
            Exact 2024 closing ranks from the official TG EAMCET allotment data. Fill in your details above and hit <strong>Find Eligible Colleges</strong>.
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// RANK PREDICTOR TAB
// ══════════════════════════════════════════════════════════════════════════════
function RankTab({ score, setScore, rankCat, setRankCat, rankResult, onPredict, onGoCollege }) {
  return (
    <div className="pr-fade">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }} className="pr-main-grid">
        {/* Input card */}
        <div style={{ background: "#191919", border: "1px solid #272727", borderRadius: 20, padding: "28px", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(200,247,81,0.10)", border: "1px solid rgba(200,247,81,0.30)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Target size={20} color="#c8f751" />
            </div>
            <div>
              <div style={{ color: "#f4f4f4", fontSize: 15, fontWeight: 700 }}>Rank Estimator</div>
              <div style={{ color: "#8c8c8c", fontSize: 12 }}>Enter your primary score</div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <label style={LABEL}>Total Score (0–160)</label>
              <input type="number" min="0" max="160" placeholder="e.g. 112"
                value={score} onChange={e => setScore(e.target.value)}
                className="pr-input" />
            </div>
            <div>
              <label style={LABEL}>Caste Category</label>
              <select value={rankCat} onChange={e => setRankCat(e.target.value)}
                className="pr-input pr-select">
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <button className="pr-btn-primary" onClick={onPredict}>
              Calculate Predicted Rank <ChevronRight size={16} />
            </button>
          </div>

          <div style={{ marginTop: 20, display: "flex", gap: 10, background: "rgba(251,191,119,0.07)", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(251,191,119,0.25)" }}>
            <AlertCircle size={15} color="#fbbf77" style={{ marginTop: 1, flexShrink: 0 }} />
            <p style={{ fontSize: 11, color: "#e0b27a", margin: 0, lineHeight: 1.6 }}>
              <strong>Disclaimer:</strong> Predicted ranks are estimates based on 2024 TG EAMCET historical data and may not be accurate. Actual rank depends on paper difficulty, normalization across shifts, and the number of candidates appearing each year. Use this as a rough guide only.
            </p>
          </div>
        </div>

        {/* Result card */}
        {rankResult ? (
          <div style={{ background: "linear-gradient(135deg,#232323,#141414)", borderRadius: 20, padding: "28px", color: "#fff", boxShadow: "0 10px 25px rgba(200,247,81,0.2)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1.5, color: "rgba(255,255,255,0.7)", marginBottom: 24, display: "flex", alignItems: "center", gap: 8 }}>
              <Award size={14} /> Predicted Outcome
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
              {[
                { label: "Your Score",                   value: `${rankResult.score} / 160`, color: "#c8f751" },
                { label: `${rankResult.category} Rank`,  value: formatRank(rankResult.catRank), color: "#d8b4fe" },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: "20px" }}>
                  <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 28, fontWeight: 700, color, lineHeight: 1, marginBottom: 8 }}>{value}</div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.55)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>{label}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "rgba(255,255,255,0.12)", borderRadius: 16, padding: "16px", marginBottom: 20 }}>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.95)", lineHeight: 1.7, fontWeight: 500 }}>
                {rankResult.catRank <= 600 ? "🏆 Elite Tier! CSE in top Govt colleges like JNTUH, OU College of Engg."
                  : rankResult.catRank <= 1600 ? "✨ Outstanding! Govt colleges + top private (Vasavi, CBIT) well within reach."
                  : rankResult.catRank <= 3400 ? "🚀 Excellent! CBIT, KMIT, CVSR, Vasavi likely across branches."
                  : rankResult.catRank <= 6400 ? "⭐ Very Good! GRIET, VNR, CVR, BVRIT and similar Tier-1 private colleges."
                  : rankResult.catRank <= 18800 ? "📘 Good. Solid private colleges across Hyderabad & Warangal."
                  : rankResult.catRank <= 55000 ? "📗 Decent. Wide range of private colleges available. Use the predictor."
                  : "📄 Many colleges still accessible — check the college predictor below."}
              </div>
            </div>
            <button onClick={() => onGoCollege(rankResult.catRank, rankResult.category)}
              style={{ width: "100%", padding: "14px", background: "#191919", border: "none", borderRadius: 14, color: "#c8f751", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "transform 0.2s" }}>
              Find Eligible Colleges <ChevronRight size={16} />
            </button>
          </div>
        ) : (
          <div style={{ background: "#141414", border: "2px dashed #272727", borderRadius: 20, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 40px", gap: 16, textAlign: "center", minHeight: 400 }}>
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#191919", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 8px 20px rgba(0,0,0,0.03)" }}>
              <TrendingDown size={32} color="#4a4a4a" />
            </div>
            <div>
              <div style={{ color: "#8c8c8c", fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Ready to predict?</div>
              <div style={{ color: "#6f6f6f", fontSize: 13, maxWidth: 280, lineHeight: 1.6 }}>Enter your score to see your estimated rank across all categories.</div>
            </div>
          </div>
        )}
      </div>

      {/* Reference table */}
      <div style={{ marginTop: 24, background: "#191919", border: "1px solid #272727", borderRadius: 20, padding: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <Award size={16} color="#8c8c8c" />
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#c9c9c9", textTransform: "uppercase", letterSpacing: 1 }}>
            TG EAMCET 2024 Score vs Rank Reference (Engineering · ~2.4 lakh appeared)
          </p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10 }}>
          {[
            { score: "155–160", rank: "Top 20" },
            { score: "150–154", rank: "20–130" },
            { score: "145–149", rank: "130–320" },
            { score: "140–144", rank: "320–600" },
            { score: "135–139", rank: "600–1K" },
            { score: "130–134", rank: "1K–1.6K" },
            { score: "125–129", rank: "1.6K–2.4K" },
            { score: "120–124", rank: "2.4K–3.4K" },
            { score: "115–119", rank: "3.4K–4.7K" },
            { score: "110–114", rank: "4.7K–6.4K" },
            { score: "105–109", rank: "6.4K–8.5K" },
            { score: "100–104", rank: "8.5K–11.2K" },
            { score: "95–99",   rank: "11.2K–14.5K" },
            { score: "90–94",   rank: "14.5K–18.8K" },
            { score: "85–89",   rank: "18.8K–24.5K" },
            { score: "80–84",   rank: "24.5K–32K" },
            { score: "75–79",   rank: "32K–42K" },
            { score: "70–74",   rank: "42K–55K" },
            { score: "65–69",   rank: "55K–72K" },
            { score: "60–64",   rank: "72K–93K" },
            { score: "55–59",   rank: "93K–1.18L" },
            { score: "50–54",   rank: "1.18L–1.48L" },
            { score: "45–49",   rank: "1.48L–1.78L" },
            { score: "40–44",   rank: "1.78L–2.12L" },
            { score: "< 40",    rank: "> 2.12L" },
          ].map(({ score: s, rank: r }) => (
            <div key={s} style={{ background: "#141414", border: "1px solid #262626", borderRadius: 12, padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 12, fontWeight: 700, color: "#c8f751" }}>{s}</span>
              <span style={{ fontSize: 11, color: "#8c8c8c", fontWeight: 600 }}>{r}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Shared label style
const LABEL = {
  fontSize: 11, fontWeight: 700, color: "#8c8c8c",
  textTransform: "uppercase", letterSpacing: 1,
  display: "block", marginBottom: 8,
};
