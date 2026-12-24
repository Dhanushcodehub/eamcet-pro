import { useEffect, useState } from "react";
import { signInWithCustomToken } from "firebase/auth";
import { useNavigate, useSearchParams } from "react-router-dom";
import LogoLoader from "../components/LogoLoader.jsx";

function safeNextPath(raw) {
  const value = String(raw || "").trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "";
  if (value === "/bridge" || value === "/login" || value === "/signup") return "";
  return value;
}

export default function AuthBridgePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const code = params.get("code");
    const nextPath = safeNextPath(params.get("next"));
    if (!code) {
      setError("This sign-in link is incomplete. Please sign in again.");
      return undefined;
    }

    fetch("/api/auth/bridge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "exchange", code }),
    })
      .then(async (response) => {
        const raw = await response.text();
        let data = {};
        try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
        if (!response.ok || !data.customToken) throw new Error(data.error || raw || "Could not complete sign-in.");
        return data.customToken;
      })
      .then((customToken) => signInWithCustomToken(window._firebaseAuth, customToken))
      .then(() => {
        if (!active) return;
        // Preserve deep links (e.g. /predictor, /papers, /pricing) instead of always forcing /onboarding -> /dashboard.
        navigate(nextPath || "/onboarding", { replace: true });
      })
      .catch((cause) => {
        console.error("[Auth bridge] Could not complete handoff:", cause);
        if (active) setError(cause.message || "Could not complete sign-in. Please sign in again.");
      });

    return () => { active = false; };
  }, [navigate, params]);

  return (
    <main style={{ minHeight: "100vh", background: "#0b0b0b", color: "#f4f4f4", display: "grid", placeItems: "center", padding: 24, fontFamily: "'Plus Jakarta Sans',sans-serif", textAlign: "center" }}>
      <div>
        {!error ? <LogoLoader label="Opening your workspace…" /> : <><h1 style={{ fontSize: 20, margin: "0 0 10px" }}>Sign-in could not be completed</h1><p style={{ color: "#a0a0a0", margin: "0 0 20px" }}>{error}</p><button onClick={() => navigate("/login")} style={{ border: 0, borderRadius: 10, padding: "11px 18px", background: "#c8f751", color: "#0b0b0b", fontWeight: 800, cursor: "pointer" }}>Sign in again</button></>}
      </div>
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
    </main>
  );
}
