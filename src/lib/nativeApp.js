// ============================================================
//  nativeApp — Capacitor native lifecycle bridge for Android & iOS.
//  No-op on regular web browsers so web performance is untouched.
// ============================================================
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch (_) {
    return false;
  }
}

export async function initNativeApp({ onBack } = {}) {
  if (!isNativeApp()) return () => {};

  try {
    document.documentElement.classList.add("native-app");
    document.documentElement.dataset.platform = Capacitor.getPlatform();
  } catch (_) {}

  // Match native status bar to EAMCET Pro dark theme.
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: "#0f0f0f" });
  } catch (_) {}

  // Smoothly hide splash screen once React has mounted.
  try {
    await SplashScreen.hide({ fadeOutDuration: 250 });
  } catch (_) {}

  // Android hardware back button: navigate inside the app before exiting.
  let backHandle = null;
  try {
    backHandle = await CapApp.addListener("backButton", ({ canGoBack }) => {
      if (typeof onBack === "function") {
        const handled = onBack(canGoBack);
        if (handled) return;
      }
      if (canGoBack) {
        window.history.back();
      } else {
        CapApp.exitApp();
      }
    });
  } catch (_) {}

  return () => {
    try {
      backHandle?.remove?.();
    } catch (_) {}
  };
}
