// Lightweight Goal Target Engine for Dashboard & Progress.
// Mirrors SCORE_RANK_TABLE from src/data/predictorData.js without pulling
// the 560 KB college list into the initial bundle.

const SCORE_RANK_TABLE = [
  { score: 160, rank: 1 },
  { score: 158, rank: 5 },
  { score: 155, rank: 20 },
  { score: 152, rank: 60 },
  { score: 150, rank: 130 },
  { score: 148, rank: 200 },
  { score: 145, rank: 320 },
  { score: 142, rank: 450 },
  { score: 140, rank: 600 },
  { score: 137, rank: 800 },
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
  { score: 100, rank: 11200 },
  { score: 97, rank: 12800 },
  { score: 95, rank: 14500 },
  { score: 92, rank: 16500 },
  { score: 90, rank: 18800 },
  { score: 87, rank: 21500 },
  { score: 85, rank: 24500 },
  { score: 82, rank: 28000 },
  { score: 80, rank: 32000 },
  { score: 77, rank: 37000 },
  { score: 75, rank: 42000 },
  { score: 72, rank: 48000 },
  { score: 70, rank: 55000 },
  { score: 67, rank: 63000 },
  { score: 65, rank: 72000 },
  { score: 62, rank: 82000 },
  { score: 60, rank: 93000 },
  { score: 57, rank: 105000 },
  { score: 55, rank: 118000 },
  { score: 52, rank: 133000 },
  { score: 50, rank: 148000 },
  { score: 47, rank: 163000 },
  { score: 45, rank: 178000 },
  { score: 42, rank: 195000 },
  { score: 40, rank: 212000 },
  { score: 35, rank: 225000 },
  { score: 30, rank: 233000 },
  { score: 0, rank: 240617 },
];

export function estimateScoreForRank(rank) {
  const r = Math.max(1, Number(rank) || 1);
  if (r <= SCORE_RANK_TABLE[0].rank) return 160;
  for (let i = 0; i < SCORE_RANK_TABLE.length - 1; i++) {
    const hi = SCORE_RANK_TABLE[i];
    const lo = SCORE_RANK_TABLE[i + 1];
    if (r >= hi.rank && r <= lo.rank) {
      const t = (r - hi.rank) / (lo.rank - hi.rank);
      return Math.round(hi.score - t * (hi.score - lo.score));
    }
  }
  return 30;
}

export function estimateRankForScore(score) {
  const s = Math.max(0, Math.min(160, Number(score) || 0));
  for (let i = 0; i < SCORE_RANK_TABLE.length - 1; i++) {
    const hi = SCORE_RANK_TABLE[i];
    const lo = SCORE_RANK_TABLE[i + 1];
    if (s <= hi.score && s >= lo.score) {
      const t = (hi.score - s) / (hi.score - lo.score);
      return Math.round(hi.rank + t * (lo.rank - hi.rank));
    }
  }
  return 240617;
}

export function getCollegeBranchCutoff(branchMap = {}) {
  if (!branchMap || typeof branchMap !== "object") return null;
  if (Number(branchMap.OC_GEN_OU) > 0) return Number(branchMap.OC_GEN_OU);
  if (Number(branchMap.OC_GEN_UR) > 0) return Number(branchMap.OC_GEN_UR);
  if (Number(branchMap.OC_GIRLS_OU) > 0) return Number(branchMap.OC_GIRLS_OU);
  const vals = Object.values(branchMap).map(Number).filter((v) => v > 0);
  return vals.length ? Math.min(...vals) : null;
}

export function extractGoalFromProfile(profile) {
  if (!profile) return null;
  const targetCollege = profile.targetCollege ? String(profile.targetCollege).trim() : "";
  const targetBranch = profile.targetBranch ? String(profile.targetBranch).trim() : "";
  const targetCollegePlace = profile.targetCollegePlace ? String(profile.targetCollegePlace).trim() : "";
  const targetCollegeCutoff = Number(profile.targetCollegeCutoff) > 0 ? Number(profile.targetCollegeCutoff) : null;
  const targetRank = Number(profile.targetRank) > 0 ? Number(profile.targetRank) : targetCollegeCutoff;
  if (!targetCollege && !targetRank) return null;
  return {
    targetCollege,
    targetBranch,
    targetCollegePlace,
    targetCollegeCutoff,
    targetRank,
    examYear: profile.examYear ? String(profile.examYear) : "",
    currentClass: profile.currentClass ? String(profile.currentClass) : "",
    examTarget: profile.examTarget ? String(profile.examTarget) : "Telangana EAMCET",
  };
}

export function shortenCollegeName(name = "") {
  return String(name)
    .replace(/\bUNIVERSITY COLLEGE OF ENGG\b/gi, "UCE")
    .replace(/\bUNIVERSITY COLLEGE OF ENGINEERING\b/gi, "UCE")
    .replace(/\bCOLLEGE OF ENGINEERING\b/gi, "College of Engg")
    .replace(/\bINSTITUTE OF TECHNOLOGY\b/gi, "Inst. of Tech")
    .replace(/\bENGINEERING COLLEGE\b/gi, "Engg College")
    .trim();
}

export function formatClassLabel(currentClass) {
  if (currentClass === "11th") return "11th Class";
  if (currentClass === "12th") return "12th Class";
  if (currentClass === "drop") return "Drop Year";
  return "";
}

export function buildGoalSummary(goal, sessions = [], accuracy = 0) {
  const safeSessions = Array.isArray(sessions) ? sessions.filter(Boolean) : [];
  const totalPapers = safeSessions.length;
  const targetRank = Number(goal?.targetRank || goal?.targetCollegeCutoff) || null;
  const hasGoal = Boolean(goal?.targetCollege || targetRank);
  if (!hasGoal) return { hasGoal: false };

  const effectiveRank = targetRank || 5000;
  const targetMarks = estimateScoreForRank(effectiveRank);
  const targetPct = Math.round((targetMarks / 160) * 100);

  const ratios = safeSessions.map((s) => {
    const t = Number(s.total) || 0;
    const c = Number(s.correct) || 0;
    return t > 0 ? c / t : 0;
  });

  const bestPct = ratios.length ? Math.round(Math.max(...ratios) * 100) : Math.max(0, Number(accuracy) || 0);
  const avgPct = ratios.length
    ? Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100)
    : Math.max(0, Number(accuracy) || 0);

  const bestMarks = Math.round((bestPct / 100) * 160);
  const avgMarks = Math.round((avgPct / 100) * 160);
  const currentMarks = bestMarks;
  const marksGap = Math.max(0, targetMarks - currentMarks);
  const projectedRank = totalPapers > 0 ? estimateRankForScore(currentMarks) : null;
  const readinessPct = targetMarks > 0 ? Math.min(100, Math.round((currentMarks / targetMarks) * 100)) : 0;
  const onTrack = totalPapers > 0 && currentMarks >= targetMarks;

  const collegeShort = goal.targetCollege ? shortenCollegeName(goal.targetCollege) : "";
  const goalLabel = collegeShort
    ? `${collegeShort}${goal.targetBranch ? ` · ${goal.targetBranch}` : ""}`
    : `Rank Under ${effectiveRank.toLocaleString("en-IN")}`;

  let pushMessage = "";
  let badgeText = "GOAL ACTIVE";
  if (totalPapers === 0) {
    badgeText = "START BENCHMARK";
    pushMessage = `Target ~${targetMarks}/160 marks to hit ${collegeShort ? collegeShort : `Rank ${effectiveRank.toLocaleString("en-IN")}`}. Take your first mock to measure your starting gap!`;
  } else if (onTrack) {
    badgeText = "ON TARGET";
    const buffer = currentMarks - targetMarks;
    pushMessage = buffer > 0
      ? `You're +${buffer} marks above the estimated cutoff! Keep solving mocks to lock a safe rank buffer.`
      : `You just hit your target score of ${targetMarks}/160! Push +10 more marks for complete exam-day safety.`;
  } else if (marksGap <= 15) {
    badgeText = "SO CLOSE";
    pushMessage = `Only ${marksGap} more marks needed to reach ${goalLabel}. Revise weak chapters & solve 1 mock today!`;
  } else if (marksGap <= 35) {
    badgeText = "PUSH HARDER";
    pushMessage = `${marksGap} marks away from ${targetMarks}/160. Focus on high-weightage Physics & Maths formulas to jump fast.`;
  } else {
    badgeText = "BUILD MOMENTUM";
    pushMessage = `Bridge the ${marksGap}-mark gap step by step — aim for +5 marks on every mock test this week!`;
  }

  return {
    hasGoal: true,
    targetCollege: goal.targetCollege || "",
    targetCollegeShort: collegeShort,
    targetCollegePlace: goal.targetCollegePlace || "",
    targetBranch: goal.targetBranch || "",
    targetCollegeCutoff: goal.targetCollegeCutoff || null,
    targetRank: effectiveRank,
    examYear: goal.examYear || "",
    currentClass: goal.currentClass || "",
    classLabel: formatClassLabel(goal.currentClass),
    goalLabel,
    targetMarks,
    targetPct,
    bestMarks,
    avgMarks,
    bestPct,
    avgPct,
    marksGap,
    projectedRank,
    readinessPct,
    onTrack,
    totalPapers,
    badgeText,
    pushMessage,
  };
}
