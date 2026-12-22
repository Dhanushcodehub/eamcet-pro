import { useEffect, useState } from "react";
import { signInWithCustomToken } from "firebase/auth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MascotSticker } from "../components/MascotSticker";

export default function AuthBridgePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const code = params.get("code");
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
      .then(() => { if (active) navigate("/onboarding", { replace: true }); })
      .catch((cause) => {
        console.error("[Auth bridge] Could not complete handoff:", cause);
        if (active) setError(cause.message || "Could not complete sign-in. Please sign in again.");
      });

    return () => { active = false; };
  }, [navigate, params]);

  return (
    <main style={{ minHeight: "100vh", background: "#0b0b0b", color: "#f4f4f4", display: "grid", placeItems: "center", padding: 24, fontFamily: "'Plus Jakarta Sans',sans-serif", textAlign: "center" }}>
      <div>
        {!error ? <><div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><MascotSticker name="loading" size={110} alt="Eamy sprinting to load your workspace" /></div><div style={{ width: 34, height: 34, border: "3px solid #2a2a2a", borderTopColor: "#c8f751", borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto 14px" }} /><h1 style={{ fontSize: 20, margin: 0 }}>Opening your workspace…</h1></> : <><h1 style={{ fontSize: 20, margin: "0 0 10px" }}>Sign-in could not be completed</h1><p style={{ color: "#a0a0a0", margin: "0 0 20px" }}>{error}</p><button onClick={() => navigate("/login")} style={{ border: 0, borderRadius: 10, padding: "11px 18px", background: "#c8f751", color: "#0b0b0b", fontWeight: 800, cursor: "pointer" }}>Sign in again</button></>}
      </div>
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
    </main>
  );
}
