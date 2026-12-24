import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ADSENSE_CLIENT,
  isValidAdSenseClient,
  isAdEligiblePath,
  loadAdSenseScript,
} from "../lib/adsense.js";

/**
 * Reusable, CLS-safe dark-themed Google AdSense slot.
 * Automatically renders nothing when:
 *  - User has an active Pro or Annual plan (Ad-Free experience)
 *  - Current route is blocked (/exam, /analysis, /login, /pricing, /admin, etc.)
 *  - VITE_ADSENSE_CLIENT or slot ID is not configured yet
 */
export default function AdSlot({
  slot = "",
  plan = "free",
  format = "auto",
  fullWidthResponsive = true,
  minHeight = 100,
  className = "",
  style = {},
}) {
  const { pathname } = useLocation();
  const insRef = useRef(null);
  const pushedRef = useRef(false);

  const isPaid = plan === "pro" || plan === "annual";
  const enabled = isValidAdSenseClient() && Boolean(slot) && !isPaid && isAdEligiblePath(pathname);

  useEffect(() => {
    if (!enabled || pushedRef.current) return;
    loadAdSenseScript(pathname);
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch (_) {
      // Ignore ad-blocker or duplicate-push exceptions cleanly.
    }
  }, [enabled, pathname]);

  if (!enabled) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={className}
      style={{
        background: "#141414",
        border: "1px solid #262626",
        borderRadius: 16,
        padding: "10px 12px 12px",
        margin: "20px 0",
        minHeight: minHeight + 28,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "#8c8c8c",
          marginBottom: 8,
        }}
      >
        <span>Sponsored</span>
        <Link to="/pricing" style={{ color: "#c8f751", textDecoration: "none", fontWeight: 700 }}>
          Remove ads with Pro →
        </Link>
      </div>
      <div style={{ minHeight, width: "100%" }}>
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{ display: "block", minHeight }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format={format}
          data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
        />
      </div>
    </aside>
  );
}
