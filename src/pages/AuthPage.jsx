import { useState, useEffect, useRef } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Tag,
  Target,
  UserRound,
  XCircle,
} from "lucide-react";
import { handoffToApp } from "../lib/authBridge.js";
import { MascotSticker, MascotStyles } from "../components/MascotSticker.jsx";

const EMPTY_OTP = ["", "", "", "", "", ""];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function scrollAuthTop() {
  if (typeof window !== "undefined" && window.innerWidth <= 900) window.scrollTo(0, 0);
}

const AUTH_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap');

  .ax-page {
    box-sizing: border-box;
    min-height: 100vh; min-height: 100dvh; width: 100%; background: #0a0a0a; color: #f5f5f5;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
    padding: 32px 24px; position: relative; overflow: hidden;
  }
  .ax-page *, .ax-page *::before, .ax-page *::after { box-sizing: border-box; }
  .ax-page button, .ax-page a, .ax-page input {
    -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  }
  .ax-eamy-idle { opacity: .45; animation: none !important; transform: none !important; transition: none !important; }
  .ax-glow { position: absolute; border-radius: 50%; filter: blur(90px); pointer-events: none; }
  .ax-glow-one { width: 460px; height: 460px; background: rgba(200,247,81,.16); top: -160px; left: -140px; }
  .ax-glow-two { width: 520px; height: 520px; background: rgba(125,211,252,.10); bottom: -220px; right: -160px; }
  .ax-grid-lines {
    position: absolute; inset: 0; pointer-events: none;
    background-image: linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px);
    background-size: 44px 44px;
    -webkit-mask-image: radial-gradient(ellipse at center, black 30%, transparent 78%);
    mask-image: radial-gradient(ellipse at center, black 30%, transparent 78%);
  }
  .ax-shell {
    position: relative; z-index: 2; width: 100%; max-width: 1080px;
    display: grid; grid-template-columns: 1.05fr .95fr;
    background: #101010; border: 1px solid #222; border-radius: 28px;
    overflow: hidden; box-shadow: 0 40px 120px rgba(0,0,0,.6);
  }
  .ax-showcase {
    padding: 44px 44px 38px;
    background: radial-gradient(circle at 20% 0%, rgba(200,247,81,.12), transparent 55%), #0d0d0d;
    border-right: 1px solid #1e1e1e;
    display: flex; flex-direction: column; justify-content: space-between; gap: 30px;
  }
  .ax-brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; align-self: flex-start; }
  .ax-brand img { height: 24px; width: auto; display: block; }
  .ax-brand-name { font-family: 'Anton', sans-serif; font-size: 24px; font-weight: 400; line-height: 1; letter-spacing: 0.03em; text-transform: uppercase; color: #f5f5f5; }
  .ax-brand-name span { color: #c8f751; }
  .ax-headline { margin: 0 0 14px; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.08; letter-spacing: -0.03em; font-weight: 800; color: #ffffff; }
  .ax-headline em { font-style: normal; color: #c8f751; }
  .ax-lead { margin: 0; max-width: 400px; color: #9a9a9a; font-size: 15px; line-height: 1.65; }
  .ax-hero-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .ax-features { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 13px; }
  .ax-feature { display: flex; align-items: center; gap: 12px; color: #d4d4d4; font-size: 14px; font-weight: 500; }
  .ax-feature-icon { width: 34px; height: 34px; border-radius: 10px; background: rgba(200,247,81,.1); border: 1px solid rgba(200,247,81,.2); color: #c8f751; display: grid; place-items: center; flex-shrink: 0; }
  .ax-showcase-foot { display: flex; align-items: center; gap: 8px; color: #6f6f6f; font-size: 12px; font-weight: 500; }
  .ax-panel { padding: 44px 40px; background: #101010; display: flex; flex-direction: column; justify-content: center; }
  .ax-mobile-top { display: none; }
  .ax-title { margin: 0 0 6px; font-size: 26px; font-weight: 800; letter-spacing: -0.03em; color: #ffffff; }
  .ax-sub { margin: 0 0 26px; color: #8f8f8f; font-size: 14px; line-height: 1.55; }
  .ax-sub strong { color: #f5f5f5; font-weight: 700; }
  .ax-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; background: #171717; border: 1px solid #262626; border-radius: 14px; padding: 5px; margin-bottom: 24px; }
  .ax-tab { border: 0; border-radius: 10px; padding: 11px 0; background: transparent; color: #9a9a9a; font-family: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; transition: all .18s ease; }
  .ax-tab:hover { color: #e5e5e5; }
  .ax-tab.active { background: #c8f751; color: #0b0b0b; font-weight: 800; box-shadow: 0 8px 22px rgba(200,247,81,.18); }
  .ax-field { margin-bottom: 16px; }
  .ax-label { display: block; margin-bottom: 8px; color: #8a8a8a; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
  .ax-input-wrap { position: relative; }
  .ax-input-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #6f6f6f; display: flex; pointer-events: none; }
  .ax-input { width: 100%; padding: 14px 14px 14px 42px; background: #0d0d0d; border: 1.5px solid #2a2a2a; border-radius: 13px; color: #f5f5f5; font-family: inherit; font-size: 14px; font-weight: 500; transition: border-color .18s ease, box-shadow .18s ease; }
  .ax-input::placeholder { color: #5e5e5e; }
  .ax-input:focus { outline: none; border-color: #c8f751; box-shadow: 0 0 0 4px rgba(200,247,81,.12); background: #0f0f0f; }
  .ax-input.has-toggle { padding-right: 46px; }
  .ax-toggle { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 34px; height: 34px; border: 0; border-radius: 9px; background: transparent; color: #8a8a8a; display: grid; place-items: center; cursor: pointer; }
  .ax-toggle:hover { background: #1c1c1c; color: #e5e5e5; }
  .ax-hint { margin: 7px 0 0 2px; font-size: 11.5px; font-weight: 600; color: #8a8a8a; }
  .ax-hint.ok { color: #c8f751; }
  .ax-hint.bad { color: #ff8a8a; }
  .ax-link-btn { background: none; border: 0; padding: 0; color: #c8f751; font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
  .ax-link-btn:hover { text-decoration: underline; }
  .ax-forgot-row { display: flex; justify-content: flex-end; margin: -4px 0 14px; }
  .ax-alert { display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; border-radius: 12px; font-size: 13px; line-height: 1.45; margin-bottom: 16px; }
  .ax-alert svg { flex-shrink: 0; margin-top: 1px; }
  .ax-alert.error { background: rgba(255,107,107,.08); border: 1px solid rgba(255,107,107,.3); color: #ffb3b3; }
  .ax-alert.success { background: rgba(200,247,81,.08); border: 1px solid rgba(200,247,81,.28); color: #dcff8c; }
  .ax-btn-primary { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 9px; padding: 14px 18px; background: #c8f751; color: #0b0b0b; border: 0; border-radius: 13px; font-family: inherit; font-size: 14.5px; font-weight: 800; cursor: pointer; transition: all .18s ease; box-shadow: 0 10px 26px rgba(200,247,81,.16); }
  .ax-btn-primary:hover:not(:disabled) { background: #d6ff66; transform: translateY(-1px); }
  .ax-btn-primary:active:not(:disabled) { transform: translateY(0); }
  .ax-btn-primary:disabled { opacity: .55; cursor: not-allowed; }
  .ax-divider { display: flex; align-items: center; gap: 12px; margin: 20px 0; color: #666; font-size: 10.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
  .ax-divider::before, .ax-divider::after { content: ''; flex: 1; height: 1px; background: #232323; }
  .ax-google-btn { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 16px; background: #151515; border: 1.5px solid #292929; border-radius: 13px; color: #f0f0f0; font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer; transition: all .18s ease; }
  .ax-google-btn:hover:not(:disabled) { background: #1a1a1a; border-color: #3a3a3a; transform: translateY(-1px); }
  .ax-google-btn:disabled { opacity: .6; cursor: not-allowed; }
  .ax-footnote { display: flex; align-items: center; justify-content: center; gap: 7px; margin-top: 20px; color: #6f6f6f; font-size: 11.5px; text-align: center; }
  .ax-legal-links { display: flex; align-items: center; justify-content: center; gap: 7px; margin-top: 10px; color: #4f4f4f; font-size: 11.5px; }
  .ax-legal-links a { color: #8a8a8a; text-decoration: none; font-weight: 600; }
  .ax-legal-links a:hover { color: #c8f751; }
  .ax-otp-icon { width: 52px; height: 52px; border-radius: 15px; background: rgba(200,247,81,.1); border: 1px solid rgba(200,247,81,.25); color: #c8f751; display: grid; place-items: center; margin-bottom: 18px; }
  .ax-otp-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin: 18px 0; }
  .ax-otp-box { width: 100%; height: 58px; padding: 0; text-align: center; font-family: inherit; font-size: 22px; font-weight: 800; color: #f5f5f5; background: #0d0d0d; border: 1.5px solid #2a2a2a; border-radius: 13px; transition: all .16s ease; }
  .ax-otp-box:focus { outline: none; border-color: #c8f751; box-shadow: 0 0 0 4px rgba(200,247,81,.12); }
  .ax-otp-box.filled { border-color: rgba(200,247,81,.5); color: #c8f751; }
  .ax-back-btn { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; background: none; border: 0; padding: 0; margin-bottom: 20px; color: #8a8a8a; font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
  .ax-back-btn:hover { color: #f5f5f5; }
  .ax-resend-row { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 16px; font-size: 12.5px; color: #8a8a8a; }
  .ax-resend-btn { background: none; border: 0; padding: 0; color: #c8f751; font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .ax-resend-btn:disabled { color: #5e5e5e; cursor: default; }
  .ax-spin { animation: axSpin .8s linear infinite; }
  @keyframes axSpin { to { transform: rotate(360deg); } }
  .ax-loading { min-height: 100vh; display: grid; place-items: center; text-align: center; color: #9a9a9a; font-size: 14px; font-weight: 600; }

  @media (hover: none) {
    .ax-btn-primary:hover:not(:disabled),
    .ax-google-btn:hover:not(:disabled) { transform: none; }
    .ax-btn-primary:active:not(:disabled),
    .ax-google-btn:active:not(:disabled) { transform: scale(.985); }
  }

  @media (max-width: 900px) {
    .ax-page { padding: 28px 18px; }
    .ax-shell { grid-template-columns: 1fr; max-width: 440px; border-radius: 26px; }
    .ax-showcase { display: none; }
    .ax-panel { padding: 30px 26px 32px; }
    .ax-mobile-top {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      margin-bottom: 26px;
    }
    .ax-mobile-brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; }
    .ax-mobile-brand img { height: 25px; width: auto; display: block; }
    .ax-mobile-brand .ax-brand-name { font-size: 19px; }
    .ax-mobile-eamy { height: 64px; width: auto; flex-shrink: 0; }
  }

  @media (max-width: 640px) {
    .ax-page {
      padding: 0; align-items: stretch; display: block;
      min-height: 100vh; min-height: 100dvh; overflow: hidden;
    }
    .ax-shell {
      display: block; max-width: none; min-height: 100vh; min-height: 100dvh;
      background: transparent; border: 0; border-radius: 0; box-shadow: none; overflow: visible;
    }
    .ax-panel {
      width: 100%; max-width: 440px; margin: 0 auto; justify-content: flex-start;
      padding: calc(env(safe-area-inset-top, 0px) + 18px) 20px calc(env(safe-area-inset-bottom, 0px) + 30px);
      background: transparent;
    }

    .ax-glow { filter: blur(70px); }
    .ax-glow-one { width: 320px; height: 320px; top: -170px; left: -120px; background: rgba(200,247,81,.2); }
    .ax-glow-two { display: none; }
    .ax-grid-lines {
      background-size: 36px 36px;
      -webkit-mask-image: linear-gradient(to bottom, black, transparent 52%);
      mask-image: linear-gradient(to bottom, black, transparent 52%);
    }

    .ax-mobile-top { margin-bottom: 22px; }
    .ax-mobile-brand img { height: 26px; }
    .ax-mobile-eamy { height: 62px; margin-right: -4px; }

    .ax-title { font-size: 30px; line-height: 1.1; margin-bottom: 8px; }
    .ax-sub { font-size: 14.5px; margin-bottom: 22px; }

    .ax-tabs { padding: 4px; border-radius: 16px; margin-bottom: 20px; gap: 4px; }
    .ax-tab { min-height: 44px; padding: 0; font-size: 14.5px; border-radius: 12px; }

    .ax-field { margin-bottom: 15px; }
    .ax-label { font-size: 11.5px; letter-spacing: .07em; margin-bottom: 7px; }
    .ax-input {
      min-height: 54px; font-size: 16px; border-radius: 15px;
      padding: 15px 15px 15px 44px;
    }
    .ax-input.has-toggle { padding-right: 54px; }
    .ax-input-icon { left: 15px; }
    .ax-toggle { width: 44px; height: 44px; right: 5px; border-radius: 12px; }
    .ax-hint { font-size: 12px; margin-top: 6px; }
    .ax-forgot-row { margin: 0 0 14px; }
    .ax-link-btn { display: inline-flex; align-items: center; min-height: 38px; padding: 8px 0; font-size: 13.5px; }

    .ax-alert { padding: 12px 14px; border-radius: 14px; font-size: 13.5px; margin-bottom: 14px; }
    .ax-btn-primary {
      min-height: 54px; padding: 15px 18px; font-size: 16px; border-radius: 15px;
      box-shadow: 0 12px 28px rgba(200,247,81,.2);
    }
    .ax-google-btn { min-height: 54px; padding: 14px 16px; font-size: 15px; border-radius: 15px; }
    .ax-divider { margin: 18px 0; font-size: 11px; }
    .ax-footnote { margin-top: 16px; font-size: 12px; }

    .ax-back-btn {
      min-height: 44px; padding: 8px 4px 8px 0; margin-bottom: 10px;
      font-size: 13.5px; gap: 8px;
    }
    .ax-otp-icon { width: 56px; height: 56px; border-radius: 17px; margin-bottom: 16px; }
    .ax-otp-row { gap: 7px; margin: 16px 0 18px; }
    .ax-otp-box { height: 56px; min-width: 0; font-size: 24px; border-radius: 14px; }
    .ax-resend-row { flex-wrap: wrap; gap: 0 4px; margin-top: 10px; font-size: 13px; }
    .ax-resend-btn { display: inline-flex; align-items: center; min-height: 42px; padding: 8px 6px; font-size: 13.5px; }
    .ax-loading { padding: 24px; }
  }

  @media (max-width: 380px) {
    .ax-panel { padding-left: 16px; padding-right: 16px; }
    .ax-title { font-size: 27px; }
    .ax-mobile-eamy { height: 54px; }
    .ax-otp-row { gap: 5px; }
    .ax-otp-box { height: 52px; font-size: 21px; border-radius: 12px; }
  }
`;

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

async function postOtp(action, code) {
  const user = window._firebaseAuth?.currentUser;
  if (!user) throw new Error("Your session expired. Please sign in again.");
  const token = await user.getIdToken();
  const response = await fetch("/api/auth/otp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, code }),
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
  if (!response.ok) {
    const messages = {
      EMAIL_NOT_CONFIGURED: "Email verification is not set up yet. Please use Google sign-in for now.",
      EMAIL_SEND_FAILED: "We could not send the code email. Please try again in a moment.",
    };
    const error = new Error(messages[data.code] || data.error || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function Alert({ type, children }) {
  if (!children) return null;
  const isSuccess = type === "success";
  return (
    <div className={`ax-alert ${isSuccess ? "success" : "error"}`} role={isSuccess ? "status" : "alert"}>
      {isSuccess ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
      <span>{children}</span>
    </div>
  );
}

function AuthPage({ user, onLogin, defaultMode = "login" }) {
  const [mode, setMode] = useState(defaultMode); // "login" | "signup"
  const [step, setStep] = useState("form"); // "form" | "otp"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(EMPTY_OTP);
  const [resendIn, setResendIn] = useState(0);
  const otpRefs = useRef([]);
  const [checkingRedirect, setCheckingRedirect] = useState(() => {
    try { return sessionStorage.getItem("eamcet_google_redirect") === "1"; } catch (_) { return false; }
  });

  const otpCode = otpDigits.join("");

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
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get("ref");
    if (refCode) {
      sessionStorage.setItem("eamcet_referral_code", refCode);
      setReferralCode(refCode);
    } else {
      const stored = sessionStorage.getItem("eamcet_referral_code");
      if (stored) setReferralCode(stored);
    }
  }, []);

  // Resend countdown
  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((prev) => (prev <= 1 ? 0 : prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErr("");
    setNotice("");
    scrollAuthTop();
  };

  const sendOtp = async (targetEmail) => {
    setOtpEmail(targetEmail);
    setOtpDigits(EMPTY_OTP);
    setStep("otp");
    setErr("");
    setNotice(`We sent a 6-digit code to ${targetEmail}. It expires in 10 minutes.`);
    setResendIn(45);
    scrollAuthTop();
    try {
      await postOtp("send");
      otpRefs.current[0]?.focus();
    } catch (e) {
      setResendIn(e?.status === 429 ? 15 : 0);
      setNotice("");
      setErr(e?.message || "Could not send the verification code.");
    }
  };

  const handle = async () => {
    if (!email || !pwd) { setErr("Please fill all fields."); return; }
    if (mode === "signup" && !name.trim()) { setErr("Please enter your full name."); return; }
    if (!EMAIL_PATTERN.test(email)) { setErr("Please enter a valid email address."); return; }
    if (pwd.length < 6) { setErr("Password must be at least 6 characters."); return; }

    setLoading(true); setErr(""); setNotice("");

    try {
      if (!window._firebaseAuth) {
        throw new Error("Authentication is not configured. Add the Firebase environment variables before using sign-in.");
      }

      if (mode === "login") {
        const cred = await signInWithEmailAndPassword(window._firebaseAuth, email, pwd);
        if (!cred.user.emailVerified && cred.user.providerData.some((provider) => provider.providerId === "password")) {
          await sendOtp(cred.user.email);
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
        if (referralCode.trim()) sessionStorage.setItem("eamcet_referral_code", referralCode.trim());
        const cred = await createUserWithEmailAndPassword(window._firebaseAuth, email, pwd);
        await updateProfile(cred.user, { displayName: name.trim() });
        await sendOtp(cred.user.email);
      }
    } catch (e) {
      console.error("[Auth Error]", e.code, e.message);
      const messages = {
        "auth/invalid-credential": "Incorrect email or password. Please try again.",
        "auth/user-not-found": "No account found for this email address.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/email-already-in-use": "An account already exists with this email address. Sign in instead.",
        "auth/weak-password": "Your password is too weak. It must be at least 6 characters.",
        "auth/too-many-requests": "Too many failed login attempts. Please try again later.",
        "auth/network-request-failed": "Network error. Please check your internet connection.",
      };
      setErr(messages[e.code] || e.message || "Authentication failed. Please try again.");
    }
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) { setErr("Enter the 6-digit code sent to your email."); return; }
    setLoading(true); setErr(""); setNotice("");
    try {
      await postOtp("verify", otpCode);
      const currentUser = window._firebaseAuth?.currentUser;
      if (currentUser) {
        await currentUser.reload();
        // Force-refresh ID token so email_verified: true is present for /api/auth/bridge handoff.
        await currentUser.getIdToken(true);
      }
      const payload = {
        uid: currentUser?.uid,
        name: currentUser?.displayName || name.trim() || email.split("@")[0] || "User",
        email: currentUser?.email || otpEmail,
        emailVerified: true,
      };
      setNotice("Email verified. Opening your dashboard…");
      await completeAuthentication(payload);
    } catch (e) {
      setErr(e?.message || "Could not verify the code. Please try again.");
    }
    setLoading(false);
  };

  const handleResend = async () => {
    if (resendIn > 0 || loading) return;
    setLoading(true); setErr(""); setNotice("");
    try {
      await postOtp("send");
      setOtpDigits(EMPTY_OTP);
      setNotice(`We sent a new code to ${otpEmail}.`);
      setResendIn(45);
      otpRefs.current[0]?.focus();
    } catch (e) {
      if (e?.status === 429) setResendIn(15);
      setErr(e?.message || "Could not resend the code. Please try again.");
    }
    setLoading(false);
  };

  const handleBackToForm = async () => {
    try {
      const currentUser = window._firebaseAuth?.currentUser;
      if (currentUser && !currentUser.emailVerified) await signOut(window._firebaseAuth);
    } catch (_) {}
    setStep("form");
    setOtpDigits(EMPTY_OTP);
    setErr("");
    setNotice("");
    setPwd("");
    setResendIn(0);
    scrollAuthTop();
  };

  const handleDigitChange = (index, raw) => {
    const clean = raw.replace(/\D/g, "");
    setErr("");
    if (!clean) {
      setOtpDigits((prev) => prev.map((d, i) => (i === index ? "" : d)));
      return;
    }
    setOtpDigits((prev) => {
      const next = [...prev];
      if (clean.length > 1) {
        for (let i = index; i < 6 && i - index < clean.length; i += 1) next[i] = clean[i - index];
        const last = Math.min(5, index + clean.length - 1);
        otpRefs.current[last]?.focus();
      } else {
        next[index] = clean;
        if (index < 5) otpRefs.current[index + 1]?.focus();
      }
      return next;
    });
  };

  const handleDigitKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      e.preventDefault();
      setOtpDigits((prev) => prev.map((d, i) => (i === index - 1 ? "" : d)));
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const text = (e.clipboardData || window.clipboardData)?.getData("text") || "";
    const clean = text.replace(/\D/g, "").slice(0, 6);
    if (!clean) return;
    e.preventDefault();
    const next = EMPTY_OTP.map((_, i) => clean[i] || "");
    setOtpDigits(next);
    setErr("");
    otpRefs.current[Math.min(clean.length, 5)]?.focus();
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
      <div className="ax-page">
        <style>{AUTH_STYLES}</style>
        <div className="ax-loading">
          <div>
            <Loader2 size={34} color="#c8f751" className="ax-spin" style={{ margin: "0 auto 14px" }} />
            <p style={{ margin: 0 }}>Signing you in…</p>
          </div>
        </div>
      </div>
    );
  }

  const emailHint = !email
    ? ""
    : !EMAIL_PATTERN.test(email)
      ? { text: "Enter a valid email address", ok: false }
      : email.toLowerCase().endsWith("@gmail.com")
        ? { text: "Gmail detected. We will send your code here.", ok: true }
        : { text: "Gmail is fastest. Any email works.", ok: true };
  const pwdHint = !pwd ? "" : pwd.length < 6 ? { text: "Minimum 6 characters", ok: false } : { text: "Looks good", ok: true };

  return (
    <div className="ax-page">
      <MascotStyles />
      <style>{AUTH_STYLES}</style>
      <div className="ax-glow ax-glow-one" />
      <div className="ax-glow ax-glow-two" />
      <div className="ax-grid-lines" />

      <div className="ax-shell">
        <aside className="ax-showcase">
          <a className="ax-brand" href="/">
            <img src="/logo-white.png" alt="EAMCET Pro logo" />
            <span className="ax-brand-name">EAMCET<span>PRO</span></span>
          </a>

          <div>
            <h1 className="ax-headline">Practice smarter.<br /><em>Rank higher.</em></h1>
            <p className="ax-lead">Full-length EAMCET papers, instant performance analysis and a rank predictor — in one calm workspace.</p>
          </div>

          <div className="ax-hero-row">
            <ul className="ax-features">
              <li className="ax-feature"><span className="ax-feature-icon"><BookOpen size={17} /></span> 27 full-length PYQ papers</li>
              <li className="ax-feature"><span className="ax-feature-icon"><BarChart3 size={17} /></span> Instant score analysis</li>
              <li className="ax-feature"><span className="ax-feature-icon"><Target size={17} /></span> Rank predictor &amp; roadmaps</li>
            </ul>
            <MascotSticker name="hero" size={136} alt="Eamy, the EAMCET Pro mascot" />
          </div>

          <div className="ax-showcase-foot"><ShieldCheck size={14} /> Built for EAMCET aspirants across Telangana &amp; Andhra Pradesh</div>
        </aside>

        <main className="ax-panel">
          <div className="ax-mobile-top">
            <a className="ax-mobile-brand" href="/">
              <img src="/logo-white.png" alt="EAMCET Pro logo" />
              <span className="ax-brand-name">EAMCET<span>PRO</span></span>
            </a>
            <MascotSticker name="hero" size={56} className="ax-mobile-eamy" alt="Eamy, the EAMCET Pro mascot" />
          </div>
          {step === "otp" ? (
            <>
              <button type="button" className="ax-back-btn" onClick={handleBackToForm}>
                <ArrowLeft size={14} /> Back to {mode === "signup" ? "sign up" : "sign in"}
              </button>
              <div className="ax-otp-icon"><Mail size={24} /></div>
              <h2 className="ax-title">Check your inbox</h2>
              <p className="ax-sub">
                We sent a 6-digit code to <strong>{otpEmail}</strong>. Enter it below to verify your email.
              </p>

              <div className="ax-otp-row" onPaste={handleOtpPaste}>
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => { otpRefs.current[index] = el; }}
                    className={`ax-otp-box ${digit ? "filled" : ""}`}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(e, index)}
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={6}
                    aria-label={`Verification code digit ${index + 1}`}
                  />
                ))}
              </div>

              <Alert type="error">{err}</Alert>
              <Alert type="success">{notice}</Alert>

              <button type="button" className="ax-btn-primary" onClick={handleVerifyOtp} disabled={loading || otpCode.length !== 6}>
                {loading ? (
                  <><Loader2 size={17} className="ax-spin" /> Verifying…</>
                ) : (
                  <>{mode === "signup" ? "Verify & create account" : "Verify & sign in"} <ArrowRight size={17} /></>
                )}
              </button>

              <div className="ax-resend-row">
                Didn't get the code?
                <button type="button" className="ax-resend-btn" onClick={handleResend} disabled={resendIn > 0 || loading}>
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                </button>
              </div>
              <div className="ax-footnote"><Lock size={13} /> Check spam or promotions if it does not arrive in a minute.</div>
            </>
          ) : (
            <>
              <h2 className="ax-title">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
              <p className="ax-sub">
                {mode === "login"
                  ? "Sign in to continue your EAMCET preparation."
                  : "Enter your details and we will email a 6-digit code to verify your Gmail."}
              </p>

              <div className="ax-tabs" role="tablist">
                {[["login", "Sign in"], ["signup", "Sign up"]].map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    className={`ax-tab ${mode === m ? "active" : ""}`}
                    onClick={() => switchMode(m)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handle(); }}>
                {mode === "signup" && (
                  <div className="ax-field">
                    <label className="ax-label" htmlFor="ax-name">Full name</label>
                    <div className="ax-input-wrap">
                      <span className="ax-input-icon"><UserRound size={17} /></span>
                      <input
                        id="ax-name"
                        className="ax-input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ravi Kumar"
                        autoComplete="name"
                      />
                    </div>
                  </div>
                )}

                <div className="ax-field">
                  <label className="ax-label" htmlFor="ax-email">Email address</label>
                  <div className="ax-input-wrap">
                    <span className="ax-input-icon"><Mail size={17} /></span>
                    <input
                      id="ax-email"
                      className="ax-input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      autoComplete="email"
                    />
                  </div>
                  {emailHint && <p className={`ax-hint ${emailHint.ok ? "ok" : "bad"}`}>{emailHint.text}</p>}
                </div>

                <div className="ax-field">
                  <label className="ax-label" htmlFor="ax-pwd">Password</label>
                  <div className="ax-input-wrap">
                    <span className="ax-input-icon"><Lock size={17} /></span>
                    <input
                      id="ax-pwd"
                      className={`ax-input has-toggle`}
                      type={showPwd ? "text" : "password"}
                      value={pwd}
                      onChange={(e) => setPwd(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                    />
                    <button
                      type="button"
                      className="ax-toggle"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? "Hide password" : "Show password"}
                      title={showPwd ? "Hide password" : "Show password"}
                    >
                      {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {pwdHint && <p className={`ax-hint ${pwdHint.ok ? "ok" : "bad"}`}>{pwdHint.text}</p>}
                </div>

                {mode === "login" && (
                  <div className="ax-forgot-row">
                    <button type="button" className="ax-link-btn" onClick={handlePasswordReset}>Forgot password?</button>
                  </div>
                )}

                {mode === "signup" && (
                  <div className="ax-field">
                    <label className="ax-label" htmlFor="ax-referral">Referral code <span style={{ textTransform: "none", fontWeight: 500 }}>(optional)</span></label>
                    <div className="ax-input-wrap">
                      <span className="ax-input-icon"><Tag size={17} /></span>
                      <input
                        id="ax-referral"
                        className="ax-input"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value)}
                        placeholder="EAMCET-XXXXXX"
                      />
                    </div>
                  </div>
                )}

                <Alert type="error">{err}</Alert>
                <Alert type="success">{notice}</Alert>

                <button type="submit" disabled={loading} className="ax-btn-primary">
                  {loading ? (
                    <><Loader2 size={17} className="ax-spin" /> Please wait…</>
                  ) : mode === "login" ? (
                    <>Sign in <ArrowRight size={17} /></>
                  ) : (
                    <>Continue <ArrowRight size={17} /></>
                  )}
                </button>
              </form>

              <div className="ax-divider">or</div>

              <button type="button" className="ax-google-btn" onClick={handleGoogleLogin} disabled={loading}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                Continue with Google
              </button>

              <div className="ax-footnote"><Lock size={13} /> Secure sign-in • Your data stays private</div>
              <div className="ax-legal-links">
                <a href="/privacy">Privacy Policy</a>
                <span>•</span>
                <a href="/terms">Terms &amp; Conditions</a>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default AuthPage;
