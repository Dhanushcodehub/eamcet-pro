// ============================================================
//  scripts/generate-seo.mjs
//  Runs automatically after `vite build`:
//   1. Writes public/sitemap.xml + dist/sitemap.xml with ALL
//      200+ URLs (core pages + /download + /marks-vs-rank +
//      /colleges + /pyq/2020..2026 + all 177 /colleges/:slug).
//   2. Writes static HTML SEO shells into dist/<route>/index.html
//      so Googlebot gets exact <title>, <meta>, canonical URL,
//      JSON-LD, and <noscript> readable content before JS runs.
// ============================================================
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COLLEGES } from "../src/data/predictorData.js";
import { PAPER_SETS } from "../src/data/paperSets.js";
import { buildIndexedColleges, summarizeCollegeCutoffs, SCORE_BANDS } from "../src/lib/collegeSlug.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const PUBLIC = path.join(ROOT, "public");
const SITE_URL = "https://eamcetpro.tech";
const TODAY = new Date().toISOString().slice(0, 10);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function writeRouteShell(baseHtml, routePath, { title, description, noscriptHtml = "", extraJsonLd = null }) {
  const cleanPath = routePath.startsWith("/") ? routePath : `/${routePath}`;
  const canonical = `${SITE_URL}${cleanPath}`;
  const fullTitle = title.includes("EAMCET Pro") ? title : `${title} | EAMCET Pro`;

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(fullTitle)}</title>`);
  html = html.replace(/<meta name="title" content="[^"]*"\s*\/?>/i, `<meta name="title" content="${escapeHtml(fullTitle)}" />`);
  html = html.replace(/<meta name="description"[\s\S]*?\/>/i, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonical)}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonical)}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`);
  html = html.replace(/<meta property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="twitter:url" content="[^"]*"\s*\/?>/i, `<meta name="twitter:url" content="${escapeHtml(canonical)}" />`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`);
  html = html.replace(/<meta name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);

  if (extraJsonLd) {
    const ldTag = `<script type="application/ld+json">${JSON.stringify(extraJsonLd)}</script>\n</head>`;
    html = html.replace("</head>", ldTag);
  }

  if (noscriptHtml) {
    html = html.replace(
      /<noscript>\s*<div style="padding:24px[\s\S]*?<\/noscript>/i,
      `<noscript><div style="padding:24px;color:#f4f4f4;background:#0f0f0f;font-family:sans-serif;max-width:900px;margin:0 auto;">${noscriptHtml}</div></noscript>`,
    );
  }

  const outDir = path.join(DIST, cleanPath.replace(/^\/+/, ""));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
}

function buildSitemapXml(entries) {
  const rows = entries.map(
    (e) =>
      `  <url>\n    <loc>${escapeHtml(`${SITE_URL}${e.path}`)}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}

function run() {
  const indexedColleges = buildIndexedColleges(COLLEGES);
  const years = [...new Set(PAPER_SETS.filter((p) => p.available).map((p) => String(p.year)))].sort((a, b) => Number(b) - Number(a));

  const coreEntries = [
    { path: "/", changefreq: "daily", priority: "1.0" },
    { path: "/predictor", changefreq: "weekly", priority: "0.95" },
    { path: "/marks-vs-rank", changefreq: "weekly", priority: "0.95" },
    { path: "/colleges", changefreq: "weekly", priority: "0.95" },
    { path: "/papers", changefreq: "weekly", priority: "0.95" },
    { path: "/download", changefreq: "weekly", priority: "0.9" },
    { path: "/resources", changefreq: "weekly", priority: "0.9" },
    { path: "/videos", changefreq: "weekly", priority: "0.85" },
    { path: "/flashcards", changefreq: "weekly", priority: "0.85" },
    { path: "/syllabus", changefreq: "monthly", priority: "0.85" },
    { path: "/planner", changefreq: "weekly", priority: "0.8" },
    { path: "/pricing", changefreq: "monthly", priority: "0.8" },
    { path: "/signup", changefreq: "monthly", priority: "0.75" },
    { path: "/leaderboard", changefreq: "daily", priority: "0.7" },
    { path: "/dashboard", changefreq: "daily", priority: "0.65" },
    { path: "/refer", changefreq: "monthly", priority: "0.6" },
    { path: "/login", changefreq: "monthly", priority: "0.55" },
    { path: "/contact", changefreq: "monthly", priority: "0.5" },
    { path: "/privacy", changefreq: "yearly", priority: "0.3" },
    { path: "/terms", changefreq: "yearly", priority: "0.3" },
    { path: "/refund-policy", changefreq: "yearly", priority: "0.3" },
    { path: "/shipping-policy", changefreq: "yearly", priority: "0.3" },
  ];

  const pyqEntries = years.map((y) => ({
    path: `/pyq/${y}`,
    changefreq: "weekly",
    priority: "0.9",
  }));

  const collegeEntries = indexedColleges.map((c) => ({
    path: `/colleges/${c.slug}`,
    changefreq: "monthly",
    priority: "0.8",
  }));

  const allEntries = [...coreEntries, ...pyqEntries, ...collegeEntries];
  const xml = buildSitemapXml(allEntries);

  fs.mkdirSync(PUBLIC, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC, "sitemap.xml"), xml, "utf8");
  if (fs.existsSync(DIST)) {
    fs.writeFileSync(path.join(DIST, "sitemap.xml"), xml, "utf8");
  }

  // Generate static HTML SEO shells in dist/ when dist/index.html exists
  const baseIndexPath = path.join(DIST, "index.html");
  if (!fs.existsSync(baseIndexPath)) {
    console.log(`[SEO] Generated sitemap.xml with ${allEntries.length} URLs (skipped dist shells — dist/index.html missing).`);
    return;
  }
  const baseHtml = fs.readFileSync(baseIndexPath, "utf8");

  // /download
  writeRouteShell(baseHtml, "/download", {
    title: "Download EAMCET Pro Android App (APK) — Offline Mock Tests",
    description: "Download the native EAMCET Pro Android APK (37.8 MB). Practice 30 official 2020–2026 TG EAPCET mock papers offline with 177-college predictor & zero ads.",
    noscriptHtml: `<h1>Download EAMCET Pro Android App</h1><p>Native Android APK (37.8 MB) with 30 offline TG EAPCET / TS EAMCET mock papers, College Predictor & Pomodoro planner. Zero ads.</p>`,
    extraJsonLd: {
      "@context": "https://schema.org",
      "@type": "MobileApplication",
      name: "EAMCET Pro",
      operatingSystem: "Android 8.0+",
      applicationCategory: "EducationalApplication",
      fileSize: "37.8 MB",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
  });

  // /marks-vs-rank
  const mvrRows = SCORE_BANDS.slice(0, 16)
    .map((b) => `<li><strong>${escapeHtml(b.score)} marks:</strong> Rank ${escapeHtml(b.rank)} — ${escapeHtml(b.tier)}</li>`)
    .join("");
  writeRouteShell(baseHtml, "/marks-vs-rank", {
    title: "TG EAPCET 2027 Marks vs Rank Calculator & Table (TS EAMCET)",
    description: "Interactive TG EAPCET / TS EAMCET 2027 Marks vs Rank estimator (0–160 marks) with complete 25-band lookup table and engineering college tiers.",
    noscriptHtml: `<h1>TG EAPCET 2027 Marks vs Rank Table</h1><ul>${mvrRows}</ul>`,
  });

  // /colleges directory
  const dirLinks = indexedColleges
    .slice(0, 60)
    .map((c) => `<li><a href="/colleges/${escapeHtml(c.slug)}" style="color:#c8f751">${escapeHtml(c.displayName)}</a> — ${escapeHtml(c.placeTitle)}</li>`)
    .join("");
  writeRouteShell(baseHtml, "/colleges", {
    title: "TG EAPCET 2024 Closing Cutoffs — All 177 Telangana Engineering Colleges",
    description: "Browse official branch-wise closing ranks (OC, EWS, BC, SC, ST) for all 177 Telangana engineering colleges including JNTUH, OU, CBIT, VNR VJIET & Vasavi.",
    noscriptHtml: `<h1>All 177 TG EAPCET College Cutoffs</h1><ul>${dirLinks}</ul>`,
  });

  // /pyq/:year
  for (const y of years) {
    const examName = Number(y) >= 2024 ? "TG EAPCET" : "TS EAMCET";
    const yearPapers = PAPER_SETS.filter((p) => String(p.year) === y && p.available);
    const items = yearPapers.map((p) => `<li>${escapeHtml(p.label)} (${p.questions} Qs · ${p.duration} mins)</li>`).join("");
    writeRouteShell(baseHtml, `/pyq/${y}`, {
      title: `${examName} ${y} Question Papers & Mock Tests (With Solutions)`,
      description: `Practice ${yearPapers.length} official ${examName} ${y} engineering previous year question papers online in a real 160Q CBT exam simulator.`,
      noscriptHtml: `<h1>${examName} ${y} Question Papers</h1><ul>${items}</ul>`,
    });
  }

  // All 177 /colleges/:slug pages
  for (const c of indexedColleges) {
    const { rows, bestOverall } = summarizeCollegeCutoffs(c);
    const topBranch = rows[0];
    const tableRows = rows
      .map(
        (r) =>
          `<tr><td>${escapeHtml(r.label)}</td><td>${r.ocBoys ? r.ocBoys.toLocaleString("en-IN") : "—"}</td><td>${r.ocGirls ? r.ocGirls.toLocaleString("en-IN") : "—"}</td><td>${r.bcD ? r.bcD.toLocaleString("en-IN") : "—"}</td><td>${r.sc ? r.sc.toLocaleString("en-IN") : "—"}</td></tr>`,
      )
      .join("");
    writeRouteShell(baseHtml, `/colleges/${c.slug}`, {
      title: `${c.displayName} Cutoff Rank 2024–2027 (TG EAPCET)`,
      description: `Official branch-wise TG EAPCET / TS EAMCET closing ranks for ${c.displayName}, ${c.placeTitle} (${c.type}). Top OC closing rank: ${bestOverall ? bestOverall.toLocaleString("en-IN") : "Check table"} across ${rows.length} branches.`,
      noscriptHtml: `<h1>${escapeHtml(c.displayName)} — TG EAPCET Cutoffs</h1><p>${escapeHtml(c.placeTitle)} · ${escapeHtml(c.type)} · ${rows.length} branches.</p><table border="1" cellpadding="6"><tr><th>Branch</th><th>OC Boys</th><th>OC Girls</th><th>BC-D</th><th>SC</th></tr>${tableRows}</table>`,
      extraJsonLd: {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `What is the cutoff rank for ${c.displayName} in TG EAPCET?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: topBranch
                ? `${topBranch.label} closed around rank ${(topBranch.ocBoys || topBranch.best).toLocaleString("en-IN")} for OC General in 2024 TG EAPCET counseling.`
                : `Browse the full branch-wise cutoff table for ${c.displayName} on EAMCET Pro.`,
            },
          },
        ],
      },
    });
  }

  console.log(
    `[SEO] Wrote sitemap.xml (${allEntries.length} URLs) and ${3 + years.length + indexedColleges.length} static HTML SEO shells in dist/.`,
  );
}

run();
