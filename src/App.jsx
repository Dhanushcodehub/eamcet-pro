import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { Routes, Route, useNavigate, Navigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";

// ── Lib ─────────────────────────────────────────────────────────────────────────
import { db } from "./lib/firebase.js";
import { getTodayStr, calcStreak, calcAccuracy, localSave, localLoad, mergeSessions, sessionKey, getActivePlan, getPlanExpiresAt, goToApp, goToMarketing, isAppHost, IS_LOCAL_DEV } from "./lib/utils.js";
import { handoffToApp } from "./lib/authBridge.js";

// ── Components ───────────────────────────────────────────────────────────────────
import Shell from "./components/Shell.jsx";
import SEO from "./components/SEO.jsx";

// ── Pages ────────────────────────────────────────────────────────────────────────
const LandingPage = lazy(() => import("./pages/LandingPage.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const PapersPage = lazy(() => import("./pages/PapersPage.jsx"));
const ExamPage = lazy(() => import("./pages/ExamPage.jsx"));
const AnalysisPage = lazy(() => import("./pages/AnalysisPage.jsx"));
const ProgressPage = lazy(() => import("./pages/ProgressPage.jsx"));
const LeaderboardPage = lazy(() => import("./pages/LeaderboardPage.jsx"));
const SyllabusPage = lazy(() => import("./pages/SyllabusPage.jsx"));
const FlashcardsPage = lazy(() => import("./pages/FlashcardsPage.jsx"));
const PredictorPage = lazy(() => import("./pages/PredictorPage.jsx"));
const PricingPage = lazy(() => import("./pages/PricingPage.jsx"));
const ReferPage = lazy(() => import("./pages/ReferPage.jsx"));
const VerifyPage = lazy(() => import("./pages/VerifyPage.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const AuthBridgePage = lazy(() => import("./pages/AuthBridgePage.jsx"));
const LogoutPage = lazy(() => import("./pages/LogoutPage.jsx"));

function PageFallback() {
  return <div style={{ minHeight: "50vh", display: "grid", placeItems: "center", color: "#64748b", fontSize: 13 }}>Loading…</div>;
}

// ─── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const navigate = useNavigate();
  const [user, setUser]               = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activePaper, setActivePaper] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [sessions, setSessions]       = useState([]);
  const sessionsRef = useRef([]);
  const [plan, setPlan]               = useState('free'); // 'free' | 'pro' | 'annual'
  const [planExpiresAt, setPlanExpiresAt] = useState(null);

  const loadUserData = async (currentUser) => {
    const cached = localLoad(currentUser.uid);
    const profile = await db.get(`users/${currentUser.uid}`);
    const remote = Array.isArray(profile?.sessions) ? profile.sessions : [];
    const merged = mergeSessions(remote, cached);
    sessionsRef.current = merged;
    setSessions(merged);
    localSave(currentUser.uid, merged);
    setPlan(getActivePlan(profile));
    setPlanExpiresAt(getPlanExpiresAt(profile));

    // Preserve profile/subscription fields while syncing offline attempts.
    if (merged.length !== remote.length || merged.some((s, i) => sessionKey(s) !== sessionKey(remote[i]))) {
      await db.update(`users/${currentUser.uid}`, { sessions: merged });
    }
    return profile;
  };

  // Guests go to the full sign-up page, never a sign-up pop-up.
  const handleRequireAuth = () => {
    if (isAppHost()) goToMarketing("/signup");
    else navigate("/signup");
  };

  // ── Auth persistence listener ─────────────────────────────────────────────
  useEffect(() => {
    if (!window._firebaseAuth) {
      setBootstrapping(false);
      if (isAppHost() && window.location.pathname !== "/bridge") {
        // Never expose a protected app route to the guest shell. Sending the
        // same path to the marketing domain would render /dashboard there and
        // open the guest sign-in modal over the app UI.
        goToMarketing("/login");
      }
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(window._firebaseAuth, (firebaseUser) => {
      if (firebaseUser) {
        const profilePromise = db.get(`users/${firebaseUser.uid}`).catch(() => null);
        const passwordProvider = firebaseUser.providerData.some((provider) => provider.providerId === "password");
        const emailVerified = !passwordProvider || firebaseUser.emailVerified;
        setUser({
          uid:   firebaseUser.uid,
          name:  firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User",
          email: firebaseUser.email,
          emailVerified,
        });

        // Suspension check runs in the background so it does not delay sign-in.
        profilePromise.then(async (profile) => {
          if (profile?.status === "suspended") {
            await signOut(window._firebaseAuth).catch(() => {});
            setUser(null);
            sessionsRef.current = [];
            setSessions([]);
            setPlan('free');
            setPlanExpiresAt(null);
            setBootstrapping(false);
            goToMarketing("/login?reason=suspended");
          }
        });

        if (emailVerified && isAppHost() && ["/", "/login", "/signup"].includes(window.location.pathname)) {
          goToApp("/dashboard");
        }
        if (emailVerified && !isAppHost() && ["/login", "/signup", "/pricing", "/refer", "/dashboard", "/papers", "/progress", "/flashcards", "/leaderboard", "/syllabus", "/predictor", "/admin"].includes(window.location.pathname)) {
          handoffToApp().catch((error) => console.error("[Auth bridge] Could not open app:", error));
        }
      } else {
        setUser(null);
        sessionsRef.current = [];
        setSessions([]);
        setPlan('free');
        setPlanExpiresAt(null);
        if (isAppHost() && window.location.pathname !== "/bridge") {
          // A signed-out user must leave the app host entirely. Clear the
          // marketing session too, so sign-in is required again.
          if (IS_LOCAL_DEV) {
            const path = window.location.pathname;
            if (path !== "/logout" && path !== "/login" && path !== "/signup" && path !== "/verify") navigate("/login");
          } else {
            goToMarketing("/logout");
          }
        }
      }
      setBootstrapping(false);
    });
    return () => unsubscribe();
  }, [navigate]);

  // A page restored from the browser back-forward cache does not re-run the
  // auth listener. Still send a signed-in user on the login page to the app.
  useEffect(() => {
    const resumeHandoff = () => {
      if (!window._firebaseAuth?.currentUser || isAppHost()) return;
      if (!["/login", "/signup"].includes(window.location.pathname)) return;
      handoffToApp().catch((error) => console.error("[Auth bridge] Could not open app:", error));
    };
    window.addEventListener("pageshow", resumeHandoff);
    return () => window.removeEventListener("pageshow", resumeHandoff);
  }, []);

  // ── Load sessions + plan (localStorage first, then Firestore) ───────────────
  useEffect(() => {
    if (!user) { sessionsRef.current = []; setSessions([]); setPlan('free'); setPlanExpiresAt(null); return; }

    loadUserData(user)
      .then(d => {
        // Make sure every account has a profile document so the admin console
        // can list real signups (even before their first paper).
        if (!d) {
          db.update(`users/${user.uid}`, {
            name: user.name,
            email: user.email,
            joinedAt: Date.now(),
          }).catch(() => {});
        }
        // Track unique referral if they just signed up using a URL
        if (!d?.referredBy) {
          const refCode = sessionStorage.getItem('eamcet_referral_code');
          const myCode = `EAMCET-${user.uid.slice(0, 8).toUpperCase()}`;
          if (refCode) {
            if (refCode !== myCode) {
              Promise.all([
                db.update(`users/${user.uid}`, { 
                  referredBy: refCode, 
                  referralCredited: false,
                  joinedAt: Date.now()
                }),
                db.update(`leaderboard/${user.uid}`, {
                  referredBy: refCode
                })
              ]);
            }
            sessionStorage.removeItem('eamcet_referral_code');
          }
        } else {
        }
      })
      .catch(() => {/* localStorage already displayed */});
  }, [user]);

  const refreshEntitlement = async () => {
    if (!user) return;
    const profile = await db.get(`users/${user.uid}`);
    setPlan(getActivePlan(profile));
    setPlanExpiresAt(getPlanExpiresAt(profile));
  };

  useEffect(() => {
    if (!planExpiresAt || planExpiresAt <= Date.now() || plan === 'free') return undefined;
    const timer = window.setTimeout(() => {
      setPlan('free');
      setPlanExpiresAt(null);
    }, planExpiresAt - Date.now() + 1);
    return () => window.clearTimeout(timer);
  }, [plan, planExpiresAt]);

  // ── Save session after exam ───────────────────────────────────────────────────
  const saveSession = async (rawSession) => {
    const session = {
      ...JSON.parse(JSON.stringify(rawSession)),
      sessionId: rawSession.sessionId || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
      completedAt: Date.now(),
    };
    const updated = mergeSessions(sessionsRef.current, [session]);
    sessionsRef.current = updated;
    setSessions(updated);
    localSave(user.uid, updated);

    try {
      await db.update(`users/${user.uid}`, { sessions: updated });
      await db.update(`leaderboard/${user.uid}`, {
        uid:        user.uid,
        name:       user.name,
        streak:     calcStreak(updated),
        accuracy:   calcAccuracy(updated),
        papers:     updated.length,
        lastActive: getTodayStr(),
        updatedAt:  Date.now(),
      });
    } catch (e) {
      console.error("Failed to save to Firestore:", e);
    }
  };

  const handleLogout = async () => {
    if (window._firebaseAuth) await signOut(window._firebaseAuth).catch(() => {});
    sessionStorage.removeItem("eamcet_google_redirect");
    setUser(null);
    goToMarketing("/logout");
  };

  const streak     = calcStreak(sessions);
  const accuracy   = calcAccuracy(sessions);
  const totalPapers = sessions.length;

  // ── Bootstrapping spinner ─────────────────────────────────────────────────────
  if (bootstrapping) {
    return (
      <div style={{ minHeight: "100vh", background: "#f8faff", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ width: 40, height: 40, border: "3px solid rgba(37,99,235,0.1)", borderTop: "3px solid #2563eb", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  // ── Main App Render ─────────────────────────────────────────────────────────
  return (
    <>
      <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<>
          <SEO title="Sign In to Your Account - EAMCET Pro" description="Securely log in to your EAMCET Pro account to access mock tests and analytics." path="/login" />
          <AuthPage user={user} onLogin={u => { setUser(u); if (u.emailVerified) goToApp("/dashboard"); }} defaultMode="login" />
        </>} />
        <Route path="/signup" element={<>
          <SEO title="Create Your Account - EAMCET Pro" description="Join thousands of EAMCET aspirants. Create your free account and start practicing with official mock tests." path="/signup" />
          <AuthPage user={user} onLogin={u => { setUser(u); if (u.emailVerified) goToApp("/dashboard"); }} defaultMode="signup" />
        </>} />
        <Route path="/verify" element={<>
          <SEO title="Verify Email" description="Confirm your email address to activate your EAMCET Pro account." path="/verify" />
          <VerifyPage onVerified={(u) => { setUser(u); goToApp("/dashboard"); }} />
        </>} />
        <Route path="/bridge" element={<AuthBridgePage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/pricing" element={<PricingPage user={user} plan={plan} onPaymentConfirmed={refreshEntitlement} />} />
        <Route path="/refer" element={<ReferPage user={user} plan={plan} />} />
        <Route path="/admin" element={<AdminPage />} />
        
        {/* Shell-wrapped routes */}
        <Route path="/*" element={
          <Shell user={user} plan={plan} onLogout={handleLogout}>
            <Routes>
              <Route path="dashboard" element={<>
                <SEO title="Dashboard" description="Your EAMCET Pro dashboard." path="/dashboard" />
                <Dashboard user={user} plan={plan} streak={streak} accuracy={accuracy} totalPapers={totalPapers} sessions={sessions} onStartPaper={p => { if(!user) { handleRequireAuth(); return; } setActivePaper(p); navigate("/exam"); }} onRequireAuth={handleRequireAuth} />
              </>} />

              <Route path="papers" element={<>
                <SEO title="Practice Papers" description="Access full-length EAMCET practice papers and mock tests." path="/papers" />
                <PapersPage plan={plan} sessions={sessions} onStart={p => { if(!user) { handleRequireAuth(); return; } setActivePaper(p); navigate("/exam"); }} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="progress" element={<>
                <SEO title="My Progress" description="Detailed analysis of your preparation progress." path="/progress" />
                <ProgressPage user={user} plan={plan} sessions={sessions} streak={streak} accuracy={accuracy} onRequireAuth={handleRequireAuth} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="flashcards" element={<>
                <SEO title="Flashcards" description="Study EAMCET concepts with smart flashcards." path="/flashcards" />
                <FlashcardsPage plan={plan} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="leaderboard" element={<>
                <SEO title="Leaderboard" description="See where you stand among thousands of EAMCET aspirants." path="/leaderboard" />
                <LeaderboardPage user={user} plan={plan} streak={streak} accuracy={accuracy} sessions={sessions} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="syllabus" element={<>
                <SEO title="Syllabus" description="Complete EAMCET syllabus for Physics, Chemistry, Mathematics, and Biology." path="/syllabus" />
                <SyllabusPage />
              </>} />

              <Route path="predictor" element={<>
                <SEO title="College Predictor" description="EAMCET rank and college predictor tool based on 2024 data." path="/predictor" />
                <PredictorPage plan={plan} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="pricing" element={<>
                <SEO title="Pricing" description="EAMCET Pro plans — Free, Pro at ₹199/month, and Annual." path="/pricing" />
                <PricingPage user={user} plan={plan} onPaymentConfirmed={refreshEntitlement} />
              </>} />

              <Route path="refer" element={<>
                <SEO title="Refer & Earn" description="Refer friends to EAMCET Pro and earn free Pro access." path="/refer" />
                <ReferPage user={user} plan={plan} />
              </>} />

              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Shell>
        } />

        {/* Full-screen exam route */}
        <Route path="/exam" element={
          activePaper && user ? (<>
            <SEO title={`Exam: ${activePaper.label}`} description={`Attempt the ${activePaper.label} mock test on EAMCET Pro.`} path="/exam" />
            <ExamPage
              paper={activePaper}
              onSubmit={(result) => {
                saveSession({ ...result, date: getTodayStr(), paperId: activePaper.id, paperLabel: activePaper.label });
                setAnalysisData(result);
                navigate("/analysis");
              }}
              onExit={() => navigate("/dashboard")}
            />
          </>) : <Navigate to="/dashboard" replace />
        } />

        {/* Full-screen analysis route */}
        <Route path="/analysis" element={
          analysisData && user ? (<>
            <SEO title="Performance Analysis" description="Detailed breakdown of your recent EAMCET mock test performance." path="/analysis" />
            <AnalysisPage
              data={analysisData}
              plan={plan}
              onUpgrade={() => navigate('/pricing')}
              onBack={() => { setActivePaper(null); setAnalysisData(null); navigate("/papers"); }}
            />
          </>) : <Navigate to="/dashboard" replace />
        } />
      </Routes>
      </Suspense>
    </>
  );
}
