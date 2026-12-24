// ============================================================
//  adsense.js — Safe, env-gated Google AdSense loader.
//  • Stays 100% dormant (zero network requests / console errors)
//    until VITE_ADSENSE_CLIENT="ca-pub-XXXXXXXXXXXXXXXX" is set.
//  • Never loads on exam, auth, checkout, onboarding, or admin
//    routes to protect UX, conversions & AdSense policy compliance.
// ============================================================

export const ADSENSE_CLIENT = (import.meta.env?.VITE_ADSENSE_CLIENT || "").trim();

export const ADSENSE_BLOCKED_PREFIXES = [
  "/exam",
  "/analysis",
  "/login",
  "/signup",
  "/verify",
  "/onboarding",
  "/bridge",
  "/logout",
  "/pricing",
  "/admin",
  "/coming-soon",
];

export function isValidAdSenseClient(client = ADSENSE_CLIENT) {
  return /^ca-pub-\d{10,20}$/.test(String(client || "").trim());
}

export function isAdEligiblePath(pathname = "") {
  const path = String(pathname || "/").toLowerCase();
  return !ADSENSE_BLOCKED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

let scriptRequested = false;

export function loadAdSenseScript(pathname = "") {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (!isValidAdSenseClient()) return false;
  if (!isAdEligiblePath(pathname || window.location.pathname)) return false;
  if (scriptRequested || document.querySelector('script[data-eamcet-adsense="1"]')) return true;

  scriptRequested = true;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.dataset.eamcetAdsense = "1";
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT)}`;
  document.head.appendChild(script);
  return true;
}
