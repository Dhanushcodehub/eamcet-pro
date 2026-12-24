import { useState, useMemo, useEffect, useRef } from "react";
import {
  COLLEGES, BRANCHES, CATEGORIES, CATEGORY_MULTIPLIERS,
  predictRank,
} from "../data/predictorData.js";
import {
  Target, GraduationCap, ChevronRight, ChevronLeft, CheckCircle2,
  AlertCircle, Building2, MapPin, Award, Info,
  ArrowLeft, Search, X, Download, Copy, Sparkles, SlidersHorizontal,
  ShieldCheck, ArrowRight, Share2,
} from "lucide-react";
import { buildShareUrl, shareNativeOrWhatsApp } from "../lib/share.js";

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 12;

const TYPE_COLORS = {
  "Govt":          { bg: "rgba(200,247,81,0.12)", color: "#c8f751", border: "rgba(200,247,81,0.32)" },
  "Central Govt":  { bg: "rgba(200,247,81,0.12)", color: "#c8f751", border: "rgba(200,247,81,0.32)" },
  "Private-Aided": { bg: "rgba(74,222,128,0.12)", color: "#4ade80", border: "rgba(74,222,128,0.32)" },
  "Private":       { bg: "rgba(255,255,255,0.05)", color: "#cfcfcf", border: "#303030" },
  "Deemed":        { bg: "rgba(192,132,252,0.12)", color: "#d8b4fe", border: "rgba(192,132,252,0.35)" },
};

const CHANCE_STYLE = {
  Safe:     { bg: "rgba(74,222,128,0.12)",  color: "#4ade80", border: "rgba(74,222,128,0.35)" },
  Good:     { bg: "rgba(200,247,81,0.12)",  color: "#c8f751", border: "rgba(200,247,81,0.35)" },
  Moderate: { bg: "rgba(125,211,252,0.12)", color: "#7dd3fc", border: "rgba(125,211,252,0.35)" },
  Low:      { bg: "rgba(251,191,119,0.12)", color: "#fbbf77", border: "rgba(251,191,119,0.35)" },
  Stretch:  { bg: "rgba(248,113,113,0.12)", color: "#f87171", border: "rgba(248,113,113,0.35)" },
};

const BRANCH_LABELS = {
  CSM: "CSE (AI & ML)",
  CSD: "CSE (Data Science)",
  CSC: "CSE (Cyber Security)",
  CIC: "CSE (IoT)",
  CSBS: "CS & Business Systems",
  CSIT: "CS & Info Technology",
  AID: "AI & Data Science",
  AIM: "AI & Machine Learning",
  ECM: "Electronics & Computer",
  EIE: "Electronics & Instrumentation",
  IT: "Information Technology",
  CHEM: "Chemical Engineering",
  MINE: "Mining Engineering",
  MET: "Metallurgical Engineering",
  AERO: "Aeronautical Engineering",
  BT: "Biotechnology",
  PHARM: "Pharmaceutical Engineering",
  FT: "Food Technology",
  PET: "Petroleum Technology",
  CIVIL: "Civil Engineering",
  MECH: "Mechanical Engineering",
  EEE: "Electrical & Electronics",
  ECE: "Electronics & Communication",
  CSE: "Computer Science Engineering",
};

const CASTE_OPTIONS = [
  { value: "OC", label: "OC (Open Category)" },
  { value: "EWS", label: "EWS" },
  { value: "BC_A", label: "BC-A" },
  { value: "BC_B", label: "BC-B" },
  { value: "BC_C", label: "BC-C" },
  { value: "BC_D", label: "BC-D" },
  { value: "BC_E", label: "BC-E" },
  { value: "SC_I", label: "SC-I" },
  { value: "SC_II", label: "SC-II" },
  { value: "SC_III", label: "SC-III" },
  { value: "ST", label: "ST" },
];

const RANK_PRESETS = [
  { value: 1000, label: "1K" },
  { value: 5000, label: "5K" },
  { value: 10000, label: "10K" },
  { value: 25000, label: "25K" },
  { value: 50000, label: "50K" },
  { value: 100000, label: "1L" },
];

const SCORE_BANDS = [
  { min: 155, max: 160, score: "155–160", rank: "Top 20" },
  { min: 150, max: 154, score: "150–154", rank: "20–130" },
  { min: 145, max: 149, score: "145–149", rank: "130–320" },
  { min: 140, max: 144, score: "140–144", rank: "320–600" },
  { min: 135, max: 139, score: "135–139", rank: "600–1K" },
  { min: 130, max: 134, score: "130–134", rank: "1K–1.6K" },
  { min: 125, max: 129, score: "125–129", rank: "1.6K–2.4K" },
  { min: 120, max: 124, score: "120–124", rank: "2.4K–3.4K" },
  { min: 115, max: 119, score: "115–119", rank: "3.4K–4.7K" },
  { min: 110, max: 114, score: "110–114", rank: "4.7K–6.4K" },
  { min: 105, max: 109, score: "105–109", rank: "6.4K–8.5K" },
  { min: 100, max: 104, score: "100–104", rank: "8.5K–11.2K" },
  { min: 95, max: 99, score: "95–99", rank: "11.2K–14.5K" },
  { min: 90, max: 94, score: "90–94", rank: "14.5K–18.8K" },
  { min: 85, max: 89, score: "85–89", rank: "18.8K–24.5K" },
  { min: 80, max: 84, score: "80–84", rank: "24.5K–32K" },
  { min: 75, max: 79, score: "75–79", rank: "32K–42K" },
  { min: 70, max: 74, score: "70–74", rank: "42K–55K" },
  { min: 65, max: 69, score: "65–69", rank: "55K–72K" },
  { min: 60, max: 64, score: "60–64", rank: "72K–93K" },
  { min: 55, max: 59, score: "55–59", rank: "93K–1.18L" },
  { min: 50, max: 54, score: "50–54", rank: "1.18L–1.48L" },
  { min: 45, max: 49, score: "45–49", rank: "1.48L–1.78L" },
  { min: 40, max: 44, score: "40–44", rank: "1.78L–2.12L" },
  { min: 0, max: 39, score: "< 40", rank: "> 2.12L" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatRankShort(r) {
  if (r >= 100000) return `${(r / 100000).toFixed(2)}L`;
  if (r >= 1000) return `${(r / 1000).toFixed(1)}K`;
  return String(r);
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

function getTierInfo(catRank) {
  if (catRank <= 600) return { tag: "Elite Tier", color: "#4ade80", msg: "Top Govt CSE seats (JNTUH, OUCE) within strong reach!" };
  if (catRank <= 1600) return { tag: "Top Govt & Tier-1", color: "#c8f751", msg: "Govt colleges + CBIT, Vasavi & VNR top branches look very strong." };
  if (catRank <= 3400) return { tag: "Tier-1 Private", color: "#c8f751", msg: "CBIT, Vasavi, KMIT, CVSR, VNR likely across popular branches." };
  if (catRank <= 6400) return { tag: "Strong Options", color: "#7dd3fc", msg: "GRIET, VNR, CVR, BVRIT & similar top autonomous colleges in play." };
  if (catRank <= 18800) return { tag: "Good Range", color: "#7dd3fc", msg: "Solid private & autonomous colleges across Hyderabad & Warangal." };
  if (catRank <= 55000) return { tag: "Wide Options", color: "#fbbf77", msg: "Wide range of engineering colleges open — check exact cutoffs." };
  return { tag: "Explore Cutoffs", color: "#fb923c", msg: "Many branches & regional colleges are accessible — explore matches!" };
}

function Chip({ label, color, bg, border }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 99,
      background: bg, color, border: `1px solid ${border}`,
      display: "inline-flex", alignItems: "center", lineHeight: 1.5, whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const STYLES = `
  @keyframes prFadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes prSlideIn { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: translateX(0); } }

  .cp-page { color: #f4f4f4; font-family: 'Plus Jakarta Sans', sans-serif; padding-bottom: 48px; }
  .cp-page * { box-sizing: border-box; }
  .cp-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .cp-fade { animation: prFadeUp .28s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .cp-slide { animation: prSlideIn .28s cubic-bezier(0.22, 1, 0.36, 1) both; }

  /* Hero */
  .cp-hero {
    background: linear-gradient(135deg, #171e0e 0%, #141414 58%, #111821 100%);
    border: 1px solid #282f1e; border-radius: 22px; padding: 24px 26px;
    display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap;
    margin-bottom: 20px; position: relative; overflow: hidden;
  }
  .cp-hero-glow {
    position: absolute; top: -80px; right: 12%; width: 260px; height: 260px; border-radius: 50%;
    background: radial-gradient(circle, rgba(200,247,81,0.14), transparent 70%); pointer-events: none;
  }
  .cp-hero-mascot { height: 124px; width: auto; object-fit: contain; display: block; flex-shrink: 0; filter: drop-shadow(0 12px 24px rgba(0,0,0,0.45)); position: relative; z-index: 1; }
  .cp-pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 99px;
    font-size: 11px; font-weight: 700; background: rgba(255,255,255,0.05); border: 1px solid #2b2b2b; color: #cfcfcf;
  }

  /* Mode Switcher */
  .cp-tabs {
    display: inline-flex; gap: 5px; background: #141414; border: 1px solid #262626;
    border-radius: 14px; padding: 5px; margin-bottom: 20px;
  }
  .cp-tab {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    padding: 10px 20px; border-radius: 10px; border: none; background: transparent;
    color: #969696; font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer;
    transition: all .16s ease; white-space: nowrap;
  }
  .cp-tab:hover { color: #f4f4f4; }
  .cp-tab.active { background: #c8f751; color: #0b0b0b; box-shadow: 0 4px 14px rgba(200,247,81,0.22); }

  /* Cards & Inputs */
  .cp-card { background: #161616; border: 1px solid #262626; border-radius: 20px; padding: 24px; }
  .cp-label { display: block; font-size: 11px; font-weight: 800; color: #969696; text-transform: uppercase; letter-spacing: .07em; margin-bottom: 8px; }
  .cp-input {
    width: 100%; padding: 11px 14px; border: 1.5px solid #2a2a2a; border-radius: 12px;
    font-size: 14.5px; font-family: inherit; color: #f4f4f4; background: #0e0e0e;
    outline: none; transition: border-color .16s, box-shadow .16s;
  }
  .cp-input:focus { border-color: #c8f751; box-shadow: 0 0 0 3px rgba(200,247,81,0.12); }
  .cp-select {
    appearance: none; cursor: pointer; padding-right: 36px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23c8f751' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 12px center;
  }
  .cp-select option { background: #161616; color: #f4f4f4; }

  .cp-slider {
    -webkit-appearance: none; appearance: none; width: 100%; height: 8px;
    border-radius: 99px; background: #262626; outline: none; cursor: pointer;
  }
  .cp-slider::-webkit-slider-thumb {
    -webkit-appearance: none; appearance: none; width: 22px; height: 22px;
    border-radius: 50%; background: #c8f751; border: 3px solid #0b0b0b;
    box-shadow: 0 0 0 2px rgba(200,247,81,0.45), 0 4px 12px rgba(0,0,0,0.5);
    cursor: grab; transition: transform .15s;
  }
  .cp-slider::-webkit-slider-thumb:hover { transform: scale(1.12); }
  .cp-slider::-moz-range-thumb {
    width: 22px; height: 22px; border-radius: 50%; background: #c8f751;
    border: 3px solid #0b0b0b; cursor: grab;
  }

  .cp-btn-lime {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: #c8f751; color: #0b0b0b; border: none; border-radius: 12px;
    padding: 13px 20px; font-family: inherit; font-size: 14px; font-weight: 800; cursor: pointer;
    transition: background .15s, transform .15s, opacity .15s; white-space: nowrap;
  }
  .cp-btn-lime:hover:not(:disabled) { background: #daff75; transform: translateY(-1px); }
  .cp-btn-lime:disabled { opacity: .45; cursor: not-allowed; }
  .cp-btn-ghost {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px;
    background: #1c1c1c; color: #e5e5e5; border: 1px solid #2e2e2e; border-radius: 11px;
    padding: 9px 14px; font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
    transition: border-color .15s, color .15s, background .15s; white-space: nowrap;
  }
  .cp-btn-ghost:hover { border-color: #c8f751; color: #fff; background: #232323; }

  .cp-choice-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .cp-choice {
    padding: 10px 12px; border-radius: 11px; border: 1.5px solid #282828;
    background: #0f0f0f; color: #969696; font-family: inherit; font-size: 12.5px; font-weight: 700;
    cursor: pointer; transition: all .15s; text-align: center;
  }
  .cp-choice:hover { border-color: #404040; color: #f4f4f4; }
  .cp-choice.active { background: rgba(200,247,81,0.12); border-color: #c8f751; color: #c8f751; }

  .cp-chip-btn {
    padding: 6px 12px; border-radius: 99px; border: 1px solid #2a2a2a;
    background: #111; color: #a3a3a3; font-family: inherit; font-size: 12px; font-weight: 700;
    cursor: pointer; transition: all .15s; white-space: nowrap;
  }
  .cp-chip-btn:hover { border-color: #444; color: #fff; }
  .cp-chip-btn.active { background: rgba(200,247,81,0.14); border-color: #c8f751; color: #c8f751; }
  .cp-chip-btn.special.active { background: rgba(192,132,252,0.14); border-color: rgba(192,132,252,0.5); color: #d8b4fe; }

  .cp-seat-pill {
    display: inline-flex; align-items: center; background: rgba(200,247,81,0.1);
    border: 1px solid rgba(200,247,81,0.28); color: #c8f751;
    padding: 2px 9px; border-radius: 99px; font-size: 9.5px; font-weight: 700;
    font-family: 'Outfit', sans-serif;
  }

  /* Grids */
  .cp-rank-grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: 18px; align-items: stretch; }
  .cp-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 20px; }
  .cp-kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .cp-kpi-btn {
    background: rgba(255,255,255,0.03); border: 1px solid #2a2a2a; border-radius: 13px;
    padding: 11px 14px; text-align: left; cursor: pointer; font-family: inherit;
    transition: border-color .15s, background .15s;
  }
  .cp-kpi-btn:hover { border-color: #444; }
  .cp-kpi-btn.active { background: rgba(200,247,81,0.1); border-color: rgba(200,247,81,0.45); }

  /* Results cards */
  .cp-col-card {
    background: #161616; border: 1px solid #262626; border-radius: 16px;
    padding: 16px 18px; transition: transform .16s, border-color .16s, box-shadow .16s;
  }
  .cp-col-card:hover { transform: translateY(-2px); border-color: rgba(200,247,81,0.32); box-shadow: 0 10px 26px rgba(0,0,0,0.35); }
  .cp-col-card.stretch { border-style: dashed; opacity: 0.85; }
  .cp-col-top { display: flex; align-items: center; gap: 14px; }
  .cp-col-rank { text-align: right; flex-shrink: 0; min-width: 112px; }

  .cp-divider { display: flex; align-items: center; gap: 10px; margin: 16px 0 8px; }
  .cp-divider span { font-size: 10.5px; font-weight: 800; color: #f87171; text-transform: uppercase; letter-spacing: .08em; white-space: nowrap; }
  .cp-divider::before, .cp-divider::after { content: ''; flex: 1; height: 1px; background: #262626; }

  .cp-pg-btn {
    min-width: 38px; height: 38px; padding: 0 8px; border-radius: 10px;
    border: 1px solid #2a2a2a; background: #161616; color: #d4d4d4;
    font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums;
    font-size: 13px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; transition: all .15s;
  }
  .cp-pg-btn:hover:not(:disabled) { border-color: #c8f751; color: #c8f751; }
  .cp-pg-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .cp-pg-btn.active { background: #c8f751; border-color: #c8f751; color: #0b0b0b; }

  .cp-disclaimer {
    display: flex; gap: 10px; align-items: flex-start;
    background: rgba(251,191,119,0.07); border: 1px solid rgba(251,191,119,0.24);
    border-radius: 13px; padding: 12px 15px;
  }
  .cp-toast {
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: #c8f751; color: #0b0b0b; font-size: 12.5px; font-weight: 800;
    padding: 10px 20px; border-radius: 99px; z-index: 1200;
    box-shadow: 0 12px 28px rgba(0,0,0,0.5);
  }

  @media (max-width: 920px) {
    .cp-rank-grid { grid-template-columns: 1fr; }
    .cp-kpi-row { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 680px) {
    .cp-hero { padding: 18px; }
    .cp-hero-mascot { height: 96px; margin: 0 auto; }
    .cp-tabs { width: 100%; display: grid; grid-template-columns: 1fr 1fr; }
    .cp-tab { padding: 10px 10px; font-size: 12.5px; }
    .cp-card { padding: 18px 16px; border-radius: 18px; }
    .cp-form-grid { grid-template-columns: 1fr; }
    .cp-col-top { flex-direction: column; align-items: flex-start; gap: 12px; }
    .cp-col-rank { text-align: left; width: 100%; display: flex; align-items: baseline; justify-content: space-between; border-top: 1px solid #222; padding-top: 10px; }
  }
`;

// ══════════════════════════════════════════════════════════════════════════════
export default function PredictorPage() {
  const [tab, setTab] = useState("college");
  const topRef = useRef(null);
  const [toast, setToast] = useState("");

  // Rank predictor state (live reactive!)
  const [score, setScore] = useState("112");
  const [rankCat, setRankCat] = useState("OC");

  // College predictor form state
  const [rank, setRank] = useState("");
  const [caste, setCaste] = useState("OC");
  const [region, setRegion] = useState("OU");
  const [gender, setGender] = useState("M");
  const [specials, setSpecials] = useState([]);
  const [branchFilter, setBranchFilter] = useState("ALL");

  // College predictor results view state
  const [view, setView] = useState("form"); // form | results
  const [colResults, setColResults] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [chanceFilter, setChanceFilter] = useState("All");
  const [resultBranch, setResultBranch] = useState("ALL");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // Live predicted rank from current score input
  const liveRankResult = useMemo(() => {
    const raw = String(score).trim();
    if (raw === "") return null;
    const s = Number(raw);
    if (isNaN(s) || s < 0 || s > 160) return null;
    const generalRank = predictRank(s);
    const mult = CATEGORY_MULTIPLIERS[rankCat] || 1;
    const catRank = Math.max(1, Math.round(generalRank / mult));
    return { score: s, category: rankCat, catRank };
  }, [score, rankCat]);

  const derivedSeatCats = useMemo(
    () => deriveSeatCategories(caste, region, gender, specials).map((s) => s.replace("__PREFIX__", "*")),
    [caste, region, gender, specials]
  );

  const filteredResults = useMemo(() => {
    if (!colResults) return [];
    const term = searchTerm.trim().toLowerCase();
    return colResults.results.filter((c) => {
      const matchSearch =
        !term ||
        c.name.toLowerCase().includes(term) ||
        c.place.toLowerCase().includes(term) ||
        (BRANCH_LABELS[c.branch] || c.branch).toLowerCase().includes(term);
      const matchType = typeFilter === "All" || c.type === typeFilter;
      const matchBranch = resultBranch === "ALL" || c.branch === resultBranch;
      const matchChance = chanceFilter === "All" || c.chance === chanceFilter;
      return matchSearch && matchType && matchBranch && matchChance;
    });
  }, [colResults, searchTerm, typeFilter, resultBranch, chanceFilter]);

  const eligible = useMemo(() => filteredResults.filter((c) => c.eligible), [filteredResults]);
  const stretch = useMemo(() => filteredResults.filter((c) => !c.eligible), [filteredResults]);
  const allForPage = useMemo(() => [...eligible, ...stretch], [eligible, stretch]);
  const totalPages = Math.max(1, Math.ceil(allForPage.length / PAGE_SIZE));
  const pageItems = allForPage.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [searchTerm, typeFilter, resultBranch, chanceFilter]);
  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [view]);

  const handlePredictCollege = () => {
    const r = Number(rank);
    if (isNaN(r) || r < 1) return;

    const queryCats = deriveSeatCategories(caste, region, gender, specials);
    const results = [];

    for (const col of COLLEGES) {
      for (const [brCode, catMap] of Object.entries(col.branches)) {
        if (branchFilter !== "ALL" && brCode !== branchFilter) continue;

        let bestClosing = null;
        let bestSeatCat = null;
        for (const [dataSC, cr] of Object.entries(catMap)) {
          if (!queryCats.some((qc) => seatCatMatches(dataSC, qc))) continue;
          if (bestClosing === null || cr < bestClosing) {
            bestClosing = cr;
            bestSeatCat = dataSC;
          }
        }
        if (bestClosing === null) continue;

        const ratio = r / bestClosing;
        const chance =
          ratio <= 0.6 ? "Safe" : ratio <= 0.85 ? "Good" : ratio <= 1.0 ? "Moderate" : ratio <= 1.25 ? "Low" : "Stretch";

        results.push({
          name: col.name,
          place: col.place,
          type: col.type,
          branch: brCode,
          closing: bestClosing,
          seatCategory: bestSeatCat,
          ratio,
          chance,
          eligible: ratio <= 1.0,
        });
      }
    }

    results.sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return a.closing - b.closing;
    });

    setColResults({
      results,
      rank: r,
      caste,
      region,
      gender,
      specials,
      queryCats: derivedSeatCats,
      branchFilter,
    });
    setSearchTerm("");
    setTypeFilter("All");
    setChanceFilter("All");
    setResultBranch("ALL");
    setPage(1);
    setView("results");
  };

  const copyResults = () => {
    if (!colResults) return;
    const top = eligible.slice(0, 10);
    if (!top.length) {
      setToast("No eligible colleges to copy yet");
      return;
    }
    const text = top
      .map((c, i) => `${i + 1}. ${c.name} (${c.place}) — ${BRANCH_LABELS[c.branch] || c.branch} — Closing: ${c.closing.toLocaleString("en-IN")} [${c.chance}]`)
      .join("\n");
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(
          `TG EAMCET Prediction (${colResults.caste} / ${colResults.region} / ${colResults.gender === "F" ? "Female" : "Male"})\nRank: ${colResults.rank.toLocaleString("en-IN")}\n\n${text}\n\nGenerated at eamcetpro.tech`
        )
        .catch(() => {});
    }
    setToast("Top 10 eligible colleges copied!");
  };

  const shareOnWhatsApp = async () => {
    if (!colResults) return;
    const top = eligible.slice(0, 3);
    const lines = top.length
      ? top.map((c, i) => `${i + 1}. ${c.name} — ${BRANCH_LABELS[c.branch] || c.branch} (${c.chance})`).join("\n")
      : "Check exact closing cutoffs across 177 colleges!";
    const url = buildShareUrl("/predictor", null, { utmSource: "whatsapp_predictor" });
    const text = `🎓 My TG EAPCET College Prediction\nRank: ${colResults.rank.toLocaleString("en-IN")} (${colResults.caste.replace("_", "-")} · ${colResults.region})\n\nTop Matches:\n${lines}\n\nCheck your eligible colleges free:`;
    const mode = await shareNativeOrWhatsApp({ title: "My TG EAPCET College Prediction", text, url });
    if (mode !== "cancelled") setToast("Ready to share on WhatsApp!");
  };

  return (
    <main ref={topRef} className="cp-page">
      <style>{STYLES}</style>

      {/* ── Form View ── */}
      {view === "form" && (
        <>
          {/* Hero */}
          <section className="cp-hero cp-fade">
            <div className="cp-hero-glow" />
            <div style={{ flex: "1 1 320px", minWidth: 0, position: "relative", zIndex: 1 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#c8f751", fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
                <Sparkles size={13} /> TG EAMCET 2024 Official Cutoffs
              </div>
              <h1 style={{ margin: "0 0 8px", fontSize: "clamp(24px, 3.6vw, 32px)", fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1.15 }}>
                Rank &amp; College <span style={{ color: "#c8f751" }}>Predictor</span>
              </h1>
              <p style={{ margin: "0 0 14px", color: "#9a9a9a", fontSize: 13.5, lineHeight: 1.55, maxWidth: 520 }}>
                Check your estimated rank from marks or match exact seat cutoffs across every college, branch, caste, region, and gender — with instant Top-50 PDF export.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="cp-pill"><Building2 size={12} color="#c8f751" /> <span className="cp-num">177</span> Colleges</span>
                <span className="cp-pill"><GraduationCap size={12} color="#7dd3fc" /> <span className="cp-num">21</span> Branches</span>
                <span className="cp-pill"><ShieldCheck size={12} color="#4ade80" /> Exact Closing Ranks</span>
              </div>
            </div>
            <img className="cp-hero-mascot" src="/mascots/predictor-hero.webp" alt="Eamy holding campus map and pointing to college" decoding="async" />
          </section>

          {/* Switcher */}
          <div className="cp-tabs cp-fade">
            <button type="button" className={`cp-tab ${tab === "college" ? "active" : ""}`} onClick={() => setTab("college")}>
              <GraduationCap size={15} /> College Predictor
            </button>
            <button type="button" className={`cp-tab ${tab === "rank" ? "active" : ""}`} onClick={() => setTab("rank")}>
              <Target size={15} /> Rank Predictor
            </button>
          </div>

          {tab === "college" && (
            <CollegeForm
              rank={rank}
              setRank={setRank}
              caste={caste}
              setCaste={setCaste}
              region={region}
              setRegion={setRegion}
              gender={gender}
              setGender={setGender}
              specials={specials}
              setSpecials={setSpecials}
              branchFilter={branchFilter}
              setBranchFilter={setBranchFilter}
              derivedSeatCats={derivedSeatCats}
              onPredict={handlePredictCollege}
            />
          )}

          {tab === "rank" && (
            <RankTab
              score={score}
              setScore={setScore}
              rankCat={rankCat}
              setRankCat={setRankCat}
              rankResult={liveRankResult}
              onGoCollege={(catRank, category) => {
                setRank(String(catRank));
                const map = {
                  OC: "OC", EWS: "EWS", "BC-A": "BC_A", "BC-B": "BC_B", "BC-C": "BC_C",
                  "BC-D": "BC_D", "BC-E": "BC_E", "SC-I": "SC_I", "SC-II": "SC_II", "SC-III": "SC_III", ST: "ST",
                };
                setCaste(map[category] || "OC");
                setTab("college");
              }}
            />
          )}
        </>
      )}

      {/* ── Results View ── */}
      {view === "results" && colResults && (
        <ResultsView
          colResults={colResults}
          allForPage={allForPage}
          pageItems={pageItems}
          page={page}
          totalPages={totalPages}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          chanceFilter={chanceFilter}
          setChanceFilter={setChanceFilter}
          resultBranch={resultBranch}
          setResultBranch={setResultBranch}
          setPage={setPage}
          onBack={() => setView("form")}
          copyResults={copyResults}
          shareOnWhatsApp={shareOnWhatsApp}
        />
      )}

      {toast && <div className="cp-toast">{toast}</div>}
    </main>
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
  const toggleSpecial = (v) => setSpecials((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));
  const isValid = Number(rank) >= 1;

  return (
    <div className="cp-card cp-fade">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(200,247,81,0.12)", border: "1px solid rgba(200,247,81,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#c8f751" }}>
            <SlidersHorizontal size={18} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f5f5f5" }}>Eligibility Matcher</div>
            <div style={{ fontSize: 12, color: "#8c8c8c" }}>Filters exact 2024 closing ranks matching your category</div>
          </div>
        </div>
      </div>

      <div className="cp-form-grid">
        {/* Rank */}
        <div>
          <label className="cp-label">Your EAMCET Rank</label>
          <input
            type="number"
            min="1"
            max="300000"
            placeholder="e.g. 15000"
            value={rank}
            onChange={(e) => setRank(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && isValid && onPredict()}
            className="cp-input cp-num"
            style={{ fontSize: 17, fontWeight: 700 }}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 9 }}>
            {RANK_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`cp-chip-btn cp-num ${Number(rank) === p.value ? "active" : ""}`}
                onClick={() => setRank(String(p.value))}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Caste */}
        <div>
          <label className="cp-label">Caste Category</label>
          <select value={caste} onChange={(e) => setCaste(e.target.value)} className="cp-input cp-select">
            {CASTE_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        {/* Region */}
        <div>
          <label className="cp-label">Local Region</label>
          <div className="cp-choice-row">
            {[
              { v: "OU", l: "OU · Osmania" },
              { v: "UR", l: "UR · Unreserved" },
            ].map(({ v, l }) => (
              <button key={v} type="button" className={`cp-choice ${region === v ? "active" : ""}`} onClick={() => setRegion(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Gender */}
        <div>
          <label className="cp-label">Gender</label>
          <div className="cp-choice-row">
            {[
              { v: "M", l: "Male" },
              { v: "F", l: "Female" },
            ].map(({ v, l }) => (
              <button key={v} type="button" className={`cp-choice ${gender === v ? "active" : ""}`} onClick={() => setGender(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Branch */}
        <div>
          <label className="cp-label">Preferred Branch (Optional)</label>
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="cp-input cp-select">
            <option value="ALL">All Branches ({BRANCHES.length})</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>{BRANCH_LABELS[b] || b}</option>
            ))}
          </select>
        </div>

        {/* Special reservations */}
        <div>
          <label className="cp-label">Special Reservations (Optional)</label>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {[
              { v: "PHO", l: "PH" },
              { v: "NCC", l: "NCC" },
              { v: "SG", l: "Sports" },
              { v: "CAP", l: "CAP" },
            ].map(({ v, l }) => (
              <button
                key={v}
                type="button"
                className={`cp-chip-btn special ${specials.includes(v) ? "active" : ""}`}
                onClick={() => toggleSpecial(v)}
              >
                {specials.includes(v) ? "✓ " : ""}{l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Seat category preview */}
      <div style={{ marginTop: 20, padding: "12px 15px", background: "#111", border: "1px solid #242424", borderRadius: 13, display: "flex", alignItems: "flex-start", gap: 10 }}>
        <Info size={15} color="#7f7f7f" style={{ marginTop: 2, flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: "#9a9a9a", textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 6 }}>
            Checking {derivedSeatCats.length} exact seat {derivedSeatCats.length > 1 ? "categories" : "category"}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {derivedSeatCats.map((sc) => (
              <span key={sc} className="cp-seat-pill">{sc}</span>
            ))}
          </div>
          {gender === "F" && (
            <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 6 }}>
              Female candidates are automatically matched against both GEN and GIRLS seats.
            </div>
          )}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="cp-disclaimer" style={{ marginTop: 16 }}>
        <AlertCircle size={15} color="#fbbf77" style={{ marginTop: 2, flexShrink: 0 }} />
        <p style={{ margin: 0, fontSize: 11.5, color: "#e5be8a", lineHeight: 1.55 }}>
          <strong>Disclaimer:</strong> Above predictions use 2024 TG EAMCET closing cutoffs for guidance only and may not be accurate every time. Actual allotments depend on counselling choices, seat matrix changes, and current merit ranks.
        </p>
      </div>

      <button
        type="button"
        className="cp-btn-lime"
        onClick={onPredict}
        disabled={!isValid}
        style={{ width: "100%", marginTop: 20, padding: "14px 20px", fontSize: 15 }}
      >
        <GraduationCap size={18} />
        Find Eligible Colleges
        <ChevronRight size={17} />
      </button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// RANK PREDICTOR TAB
// ══════════════════════════════════════════════════════════════════════════════
function RankTab({ score, setScore, rankCat, setRankCat, rankResult, onGoCollege }) {
  const numScore = Math.max(0, Math.min(160, Number(score) || 0));
  const tier = rankResult ? getTierInfo(rankResult.catRank) : null;

  return (
    <div className="cp-fade">
      <div className="cp-rank-grid">
        {/* Interactive Score Input */}
        <div className="cp-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(200,247,81,0.12)", border: "1px solid rgba(200,247,81,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#c8f751" }}>
              <Target size={19} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#f5f5f5" }}>Live Rank Estimator</div>
              <div style={{ fontSize: 12, color: "#8c8c8c" }}>Slide or type your expected marks out of 160</div>
            </div>
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <label className="cp-label" style={{ marginBottom: 0 }}>Expected Score</label>
              <span className="cp-num" style={{ fontSize: 13, fontWeight: 800, color: "#c8f751" }}>
                {numScore} <span style={{ color: "#7f7f7f" }}>/ 160</span>
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="160"
              value={numScore}
              onChange={(e) => setScore(e.target.value)}
              className="cp-slider"
              aria-label="Expected EAMCET score slider"
              style={{
                background: `linear-gradient(to right, #c8f751 0%, #c8f751 ${(numScore / 160) * 100}%, #262626 ${(numScore / 160) * 100}%, #262626 100%)`,
                marginBottom: 14,
              }}
            />
            <input
              type="number"
              min="0"
              max="160"
              placeholder="e.g. 112"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="cp-input cp-num"
              style={{ fontSize: 20, fontWeight: 800 }}
            />
          </div>

          <div>
            <label className="cp-label">Caste Category</label>
            <select value={rankCat} onChange={(e) => setRankCat(e.target.value)} className="cp-input cp-select">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="cp-disclaimer" style={{ marginTop: "auto" }}>
            <AlertCircle size={15} color="#fbbf77" style={{ marginTop: 2, flexShrink: 0 }} />
            <p style={{ margin: 0, fontSize: 11.5, color: "#e5be8a", lineHeight: 1.55 }}>
              <strong>Disclaimer:</strong> Predicted ranks are estimates based on 2024 historical data and may not be accurate every time. Actual rank depends on shift normalization and paper difficulty.
            </p>
          </div>
        </div>

        {/* Live Outcome Card */}
        <div
          className="cp-card"
          style={{
            background: "linear-gradient(155deg, #1b2210 0%, #141414 68%)",
            borderColor: rankResult ? "rgba(200,247,81,0.4)" : "#262626",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 18,
          }}
        >
          {rankResult ? (
            <>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#c8f751", textTransform: "uppercase", letterSpacing: ".09em", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Award size={14} /> Estimated Outcome
                  </span>
                  <Chip label={tier.tag} color={tier.color} bg={`${tier.color}1a`} border={`${tier.color}44`} />
                </div>

                <div style={{ fontSize: 12, color: "#9a9a9a", marginBottom: 4 }}>
                  Estimated {rankResult.category} Rank
                </div>
                <div className="cp-num" style={{ fontSize: "clamp(40px, 6vw, 56px)", fontWeight: 800, color: "#c8f751", letterSpacing: "-0.03em", lineHeight: 1 }}>
                  ~{rankResult.catRank.toLocaleString("en-IN")}
                </div>

                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 14, background: "rgba(255,255,255,0.05)", border: "1px solid #2b2b2b", borderRadius: 99, padding: "5px 12px", fontSize: 12, color: "#d4d4d4" }}>
                  <span>Score:</span>
                  <strong className="cp-num" style={{ color: "#fff" }}>{rankResult.score} / 160</strong>
                </div>

                <p style={{ margin: "16px 0 0", fontSize: 13.5, color: "#d4d4d4", lineHeight: 1.6 }}>
                  {tier.msg}
                </p>
              </div>

              <button
                type="button"
                className="cp-btn-lime"
                style={{ width: "100%", padding: "13px 18px" }}
                onClick={() => onGoCollege(rankResult.catRank, rankResult.category)}
              >
                Explore Eligible Colleges <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "36px 12px", margin: "auto" }}>
              <img src="/mascots/predictor-hero.webp" alt="Enter score to predict rank" decoding="async" style={{ height: 112, margin: "0 auto 12px", display: "block" }} />
              <div style={{ fontSize: 16, fontWeight: 800, color: "#f5f5f5", marginBottom: 5 }}>Enter a score (0–160)</div>
              <div style={{ fontSize: 13, color: "#8c8c8c" }}>Your estimated category rank updates instantly.</div>
            </div>
          )}
        </div>
      </div>

      {/* Reference Table */}
      <div className="cp-card" style={{ marginTop: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
          <Award size={15} color="#c8f751" />
          <span style={{ fontSize: 11.5, fontWeight: 800, color: "#cfcfcf", textTransform: "uppercase", letterSpacing: ".08em" }}>
            2024 Score vs Rank Reference (Engineering)
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))", gap: 8 }}>
          {SCORE_BANDS.map((band) => {
            const isMatch = rankResult && rankResult.score >= band.min && rankResult.score <= band.max;
            return (
              <button
                key={band.score}
                type="button"
                onClick={() => setScore(String(Math.round((band.min + band.max) / 2)))}
                style={{
                  background: isMatch ? "rgba(200,247,81,0.14)" : "#111",
                  border: `1px solid ${isMatch ? "#c8f751" : "#242424"}`,
                  borderRadius: 11,
                  padding: "10px 12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "border-color .15s",
                }}
              >
                <span className="cp-num" style={{ fontSize: 12, fontWeight: 800, color: "#c8f751" }}>{band.score}</span>
                <span className="cp-num" style={{ fontSize: 11, color: isMatch ? "#fff" : "#8c8c8c", fontWeight: 600 }}>{band.rank}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// RESULTS VIEW
// ══════════════════════════════════════════════════════════════════════════════
function ResultsView({
  colResults, allForPage, pageItems, page, totalPages,
  searchTerm, setSearchTerm, typeFilter, setTypeFilter,
  chanceFilter, setChanceFilter, resultBranch, setResultBranch,
  setPage, onBack, copyResults, shareOnWhatsApp,
}) {
  const branchesInResults = useMemo(() => {
    const s = new Set(colResults.results.map((c) => c.branch));
    return [...s].sort();
  }, [colResults]);

  const counts = useMemo(() => {
    const r = colResults.results;
    return {
      eligible: r.filter((c) => c.eligible).length,
      Safe: r.filter((c) => c.chance === "Safe").length,
      Good: r.filter((c) => c.chance === "Good").length,
      Stretch: r.filter((c) => !c.eligible).length,
      total: r.length,
    };
  }, [colResults]);

  // Top 50 PDF Report (branded with eamcetpro.tech + disclaimer)
  const downloadPDF = () => {
    const top50 = allForPage.slice(0, 50);
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to download/print the PDF report.");
      return;
    }

    const casteText = colResults.caste.replace("_", "-");
    const genderText = colResults.gender === "F" ? "Female" : "Male";
    const specialsText = colResults.specials?.length > 0 ? colResults.specials.join(", ") : "None";

    const rowsHtml = top50
      .map(
        (c, i) => `
      <tr style="border-bottom: 1px solid #e2e8f0; ${!c.eligible ? "background-color: #fffaf0;" : ""}">
        <td style="padding: 9px 8px; text-align: center; font-weight: bold; color: #475569;">${i + 1}</td>
        <td style="padding: 9px 8px; font-weight: 600; color: #0f172a;">${c.name}</td>
        <td style="padding: 9px 8px; color: #475569;">${c.place}</td>
        <td style="padding: 9px 8px; font-weight: 500; color: #0f172a;">${BRANCH_LABELS[c.branch] || c.branch}</td>
        <td style="padding: 9px 8px; font-family: monospace; font-size: 13px; text-align: right; font-weight: bold;">${c.closing.toLocaleString("en-IN")}</td>
        <td style="padding: 9px 8px; text-align: center;">
          <span style="display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; background-color: ${
            c.chance === "Safe" ? "#f0fdf4" : c.chance === "Good" ? "#eff6ff" : c.chance === "Moderate" ? "#fffbeb" : c.chance === "Low" ? "#fff7ed" : "#fef2f2"
          }; color: ${
            c.chance === "Safe" ? "#16a34a" : c.chance === "Good" ? "#2563eb" : c.chance === "Moderate" ? "#d97706" : c.chance === "Low" ? "#ea580c" : "#dc2626"
          };">${c.chance}</span>
        </td>
      </tr>`
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>TG EAMCET Top 50 Predicted Colleges - EAMCET Pro</title>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; color: #1e293b; margin: 0; padding: 36px; line-height: 1.5; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 18px; margin-bottom: 26px; }
            .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 26px; }
            .meta-label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: .5px; }
            .meta-val { font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 2px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            th { background: #f1f5f9; color: #475569; font-size: 11px; text-transform: uppercase; padding: 11px 8px; border-bottom: 2px solid #cbd5e1; }
            td { font-size: 12.5px; }
            .disclaimer { background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 14px 18px; page-break-inside: avoid; }
            .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <img src="${window.location.origin}/logo-black.png" alt="EAMCET Pro" style="height:34px;display:block;margin-bottom:8px;">
              <div style="font-size:24px;font-weight:800;letter-spacing:0.02em;">EAMCET PRO</div>
              <div style="font-size:12px;color:#64748b;">TG EAMCET College Predictor Report · <strong>eamcetpro.tech</strong></div>
            </div>
            <div style="text-align:right;font-size:12px;color:#64748b;">
              Generated: ${new Date().toLocaleDateString()}<br>
              Source: 2024 Official Allotment Cutoffs
            </div>
          </div>
          <div class="meta-grid">
            <div><div class="meta-label">Student Rank</div><div class="meta-val" style="font-family:monospace;">${colResults.rank.toLocaleString("en-IN")}</div></div>
            <div><div class="meta-label">Caste Category</div><div class="meta-val">${casteText}</div></div>
            <div><div class="meta-label">Region &amp; Gender</div><div class="meta-val">${colResults.region} · ${genderText}</div></div>
            <div><div class="meta-label">Special Quotas</div><div class="meta-val">${specialsText}</div></div>
          </div>
          <h2 style="font-size:15px;margin-bottom:12px;border-left:4px solid #0f172a;padding-left:10px;">Top 50 Predicted College Allocations</h2>
          <table>
            <thead>
              <tr>
                <th style="width:6%;text-align:center;">#</th>
                <th style="width:42%;text-align:left;">College Name</th>
                <th style="width:14%;text-align:left;">Place</th>
                <th style="width:16%;text-align:left;">Branch</th>
                <th style="width:12%;text-align:right;">Cutoff Rank</th>
                <th style="width:10%;text-align:center;">Chance</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="disclaimer">
            <div style="font-size:12.5px;font-weight:700;color:#b45309;margin-bottom:4px;">Disclaimer</div>
            <p style="font-size:11px;color:#92400e;margin:0;line-height:1.55;">
              Predicted college allotments are based strictly on 2024 TG EAMCET official last-round closing ranks and may not be accurate every time. Intended for counselling preparation only. Actual allocations depend on seat matrix updates, student preferences, and real-time merit ranks. Generated by eamcetpro.tech.
            </p>
          </div>
          <div class="footer">eamcetpro.tech · EAMCET Pro College Predictor Report</div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="cp-slide">
      {/* Results Header */}
      <div className="cp-card" style={{ background: "linear-gradient(135deg, #171e0e 0%, #141414 60%)", borderColor: "rgba(200,247,81,0.28)", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button type="button" className="cp-btn-ghost" onClick={onBack}>
              <ArrowLeft size={14} /> Modify Search
            </button>
            <div>
              <div style={{ fontSize: 19, fontWeight: 800, color: "#fff" }}>
                Matches for Rank <span className="cp-num" style={{ color: "#c8f751" }}>{colResults.rank.toLocaleString("en-IN")}</span>
              </div>
              <div style={{ fontSize: 12, color: "#9a9a9a", marginTop: 2 }}>
                {colResults.caste.replace("_", "-")} · {colResults.region} · {colResults.gender === "F" ? "Female" : "Male"}
                {colResults.specials?.length > 0 && ` · ${colResults.specials.join(", ")}`}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="cp-btn-ghost" onClick={copyResults}>
              <Copy size={14} /> Copy Top 10
            </button>
            <button
              type="button"
              className="cp-btn-ghost"
              onClick={shareOnWhatsApp}
              style={{ borderColor: "rgba(74,222,128,0.45)", color: "#4ade80", background: "rgba(74,222,128,0.08)" }}
            >
              <Share2 size={14} /> Share on WhatsApp
            </button>
            <button type="button" className="cp-btn-lime" style={{ padding: "9px 15px", fontSize: 12.5 }} onClick={downloadPDF}>
              <Download size={14} /> Export PDF (Top 50)
            </button>
          </div>
        </div>

        {/* Clickable KPI filter cards */}
        <div className="cp-kpi-row">
          {[
            { id: "All", label: "Total Matches", val: counts.total, color: "#f4f4f4" },
            { id: "Safe", label: "Safe Seats", val: counts.Safe, color: "#4ade80" },
            { id: "Good", label: "Good Chance", val: counts.Good, color: "#c8f751" },
            { id: "Stretch", label: "Stretch Options", val: counts.Stretch, color: "#f87171" },
          ].map((k) => (
            <button
              key={k.id}
              type="button"
              className={`cp-kpi-btn ${chanceFilter === k.id ? "active" : ""}`}
              onClick={() => setChanceFilter(k.id)}
            >
              <div className="cp-num" style={{ fontSize: 22, fontWeight: 800, color: k.color, lineHeight: 1 }}>{k.val}</div>
              <div style={{ fontSize: 10.5, color: "#8c8c8c", fontWeight: 700, textTransform: "uppercase", marginTop: 4 }}>{k.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Compact Filters Bar */}
      <div className="cp-card" style={{ padding: "14px 16px", marginBottom: 14, display: "flex", flexDirection: "column", gap: 11 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.6fr 0.7fr 0.9fr", gap: 9 }} className="cp-res-filter-grid">
          <div style={{ position: "relative" }}>
            <Search size={14} color="#7f7f7f" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
            <input
              type="text"
              placeholder="Search college, city, or branch…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cp-input"
              style={{ padding: "9px 32px 9px 35px", fontSize: 13 }}
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm("")} style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#888", cursor: "pointer", padding: 2 }} aria-label="Clear search">
                <X size={13} />
              </button>
            )}
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="cp-input cp-select" style={{ padding: "9px 30px 9px 11px", fontSize: 12.5 }}>
            {["All", "Govt", "Private-Aided", "Private", "Deemed"].map((t) => (
              <option key={t} value={t}>{t === "All" ? "All Types" : t}</option>
            ))}
          </select>
          <select value={resultBranch} onChange={(e) => setResultBranch(e.target.value)} className="cp-input cp-select" style={{ padding: "9px 30px 9px 11px", fontSize: 12.5 }}>
            <option value="ALL">All Branches ({branchesInResults.length})</option>
            {branchesInResults.map((b) => (
              <option key={b} value={b}>{BRANCH_LABELS[b] || b}</option>
            ))}
          </select>
        </div>
        <style>{`@media (max-width: 720px) { .cp-res-filter-grid { grid-template-columns: 1fr !important; } }`}</style>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: "#6f6f6f", textTransform: "uppercase", marginRight: 2 }}>Chance:</span>
          {["All", "Safe", "Good", "Moderate", "Low", "Stretch"].map((c) => (
            <button key={c} type="button" className={`cp-chip-btn ${chanceFilter === c ? "active" : ""}`} onClick={() => setChanceFilter(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Count Info */}
      <div className="cp-num" style={{ fontSize: 12, color: "#8c8c8c", marginBottom: 10, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <span>
          Showing <strong style={{ color: "#f4f4f4" }}>{allForPage.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, allForPage.length)}</strong> of <strong style={{ color: "#f4f4f4" }}>{allForPage.length}</strong> matches
        </span>
        {totalPages > 1 && <span>Page {page} of {totalPages}</span>}
      </div>

      {/* Cards */}
      {pageItems.length > 0 ? (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {pageItems.map((col, i) => {
              const globalIdx = (page - 1) * PAGE_SIZE + i;
              const isFirstStretch = !col.eligible && (i === 0 || pageItems[i - 1]?.eligible);
              return (
                <div key={`${col.name}-${col.branch}-${globalIdx}`}>
                  {isFirstStretch && (
                    <div className="cp-divider">
                      <span>Stretch — cutoff was stricter than your rank</span>
                    </div>
                  )}
                  <CollegeCard col={col} rank={colResults.rank} />
                </div>
              );
            })}
          </div>
          {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        </>
      ) : (
        <div className="cp-card" style={{ textAlign: "center", padding: "48px 20px", borderStyle: "dashed" }}>
          <div style={{ fontSize: 14, color: "#969696", marginBottom: 10 }}>No colleges match your current filters.</div>
          <button type="button" className="cp-btn-ghost" onClick={() => { setSearchTerm(""); setTypeFilter("All"); setChanceFilter("All"); setResultBranch("ALL"); }}>
            Reset Filters
          </button>
        </div>
      )}

      {/* Disclaimer */}
      <div className="cp-disclaimer" style={{ marginTop: 24 }}>
        <AlertCircle size={16} color="#fbbf77" style={{ marginTop: 2, flexShrink: 0 }} />
        <p style={{ margin: 0, fontSize: 11.5, color: "#e5be8a", lineHeight: 1.6 }}>
          <strong>Disclaimer:</strong> Predicted allotments are based strictly on 2024 TG EAMCET official last-round closing ranks and may not be accurate every time. Actual allocations vary by student choices, seat matrix updates, and counselling dynamics. EAMCET Pro does not guarantee admission.
        </p>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// COLLEGE CARD
// ══════════════════════════════════════════════════════════════════════════════
function CollegeCard({ col, rank }) {
  const cs = CHANCE_STYLE[col.chance] || CHANCE_STYLE.Stretch;
  const tc = TYPE_COLORS[col.type] || TYPE_COLORS.Private;
  const diff = col.closing - rank;
  // Comfort bar: 100% when rank is way better than closing, tapering down near/past cutoff
  const comfortPct = col.eligible
    ? Math.max(35, Math.min(100, Math.round((1 - (rank / col.closing) * 0.65) * 100)))
    : Math.max(12, Math.min(34, Math.round((col.closing / rank) * 38)));

  return (
    <div className={`cp-col-card ${col.eligible ? "" : "stretch"}`}>
      <div className="cp-col-top">
        <div style={{ width: 42, height: 42, borderRadius: 12, background: cs.bg, border: `1px solid ${cs.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Building2 size={19} color={cs.color} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 6 }}>
            <Chip label={col.type} {...tc} />
            <Chip label={col.chance} bg={cs.bg} color={cs.color} border={cs.border} />
            <Chip label={BRANCH_LABELS[col.branch] || col.branch} bg="#222" color="#e5e5e5" border="#303030" />
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 800, color: "#f6f6f6", lineHeight: 1.32, marginBottom: 5 }}>
            {col.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, color: "#8c8c8c" }}>
              <MapPin size={11} /> {col.place}
            </span>
            <span className="cp-seat-pill">{col.seatCategory}</span>
          </div>
        </div>

        <div className="cp-col-rank">
          <div>
            <div style={{ fontSize: 9.5, color: "#7f7f7f", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>
              Closing Rank
            </div>
            <div className="cp-num" style={{ fontSize: 21, fontWeight: 800, color: "#f4f4f4", lineHeight: 1.15 }}>
              {col.closing.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="cp-num" style={{ fontSize: 11, color: cs.color, fontWeight: 700, marginTop: 2 }}>
            {diff >= 0 ? `+${diff.toLocaleString("en-IN")} buffer` : `${Math.abs(diff).toLocaleString("en-IN")} over`}
          </div>
        </div>
      </div>

      {/* Subtle cutoff margin visual bar */}
      <div style={{ marginTop: 11, height: 4, borderRadius: 99, background: "#232323", overflow: "hidden" }}>
        <div style={{ width: `${comfortPct}%`, height: "100%", borderRadius: 99, background: cs.color, transition: "width .4s ease" }} />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGINATION
// ══════════════════════════════════════════════════════════════════════════════
function Pagination({ page, totalPages, onPageChange }) {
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
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 22, flexWrap: "wrap" }}>
      <button type="button" className="cp-pg-btn" onClick={() => onPageChange(page - 1)} disabled={page === 1} aria-label="Previous page">
        <ChevronLeft size={15} />
      </button>
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`e-${i}`} style={{ fontSize: 13, color: "#6f6f6f", padding: "0 4px" }}>…</span>
        ) : (
          <button key={p} type="button" className={`cp-pg-btn ${page === p ? "active" : ""}`} onClick={() => onPageChange(p)}>
            {p}
          </button>
        )
      )}
      <button type="button" className="cp-pg-btn" onClick={() => onPageChange(page + 1)} disabled={page === totalPages} aria-label="Next page">
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
