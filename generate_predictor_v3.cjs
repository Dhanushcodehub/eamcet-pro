/**
 * generate_predictor_v3.cjs
 *
 * Reads rankdata/data.js and generates src/data/predictorData.js
 *
 * KEY CHANGE vs v2:
 *   Uses the EXACT "Seat Category" string from the dataset as the key.
 *   e.g. "OC_GEN_OU", "BC_D_GIRLS_OU", "SC_II_PHO_UR", "EWS_GEN_OU"
 *   This preserves region (OU/UR), gender quota (GEN/GIRLS), and
 *   special reservations (PHO, NCC, CAP, SPORTS) instead of collapsing
 *   them all into 10 broad categories.
 *
 * Output shape per college branch:
 *   CSE: {
 *     "OC_GEN_OU": 15000,
 *     "OC_GIRLS_OU": 18000,
 *     "BC_D_GEN_OU": 42000,
 *     ...
 *   }
 *
 * Closing rank = MAX(Rank) for each (College, Branch, SeatCategory) group.
 */

const fs   = require('fs');
const path = require('path');

// ── 1. Load raw data ──────────────────────────────────────────────────────────
console.log('⏳  Reading rankdata/data.js …');
const rawPath = path.join(__dirname, 'rankdata', 'data.js');
let rawText = fs.readFileSync(rawPath, 'utf8');
rawText = rawText.replace(/^const data\s*=\s*/, '').replace(/;?\s*$/, '');

let allRows;
try {
  allRows = JSON.parse(rawText);
} catch {
  const fn = new Function('return ' + rawText);
  allRows = fn();
}
console.log(`✅  Loaded ${allRows.length} rows`);

// ── 2. Branch full name → short code ─────────────────────────────────────────
function getBranchCode(name) {
  if (!name) return null;
  const u = name.trim().toUpperCase();
  if (u === 'CIVIL ENGINEERING') return 'CIVIL';
  if (u === 'COMPUTER SCIENCE AND ENGINEERING') return 'CSE';
  if (u === 'ELECTRONICS AND COMMUNICATION ENGINEERING') return 'ECE';
  if (u === 'ELECTRICAL AND ELECTRONICS ENGINEERING') return 'EEE';
  if (u === 'MECHANICAL ENGINEERING') return 'MECH';
  if (u.includes('DATA SCIENCE') && u.includes('COMPUTER SCIENCE')) return 'CSD';
  if (u.includes('ARTIFICIAL INTELLIGENCE') && u.includes('MACHINE LEARNING') && u.includes('COMPUTER SCIENCE')) return 'CSM';
  if (u.includes('CYBER SECURITY')) return 'CSC';
  if (u.includes('INTERNET OF THINGS')) return 'CIC';
  if (u.includes('COMPUTER SCIENCE AND BUSINESS')) return 'CSBS';
  if (u.includes('ARTIFICIAL INTELLIGENCE AND DATA SCIENCE')) return 'AID';
  if (u.includes('ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING')) return 'AIM';
  if (u.includes('COMPUTER SCIENCE') && u.includes('INFORMATION TECHNOLOGY')) return 'CSIT';
  if (u.includes('ELECTRONICS AND INSTRUMENTATION')) return 'EIE';
  if (u.includes('ELECTRONICS AND COMPUTER')) return 'ECM';
  if (u.includes('INFORMATION TECHNOLOGY')) return 'IT';
  if (u.includes('CHEMICAL')) return 'CHEM';
  if (u.includes('MINING')) return 'MINE';
  if (u.includes('METALLURGI')) return 'MET';
  if (u.includes('AERONAUTI')) return 'AERO';
  if (u.includes('BIOTECH')) return 'BT';
  if (u.includes('PETROLEUM')) return 'PET';
  if (u.includes('FOOD')) return 'FT';
  if (u.includes('PHARMA')) return 'PHARM';
  // Broad fallbacks — ORDER MATTERS (more specific above)
  if (u.includes('COMPUTER SCIENCE')) return 'CSE';
  if (u.includes('ELECTRONICS AND COMMUNICATION')) return 'ECE';
  if (u.includes('ELECTRICAL')) return 'EEE';
  if (u.includes('MECHANICAL') && u.includes('PRODUCTION')) return 'MECH';
  if (u.includes('MECHANICAL')) return 'MECH';
  if (u.includes('CIVIL')) return 'CIVIL';
  return null;
}

// ── 3. Parse college string: "CODE - FULL NAME, PLACE" ───────────────────────
function parseCollege(raw) {
  if (!raw) return null;
  const dash = raw.indexOf(' - ');
  if (dash === -1) return { code: raw.trim(), fullName: raw.trim(), place: 'Telangana' };
  const code = raw.substring(0, dash).trim();
  const rest = raw.substring(dash + 3).trim();
  const lastComma = rest.lastIndexOf(',');
  if (lastComma === -1) return { code, fullName: rest, place: 'Telangana' };
  return {
    code,
    fullName: rest.substring(0, lastComma).trim(),
    place:    rest.substring(lastComma + 1).trim(),
  };
}

// ── 4. Guess institution type ─────────────────────────────────────────────────
function getType(fullName) {
  const u = fullName.toUpperCase();
  if (u.includes('GOVERNMENT') || u.includes('GOVT') || u.includes('UNIVERSITY COLLEGE OF ENG')) return 'Govt';
  if (u.includes('JNTU') && !u.includes('PRIVATE')) return 'Govt';
  if (u.includes('NIT ') || u.includes('IIT ')) return 'Central Govt';
  if (['KL ', 'KONERU', 'SRM', 'MALLA REDDY UNIVERSITY', 'ANURAG UNIVERSITY', 'VIGNAN',
       'SR UNIVERSITY', 'MAHINDRA', 'AVANTHI', 'VIT ', 'WOXSEN'].some(k => u.includes(k))) return 'Deemed';
  if (['VASAVI', 'CBIT', 'CHAITANYA BHARATHI', 'MVSR', 'MAHATMA GANDHI INST', 'MGIT',
       'MUFFAKHAM JAH', 'G NARAYANAMMA', 'STANLEY', 'JAYAMUKHI'].some(k => u.includes(k))) return 'Private-Aided';
  return 'Private';
}

// ── 5. Aggregate: agg[collegeCode][branchCode][seatCategory] = maxRank ────────
const agg = {};
const allSeatCats = new Set();
let skipped = 0;

for (const row of allRows) {
  const rankVal = row['Rank'];
  // Skip header rows and non-numeric ranks
  if (!rankVal || typeof rankVal !== 'number') { skipped++; continue; }
  const rank = Math.round(rankVal);

  const seatCat = (row['Seat Category'] || '').trim();
  if (!seatCat || seatCat.length < 3) { skipped++; continue; }

  const branchCode = getBranchCode(row['Branch']);
  if (!branchCode) continue;

  const parsed = parseCollege(row['College']);
  if (!parsed) continue;

  allSeatCats.add(seatCat);

  const cc = parsed.code;
  if (!agg[cc]) agg[cc] = { info: parsed, branches: {} };
  if (!agg[cc].branches[branchCode]) agg[cc].branches[branchCode] = {};

  const prev = agg[cc].branches[branchCode][seatCat] || 0;
  agg[cc].branches[branchCode][seatCat] = Math.max(prev, rank);
}
console.log(`Skipped ${skipped} header/non-numeric rows`);
console.log(`Found ${allSeatCats.size} unique seat categories`);

// ── 6. Build final colleges array ─────────────────────────────────────────────
const colleges = [];

for (const [, val] of Object.entries(agg)) {
  const { info, branches } = val;
  const branchesOut = {};

  for (const [br, cats] of Object.entries(branches)) {
    if (Object.keys(cats).length > 0) {
      // Sort seat cats within each branch for compact output
      const sorted = {};
      Object.keys(cats).sort().forEach(k => { sorted[k] = cats[k]; });
      branchesOut[br] = sorted;
    }
  }

  if (Object.keys(branchesOut).length === 0) continue;

  colleges.push({
    name:     info.fullName,
    place:    info.place,
    type:     getType(info.fullName),
    branches: branchesOut,
  });
}

// Sort: Govt first, then alphabetical
const TYPE_ORDER = { 'Govt': 0, 'Central Govt': 0, 'Private-Aided': 1, 'Deemed': 2, 'Private': 3 };
colleges.sort((a, b) => {
  const d = (TYPE_ORDER[a.type] ?? 4) - (TYPE_ORDER[b.type] ?? 4);
  return d !== 0 ? d : a.name.localeCompare(b.name);
});

console.log(`Total colleges: ${colleges.length}`);

// ── 7. Collect branch codes and seat categories ───────────────────────────────
const allBranches = new Set();
for (const c of colleges) Object.keys(c.branches).forEach(b => allBranches.add(b));
const branchesSorted    = [...allBranches].sort();
const seatCatsSorted    = [...allSeatCats].sort();

console.log(`Branches: ${branchesSorted.join(', ')}`);
console.log(`\nAll seat categories (${seatCatsSorted.length}):`);
seatCatsSorted.forEach(s => console.log('  ', s));

// ── 8. Serialize ──────────────────────────────────────────────────────────────
function serializeBranches(branches) {
  // sort branches by best OC_GEN closing rank (or first available seat cat)
  const entries = Object.entries(branches).sort(([, a], [, b]) => {
    const aOC = a['OC_GEN_OU'] || a['OC_GEN_UR'] || Object.values(a)[0] || 999999;
    const bOC = b['OC_GEN_OU'] || b['OC_GEN_UR'] || Object.values(b)[0] || 999999;
    return aOC - bOC;
  });

  const lines = entries.map(([br, cats]) => {
    const catStr = Object.entries(cats)
      .map(([k, v]) => `"${k}":${v}`)
      .join(',');
    return `      ${br}:{${catStr}}`;
  });
  return '{\n' + lines.join(',\n') + '\n    }';
}

let out = `// ── TG EAMCET 2024 – Per-(College, Branch, SeatCategory) closing ranks ──
// Generated by generate_predictor_v3.cjs
// Seat Category keys are EXACT strings from the official allotment dataset.
// e.g. "OC_GEN_OU", "BC_D_GIRLS_OU", "SC_II_PHO_UR", "EWS_GEN_OU"
// Closing rank = MAX(Rank) among all students allotted to that group.

// ── Score → Rank table (TG EAMCET 2024 – Engineering stream) ─────────────────
// Calibrated from official TGCHE data + Manabadi/Sakshi analysis.
// Total engineering stream appeared: ~2,40,617 (not all 3.55L registered).
// 2024 key change: IPE 25% weightage removed; rank based solely on EAMCET marks.
export const SCORE_RANK_TABLE = [
  { score: 160, rank: 1    },
  { score: 158, rank: 5    },
  { score: 155, rank: 20   },
  { score: 152, rank: 60   },
  { score: 150, rank: 130  },
  { score: 148, rank: 200  },
  { score: 145, rank: 320  },
  { score: 142, rank: 450  },
  { score: 140, rank: 600  },
  { score: 137, rank: 800  },
  { score: 135, rank: 1000 },
  { score: 132, rank: 1300 },
  { score: 130, rank: 1600 },
  { score: 127, rank: 2000 },
  { score: 125, rank: 2400 },
  { score: 122, rank: 2900 },
  { score: 120, rank: 3400 },
  { score: 117, rank: 4000 },
  { score: 115, rank: 4700 },
  { score: 112, rank: 5500 },
  { score: 110, rank: 6400 },
  { score: 107, rank: 7400 },
  { score: 105, rank: 8500 },
  { score: 102, rank: 9800 },
  { score: 100, rank: 11200},
  { score: 97,  rank: 12800},
  { score: 95,  rank: 14500},
  { score: 92,  rank: 16500},
  { score: 90,  rank: 18800},
  { score: 87,  rank: 21500},
  { score: 85,  rank: 24500},
  { score: 82,  rank: 28000},
  { score: 80,  rank: 32000},
  { score: 77,  rank: 37000},
  { score: 75,  rank: 42000},
  { score: 72,  rank: 48000},
  { score: 70,  rank: 55000},
  { score: 67,  rank: 63000},
  { score: 65,  rank: 72000},
  { score: 62,  rank: 82000},
  { score: 60,  rank: 93000},
  { score: 57,  rank: 105000},
  { score: 55,  rank: 118000},
  { score: 52,  rank: 133000},
  { score: 50,  rank: 148000},
  { score: 47,  rank: 163000},
  { score: 45,  rank: 178000},
  { score: 42,  rank: 195000},
  { score: 40,  rank: 212000},
  { score: 35,  rank: 225000},
  { score: 30,  rank: 233000},
  { score: 0,   rank: 240617},
];

export const TOTAL_CANDIDATES = 240617;

export function predictRank(score) {
  const s = Math.max(0, Math.min(160, score));
  for (let i = 0; i < SCORE_RANK_TABLE.length - 1; i++) {
    const hi = SCORE_RANK_TABLE[i];
    const lo = SCORE_RANK_TABLE[i + 1];
    if (s <= hi.score && s >= lo.score) {
      const t = (hi.score - s) / (hi.score - lo.score);
      return Math.round(hi.rank + t * (lo.rank - hi.rank));
    }
  }
  return TOTAL_CANDIDATES;
}

// Multipliers used only for the Rank Predictor tab (not for college prediction)
export const CATEGORY_MULTIPLIERS = {
  "OC":      1.0,
  "BC-A":    1.35,
  "BC-B":    1.45,
  "BC-C":    1.6,
  "BC-D":    1.55,
  "BC-E":    1.7,
  "SC-I":    2.0,
  "SC-II":   2.1,
  "SC-III":  2.2,
  "ST":      2.8,
  "EWS":     1.1,
};

// UI labels for rank predictor tab
export const CATEGORIES = ["OC", "BC-A", "BC-B", "BC-C", "BC-D", "BC-E", "SC-I", "SC-II", "SC-III", "ST", "EWS"];

// All seat category strings found in the 2024 allotment dataset
export const ALL_SEAT_CATEGORIES = ${JSON.stringify(seatCatsSorted)};

// ── College Data ──────────────────────────────────────────────────────────────
// Structure: colleges[i].branches[branchCode][seatCategoryString] = closingRank
// closingRank = MAX rank admitted under that (college, branch, seatCategory) last year.
// A student with rank R is ELIGIBLE if closingRank >= R.
export const COLLEGES = [
`;

for (const c of colleges) {
  out += `  {\n`;
  out += `    name:${JSON.stringify(c.name)},\n`;
  out += `    place:${JSON.stringify(c.place)},\n`;
  out += `    type:${JSON.stringify(c.type)},\n`;
  out += `    branches:${serializeBranches(c.branches)},\n`;
  out += `  },\n`;
}

out += `];\n\n`;
out += `export const BRANCHES = ${JSON.stringify(branchesSorted)};\n`;
// Backward-compat export: maps UI category label → legacy key (used by AnalysisPage)
out += `\nexport const CATEGORY_TO_KEY = {\n`;
out += `  "OC":    "OC",\n`;
out += `  "BC-A":  "BCA",\n`;
out += `  "BC-B":  "BCB",\n`;
out += `  "BC-C":  "BCC",\n`;
out += `  "BC-D":  "BCD",\n`;
out += `  "BC-E":  "BCE",\n`;
out += `  "SC-I":  "SCI",\n`;
out += `  "SC-II": "SCII",\n`;
out += `  "SC-III":"SCIII",\n`;
out += `  "ST":    "ST",\n`;
out += `  "EWS":   "EWS",\n`;
out += `};\n`;

const outPath = path.join(__dirname, 'src', 'data', 'predictorData.js');
fs.writeFileSync(outPath, out, 'utf8');

console.log(`\n✅  Written → ${outPath}`);
console.log(`   Colleges         : ${colleges.length}`);
console.log(`   Branch codes     : ${branchesSorted.length}`);
console.log(`   Seat categories  : ${seatCatsSorted.length}`);
console.log(`   File size        : ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB`);
