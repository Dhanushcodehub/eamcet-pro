// ============================================================
//  brand.js — Single source of truth for public marketing links,
//  social profiles, Android APK release URL & exam cycle target.
//  Update any URL here once and it propagates across SEO schema,
//  LandingPage, DownloadPage, Footer, and Share widgets.
// ============================================================

export const SITE_URL = "https://eamcetpro.tech";
export const APP_URL = "https://app.eamcetpro.tech";

// Exam cycle metadata (auto-rolls forward if a target date has passed)
export const EXAM_CYCLE = {
  year: 2027,
  primaryExam: "TG EAPCET",
  altExam: "TS EAMCET",
  secondaryExam: "AP EAPCET",
  targetDateISO: "2027-05-09T09:00:00+05:30",
};

export function getNextExamCountdown(now = new Date()) {
  const target = new Date(EXAM_CYCLE.targetDateISO);
  if (Number.isNaN(target.getTime())) {
    return { year: EXAM_CYCLE.year, days: 0, live: false };
  }
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    return { year: EXAM_CYCLE.year, days: 0, live: true };
  }
  return {
    year: EXAM_CYCLE.year,
    days: Math.ceil(diff / 86400000),
    live: false,
  };
}

// Public community & app links — leave empty strings for channels not yet live
// so buttons/schema gracefully omit unconfigured links instead of 404ing.
export const BRAND_LINKS = {
  supportEmail: "support@eamcetpro.tech",
  // Upload the signed release APK to GitHub Releases and paste the direct .apk URL here.
  // While set to /releases/latest, users are taken straight to your latest release download page.
  androidApkUrl: "https://github.com/Dhanushcodehub/eamcet-pro/releases/latest",
  androidApkVersion: "1.0.0",
  androidApkSizeMb: "37.8 MB",
  github: "https://github.com/Dhanushcodehub/eamcet-pro",
  instagram: "",
  youtube: "",
  telegram: "",
  whatsappChannel: "",
};

export function getSameAsLinks() {
  return [
    BRAND_LINKS.github,
    BRAND_LINKS.instagram,
    BRAND_LINKS.youtube,
    BRAND_LINKS.telegram,
  ].filter(Boolean);
}
