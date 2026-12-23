import { useState, useEffect, useCallback } from "react";
import { Download, Share, X, Smartphone } from "lucide-react";

const DISMISS_KEY = "eamcet_pwa_dismiss_ts";
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

let sharedDeferredPrompt = null;
const promptListeners = new Set();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    sharedDeferredPrompt = e;
    promptListeners.forEach((fn) => fn(e));
  });
  window.addEventListener("appinstalled", () => {
    sharedDeferredPrompt = null;
    promptListeners.forEach((fn) => fn(null));
  });
}

function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const iOS = /iPhone|iPad|iPod/i.test(ua);
  const webkit = /WebKit/i.test(ua);
  const notCriOS = !/CriOS|FxiOS|EdgiOS/i.test(ua);
  return iOS && webkit && notCriOS;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(sharedDeferredPrompt);
  const [installed, setInstalled] = useState(isStandaloneMode);

  useEffect(() => {
    const onPrompt = (e) => setDeferredPrompt(e);
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };
    promptListeners.add(onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const mq = window.matchMedia?.("(display-mode: standalone)");
    const onMqChange = (ev) => { if (ev.matches) setInstalled(true); };
    mq?.addEventListener?.("change", onMqChange);
    return () => {
      promptListeners.delete(onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      mq?.removeEventListener?.("change", onMqChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return { outcome: "unavailable" };
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        sharedDeferredPrompt = null;
        setDeferredPrompt(null);
        setInstalled(true);
      }
      return choice;
    } catch (_) {
      return { outcome: "dismissed" };
    }
  }, [deferredPrompt]);

  const canInstallNative = !installed && Boolean(deferredPrompt);
  const showIosHint = !installed && !deferredPrompt && isIosSafari();

  return { installed, canInstallNative, showIosHint, promptInstall };
}

export default function InstallAppPrompt() {
  const { installed, canInstallNative, showIosHint, promptInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      const ts = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return ts > 0 && Date.now() - ts < COOLDOWN_MS;
    } catch (_) {
      return false;
    }
  });
  const [showBanner, setShowBanner] = useState(false);

  // Delay banner slightly so it never interrupts initial page load / LCP.
  useEffect(() => {
    if (installed || dismissed || (!canInstallNative && !showIosHint)) {
      setShowBanner(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setShowBanner(true), 4500);
    return () => window.clearTimeout(timer);
  }, [installed, dismissed, canInstallNative, showIosHint]);

  const handleDismiss = () => {
    setDismissed(true);
    setShowBanner(false);
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (_) {}
  };

  if (!showBanner) return null;

  return (
    <>
    <style>{`
      .ep-pwa-banner {
        position: fixed;
        bottom: 18px;
        right: 18px;
        width: min(370px, calc(100vw - 28px));
        z-index: 850;
      }
      @media (max-width: 900px) {
        .ep-pwa-banner {
          bottom: calc(86px + env(safe-area-inset-bottom));
          left: 14px;
          right: 14px;
          width: auto;
          max-width: 390px;
          margin-left: auto;
        }
      }
    `}</style>
    <aside
      role="region"
      aria-label="Install EAMCET Pro App"
      className="ep-pwa-banner"
      style={{
        background: "rgba(20, 20, 20, 0.96)",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(200, 247, 81, 0.35)",
        borderRadius: 16,
        padding: "11px 12px",
        display: "flex",
        alignItems: "center",
        gap: 11,
        boxShadow: "0 18px 44px rgba(0,0,0,0.65)",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      <img
        src="/icon-192x192.png"
        alt="EAMCET Pro App Icon"
        width={42}
        height={42}
        style={{ width: 42, height: 42, borderRadius: 11, border: "1px solid #2b2b2b", flexShrink: 0 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "#f4f4f4", display: "flex", alignItems: "center", gap: 5 }}>
          <Smartphone size={13} color="#c8f751" /> Install EAMCET Pro App
        </div>
        <div style={{ fontSize: 11, color: "#9a9a9a", marginTop: 2, lineHeight: 1.35 }}>
          {showIosHint
            ? <>Tap <Share size={11} style={{ display: "inline", verticalAlign: "-1px", color: "#7dd3fc" }} /> Share → <strong>Add to Home Screen</strong></>
            : "Fast fullscreen practice, offline notes & instant launch."}
        </div>
      </div>
      {canInstallNative && (
        <button
          type="button"
          onClick={promptInstall}
          style={{
            display: "inline-flex", alignItems: "center", gap: 5,
            background: "#c8f751", color: "#0b0b0b", border: "none",
            borderRadius: 9, padding: "8px 11px", fontSize: 11.5, fontWeight: 800,
            cursor: "pointer", flexShrink: 0, fontFamily: "inherit",
          }}
        >
          <Download size={13} /> Install
        </button>
      )}
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss install banner"
        style={{ background: "none", border: "none", color: "#9a9a9a", cursor: "pointer", padding: 4, display: "flex", flexShrink: 0 }}
      >
        <X size={15} />
      </button>
    </aside>
    </>
  );
}
