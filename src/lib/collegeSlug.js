// ============================================================
//  collegeSlug.js — Deterministic URL slugs for all 177
//  TG EAPCET colleges in predictorData.js. Shared identically
//  by React routes (/colleges/:slug) and scripts/generate-seo.mjs.
// ============================================================

export const BRANCH_LABELS = {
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

export const SCORE_BANDS = [
  { min: 155, max: 160, score: "155–160", rank: "Top 20", tier: "JNTUH / OU · CSE (Top Choice)" },
  { min: 150, max: 154, score: "150–154", rank: "20–130", tier: "JNTUH / OU · CSE / CSM" },
  { min: 145, max: 149, score: "145–149", rank: "130–320", tier: "JNTUH / OU · CSE / CSM" },
  { min: 140, max: 144, score: "140–144", rank: "320–600", tier: "JNTUH / OU / CBIT · CSE" },
  { min: 135, max: 139, score: "135–139", rank: "600–1K", tier: "JNTUH / CBIT / VNR · CSE" },
  { min: 130, max: 134, score: "130–134", rank: "1K–1.6K", tier: "CBIT / VNR / Vasavi · CSE" },
  { min: 125, max: 129, score: "125–129", rank: "1.6K–2.4K", tier: "CBIT / VNR / Vasavi · CSE / CSM" },
  { min: 120, max: 124, score: "120–124", rank: "2.4K–3.4K", tier: "CBIT / VNR / Vasavi · CSE / IT" },
  { min: 115, max: 119, score: "115–119", rank: "3.4K–4.7K", tier: "Vasavi / GRIET / CVR · CSE / IT" },
  { min: 110, max: 114, score: "110–114", rank: "4.7K–6.4K", tier: "GRIET / CVR / MGIT · CSE / ECE" },
  { min: 105, max: 109, score: "105–109", rank: "6.4K–8.5K", tier: "GRIET / CVR / BVRIT · CSE / ECE" },
  { min: 100, max: 104, score: "100–104", rank: "8.5K–11.2K", tier: "BVRIT / KMIT / VJIT · CSE / IT" },
  { min: 95, max: 99, score: "95–99", rank: "11.2K–14.5K", tier: "Top Hyd Private · CSE / ECE" },
  { min: 90, max: 94, score: "90–94", rank: "14.5K–18.8K", tier: "Top Hyd & Warangal Private · ECE / IT" },
  { min: 85, max: 89, score: "85–89", rank: "18.8K–24.5K", tier: "Established Private · CSE / ECE" },
  { min: 80, max: 84, score: "80–84", rank: "24.5K–32K", tier: "Established Private · ECE / EEE" },
  { min: 75, max: 79, score: "75–79", rank: "32K–42K", tier: "Wide Private Engineering Options" },
  { min: 70, max: 74, score: "70–74", rank: "42K–55K", tier: "Wide Private Engineering Options" },
  { min: 65, max: 69, score: "65–69", rank: "55K–72K", tier: "State Private & Core Branches" },
  { min: 60, max: 64, score: "60–64", rank: "72K–93K", tier: "Core & Regional Engineering" },
  { min: 55, max: 59, score: "55–59", rank: "93K–1.18L", tier: "Regional Engineering Colleges" },
  { min: 50, max: 54, score: "50–54", rank: "1.18L–1.48L", tier: "Regional Engineering Colleges" },
  { min: 45, max: 49, score: "45–49", rank: "1.48L–1.78L", tier: "Explore 177 Colleges in Predictor" },
  { min: 40, max: 44, score: "40–44", rank: "1.78L–2.12L", tier: "Explore 177 Colleges in Predictor" },
  { min: 0, max: 39, score: "< 40", rank: "> 2.12L", tier: "Explore 177 Colleges in Predictor" },
];

export function slugifyText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function titleCaseCollege(name) {
  const keepUpper = new Set([
    "JNTUH", "OU", "CBIT", "VNR", "VJIET", "GRIET", "CVR", "BVRIT", "KMIT",
    "MGIT", "MVSR", "SNIST", "IIIT", "NIT", "IIT", "TS", "TG", "IT", "CSE",
    "ECE", "EEE", "AI", "ML", "UG", "PG", "MTECH", "BTECH", "CMRTC", "CMREC",
    "VJIT", "BVRM", "GNI", "GNITS", "IARE", "MLRIT", "MLRITM", "VCE", "KU",
  ]);
  const keepLower = new Set(["of", "and", "for", "in", "at", "the", "to"]);
  return String(name || "")
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      const bare = word.replace(/[^A-Za-z0-9]/g, "");
      const upper = bare.toUpperCase();
      const lower = bare.toLowerCase();
      if (keepUpper.has(upper)) return word.toUpperCase();
      if (idx > 0 && keepLower.has(lower)) return word.toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/**
 * Returns every college annotated with a unique URL-safe `slug` and `displayName`.
 */
export function buildIndexedColleges(colleges = []) {
  const seen = new Map();
  return colleges.map((college) => {
    const base = slugifyText(college.name) || "college";
    const placeSlug = slugifyText(college.place);
    let slug = base;
    if (seen.has(slug)) {
      slug = placeSlug && !base.endsWith(placeSlug) ? `${base}-${placeSlug}` : `${base}-${seen.get(slug) + 1}`;
    }
    let counter = 2;
    while (seen.has(slug)) {
      slug = `${base}-${counter++}`;
    }
    seen.set(slug, 1);
    return {
      ...college,
      slug,
      displayName: titleCaseCollege(college.name),
      placeTitle: titleCaseCollege(college.place),
    };
  });
}

/**
 * Extracts compact cutoff summary rows for a college's branches
 * (OC Boys/Girls OU, BC-D OU, SC OU, ST OU, plus best closing rank overall).
 */
export function summarizeCollegeCutoffs(college) {
  const branchesObj = college?.branches || {};
  const rows = [];
  for (const [code, cats] of Object.entries(branchesObj)) {
    if (!cats || typeof cats !== "object") continue;
    const allNums = Object.values(cats).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    if (!allNums.length) continue;

    const pick = (...keys) => {
      for (const k of keys) {
        const v = Number(cats[k]);
        if (Number.isFinite(v) && v > 0) return v;
      }
      return null;
    };

    const ocBoys = pick("OC_GEN_OU", "OC_GEN_UR");
    const ocGirls = pick("OC_GIRLS_OU", "OC_GIRLS_UR");
    const ews = pick("EWS_GEN_OU", "EWS_GEN_UR");
    const bcB = pick("BC_B_GEN_OU", "BC_B_GEN_UR");
    const bcD = pick("BC_D_GEN_OU", "BC_D_GEN_UR");
    const sc = pick("SC_I_GEN_OU", "SC_II_GEN_OU", "SC_III_GEN_OU", "SC_GEN_OU", "SC_II_GEN_UR");
    const st = pick("ST_GEN_OU", "ST_GEN_UR", "ST_GIRLS_OU", "ST_GIRLS_UR");
    const best = Math.min(...allNums);

    rows.push({
      code,
      label: BRANCH_LABELS[code] || code,
      best,
      ocBoys,
      ocGirls,
      ews,
      bcB,
      bcD,
      sc,
      st,
      categoriesCount: allNums.length,
    });
  }
  rows.sort((a, b) => (a.ocBoys || a.best) - (b.ocBoys || b.best));
  const bestOverall = rows.length ? Math.min(...rows.map((r) => r.ocBoys || r.best)) : null;
  return { rows, bestOverall };
}
