import { useState, useEffect } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";
import GlobalStyles from "../components/GlobalStyles";
import NotificationBar from "../components/NotificationBar";
import Field from "../components/Field";
import { handoffToApp } from "../lib/authBridge.js";
import { MascotSticker, MascotStyles } from "../components/MascotSticker.jsx";

function googleAuthErrorMessage(e) {
  const messages = {
    "auth/operation-not-allowed": "Google Sign-In is not enabled for this app. Please use email sign-in or try again later.",
    "auth/unauthorized-domain": `This domain (${window.location.hostname}) is not allowed for sign-in. Please contact support.`,
    "auth/invalid-api-key": "Authentication service is not configured correctly. Please contact support.",
    "auth/network-request-failed": "Network error. Please check your internet connection and try again.",
    "auth/account-exists-with-different-credential": "An account already exists with this email. Please sign in with email and password.",
    "auth/web-storage-unsupported": "Your browser blocks the storage needed for Google sign-in. Enable cookies/site data or use another browser.",
    "auth/operation-not-supported-in-this-environment": "Google sign-in needs a secure HTTPS connection. Open the site over HTTPS and try again.",
  };
  return messages[e?.code] || e?.message || "Google Sign-In failed. Please try again.";
}

function AuthPage({ user, onLogin, defaultMode = "login" }) {
  const [mode, setMode] = useState(defaultMode); // "login" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");
  const [checkingRedirect, setCheckingRedirect] = useState(() => {
    try { return sessionStorage.getItem("eamcet_google_redirect") === "1"; } catch (_) { return false; }
  });

  const completeAuthentication = async (payload) => {
    try {
      const handedOff = await handoffToApp();
      if (!handedOff) onLogin(payload);
    } catch (e) {
      console.error("[Auth bridge] Could not open app:", e);
      setErr(e?.message || "Signed in, but could not open the app. Please try again.");
    }
  };

  // Complete the Google redirect sign-in when Google sends the user back.
  useEffect(() => {
    const auth = window._firebaseAuth;
    if (!auth) {
      setCheckingRedirect(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    getRedirectResult(auth)
      .then(async (result) => {
        if (!result?.user || !active) return;
        await completeAuthentication({
          uid: result.user.uid,
          name: result.user.displayName || result.user.email?.split("@")[0] || "User",
          email: result.user.email,
          emailVerified: true,
        });
      })
      .catch((e) => {
        console.error("[Google Auth Redirect Error] code:", e.code, "message:", e.message);
        if (active) setErr(googleAuthErrorMessage(e));
      })
      .finally(() => {
        try { sessionStorage.removeItem("eamcet_google_redirect"); } catch (_) {}
        if (active) { setLoading(false); setCheckingRedirect(false); }
      });
    return () => { active = false; };
  }, []);

  // Referral tracking
  useEffect(() => {
    // Track referral codes
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    if (refCode) {
      sessionStorage.setItem('eamcet_referral_code', refCode);
      setReferralCode(refCode);
    } else {
      const stored = sessionStorage.getItem('eamcet_referral_code');
      if (stored) setReferralCode(stored);
    }
  }, []);

  const handle = async () => {
    if (!email || !pwd) { setErr("Please fill all fields"); return; }
    if (mode === "signup" && !name) { setErr("Please enter your full name"); return; }
    if (pwd.length < 6) { setErr("Password must be at least 6 characters"); return; }

    setLoading(true); setErr(""); setNotice("");

    try {
      if (!window._firebaseAuth) {
        throw new Error("Authentication is not configured. Add the Firebase environment variables before using sign-in.");
      }

      let cred;
      if (mode === "login") {
        cred = await signInWithEmailAndPassword(window._firebaseAuth, email, pwd);
        if (!cred.user.emailVerified && cred.user.providerData.some((provider) => provider.providerId === "password")) {
          await sendEmailVerification(cred.user, {
            url: `${window.location.origin}/verify`,
            handleCodeInApp: true,
          }).catch(() => {});
          setNotice("Please verify your email first. We sent a fresh verification link.");
          setLoading(false);
          return;
        }
        await completeAuthentication({
          uid: cred.user.uid,
          name: cred.user.displayName || email.split("@")[0],
          email: cred.user.email,
          emailVerified: cred.user.emailVerified,
        });
      } else {
        if (referralCode.trim()) sessionStorage.setItem('eamcet_referral_code', referralCode.trim());
        cred = await createUserWithEmailAndPassword(window._firebaseAuth, email, pwd);
        await updateProfile(cred.user, { displayName: name });
        await sendEmailVerification(cred.user, {
          url: `${window.location.origin}/verify`,
          handleCodeInApp: true,
        });
        onLogin({
          uid: cred.user.uid,
          name: name || email.split("@")[0],
          email: cred.user.email,
          emailVerified: false,
        });
        setNotice("Account created. We sent a verification link to your email.");
        setPwd("");
      }
    } catch (e) {
      console.error("[Auth Error]", e.code, e.message);
      const messages = {
        "auth/invalid-credential": "Incorrect email or password. Please try again.",
        "auth/user-not-found": "No account found for this email address.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/email-already-in-use": "An account already exists with this email address.",
        "auth/weak-password": "Your password is too weak. It must be at least 6 characters.",
        "auth/too-many-requests": "Too many failed login attempts. Please try again later.",
        "auth/network-request-failed": "Network error. Please check your internet connection."
      };
      setErr(messages[e.code] || e.message || "Authentication failed. Please try again.");
    }
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setLoading(true); setErr("");
    try {
      if (!window._firebaseAuth) {
        throw new Error("Authentication is not configured. Add the Firebase environment variables before using sign-in.");
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      try { sessionStorage.setItem("eamcet_google_redirect", "1"); } catch (_) {}
      // Redirect sign-in: Google opens as a full page, then returns here.
      await signInWithRedirect(window._firebaseAuth, provider);
    } catch (e) {
      try { sessionStorage.removeItem("eamcet_google_redirect"); } catch (_) {}
      console.error("[Google Auth Error] code:", e.code, "message:", e.message);
      setErr(googleAuthErrorMessage(e));
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email) { setErr("Enter your email address first, then choose Forgot password."); return; }
    setLoading(true); setErr(""); setNotice("");
    try {
      if (!window._firebaseAuth) throw new Error("Authentication is not configured.");
      await sendPasswordResetEmail(window._firebaseAuth, email);
      setNotice("Password reset email sent. Check your inbox and spam folder.");
    } catch (e) {
      setErr(e.code === "auth/user-not-found" ? "No account found for this email address." : e.message || "Could not send password reset email.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingRedirect) {
    return (
      <div className="auth-container">
        <GlobalStyles />
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", color: "#43474d" }}>
          <div>
            <div style={{ width: 36, height: 36, border: "3px solid rgba(37,99,235,0.15)", borderTop: "3px solid #2563eb", borderRadius: "50%", margin: "0 auto 14px", animation: "spin 0.8s linear infinite" }} />
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Signing you in…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <GlobalStyles />
      <MascotStyles />
      {/* Decorative circles */}
      <div className="auth-decorative" style={{ position: "absolute", top: "-100px", right: "-100px", width: 400, height: 400, borderRadius: "50%", border: "1.5px solid rgba(0, 21, 42, 0.05)", pointerEvents: "none" }} />
      <div className="auth-decorative" style={{ position: "absolute", bottom: "-150px", left: "-100px", width: 500, height: 500, borderRadius: "50%", border: "1.5px solid rgba(0, 21, 42, 0.05)", pointerEvents: "none" }} />

      <div className="auth-card" style={{ position: "relative", overflow: "hidden" }}>
        <>
          {/* Logo */}
            <div style={{ textAlign: "center", marginBottom: 32 }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
                <MascotSticker name="hero" size={88} float alt="Eamy welcoming you" />
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <img src="/logo-black.png" alt="EAMCET Pro Logo" style={{ height: 28, width: "auto", objectFit: "contain", display: "block" }} />
                <span style={{ fontSize: 24, fontWeight: 800, color: "#171c1f", letterSpacing: -0.8 }}>EAMCET <span style={{ color: "#2563eb" }}>Pro</span></span>
              </div>
              <p style={{ color: "#43474d", fontSize: 13, margin: 0, fontWeight: 500, letterSpacing: 0.2 }}>The Curated Intelligence Practice Platform</p>
            </div>

            {/* Tabs */}
            <div role="tablist" style={{ display: "flex", background: "#f1f5f9", borderRadius: 14, padding: 4, marginBottom: 32 }}>
              {["login", "signup"].map(m => (
                <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(""); }}
                  className={`auth-tab-btn ${mode === m ? "active" : ""}`}>
                  {m === "login" ? "Sign In" : "Sign Up"}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handle(); }}>
              <div style={{ marginBottom: 24 }}>
                {mode === "signup" && (
                  <Field label="Full Name" value={name} onChange={setName} placeholder="Ravi Kumar" />
                )}
                <Field
                  label="Email Address"
                  value={email}
                  onChange={setEmail}
                  placeholder="student@example.com"
                  type="email"
                  autoComplete="email"
                  hint={email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Please enter a valid email" : email && !email.toLowerCase().endsWith("@gmail.com") ? "Gmail recommended for better sync" : ""}
                  hintType={email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "success" : "error"}
                />
                <Field
                  label="Password"
                  value={pwd}
                  onChange={setPwd}
                  placeholder="••••••••"
                  type="password"
                  autoComplete="current-password"
                  hint={pwd && pwd.length < 6 ? "Minimum 6 characters required" : pwd.length >= 6 ? "Password looks good" : ""}
                  hintType={pwd.length >= 6 ? "success" : "error"}
                />
                {mode === "login" && (
                  <button type="button" onClick={handlePasswordReset} style={{ border: 0, background: 'none', color: '#2563eb', cursor: 'pointer', padding: '4px 0', fontSize: 12, fontFamily: 'inherit' }}>
                    Forgot password?
                  </button>
                )}
                {mode === "signup" && (
                  <Field label="Referral Code (Optional)" value={referralCode} onChange={setReferralCode} placeholder="EAMCET-XXXXXX" />
                )}
              </div>

              <NotificationBar message={err} type="error" onClose={() => setErr("")} />
              <NotificationBar message={notice} type="success" onClose={() => setNotice("")} />

              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? "Optimizing..." : mode === "login" ? "Enter Dashboard →" : "Create Account →"}
              </button>
            </form>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
              <div style={{ flex: 1, height: 1, background: "#eef2f6" }} />
              <span style={{ color: "#94a3b8", fontSize: 10, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700 }}>OR</span>
              <div style={{ flex: 1, height: 1, background: "#eef2f6" }} />
            </div>

            <button className="auth-google-btn" onClick={handleGoogleLogin} disabled={loading}>
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 8, color: "#64748b" }}>
                  <span style={{ width: 16, height: 16, border: "2px solid #e2e8f0", borderTop: "2px solid #102a43", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
                  Connecting…
                </span>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                  Continue with Google
                </>
              )}
            </button>
            <br></br>
            <p style={{ color: "#555b66", fontSize: 11, textAlign: "center", margin: 0, fontWeight: 500 }}>
              Quiet Focus Interface • Secure Data Sync
            </p>
          </>
      </div>
    </div>
  );
}

export default AuthPage;
