// ============================================================
//  adsense.js — Safe Google AdSense helper & loader guard.
//  • Uses VITE_ADSENSE_CLIENT (defaults to the verified public
//    publisher ID included in index.html).
//  • Never double-loads adsbygoogle.js when already in <head>.
//  • Never renders AdSlot units on exam, auth, checkout,
//    onboarding, or admin routes to protect UX & policy.
// ============================================================

export const ADSENSE_CLIENT = (import.meta.env?.VITE_ADSENSE_CLIENT || "ca-pub-2094051051397514").trim();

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
  if (
    scriptRequested ||
    document.querySelector('script[data-eamcet-adsense="1"], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')
  ) {
    scriptRequested = true;
    return true;
  }

  scriptRequested = true;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.dataset.eamcetAdsense = "1";
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT)}`;
  document.head.appendChild(script);
  return true;
}
