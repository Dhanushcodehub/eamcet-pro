import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";

// ── Lib ─────────────────────────────────────────────────────────────────────────
import { db } from "./lib/firebase.js";
import { apiPost } from "./lib/api.js";
import { getTodayStr, calcStreak, calcAccuracy, localSave, localLoad, mergeSessions, sessionKey, getActivePlan, getPlanExpiresAt, goToApp, goToMarketing, isAppHost, IS_LOCAL_DEV } from "./lib/utils.js";
import { handoffToApp } from "./lib/authBridge.js";
import { extractGoalFromProfile } from "./lib/goalTarget.js";
import { initNativeApp } from "./lib/nativeApp.js";
import { recordEngagementAction } from "./lib/engagementTracker.js";

// ── Components ───────────────────────────────────────────────────────────────────
import Shell from "./components/Shell.jsx";
import SEO from "./components/SEO.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { MascotSticker } from "./components/MascotSticker.jsx";
import InstallAppPrompt from "./components/InstallAppPrompt.jsx";
import LogoLoader from "./components/LogoLoader.jsx";

const FeedbackPrompt = lazy(() => import("./components/FeedbackPrompt.jsx"));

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
const PlannerPage = lazy(() => import("./pages/PlannerPage.jsx"));
const VideoTimelinePage = lazy(() => import("./pages/VideoTimelinePage.jsx"));
const ResourcesPage = lazy(() => import("./pages/ResourcesPage.jsx"));
const PredictorPage = lazy(() => import("./pages/PredictorPage.jsx"));
const PricingPage = lazy(() => import("./pages/PricingPage.jsx"));
const ReferPage = lazy(() => import("./pages/ReferPage.jsx"));
const VerifyPage = lazy(() => import("./pages/VerifyPage.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const AuthBridgePage = lazy(() => import("./pages/AuthBridgePage.jsx"));
const LogoutPage = lazy(() => import("./pages/LogoutPage.jsx"));
const LegalPage = lazy(() => import("./pages/LegalPage.jsx"));
const ContactPage = lazy(() => import("./pages/ContactPage.jsx"));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage.jsx"));
const ComingSoonPage = lazy(() => import("./pages/ComingSoonPage.jsx"));
const DownloadPage = lazy(() => import("./pages/DownloadPage.jsx"));
const MarksVsRankPage = lazy(() => import("./pages/MarksVsRankPage.jsx"));
const CollegesDirectoryPage = lazy(() => import("./pages/CollegesDirectoryPage.jsx"));
const CollegeDetailPage = lazy(() => import("./pages/CollegeDetailPage.jsx"));
const PyqYearPage = lazy(() => import("./pages/PyqYearPage.jsx"));

function PageFallback() {
  return (
    <div style={{ minHeight: "60vh", background: "#0f0f0f", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <LogoLoader compact label="Loading…" />
    </div>
  );
}

// ─── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser]               = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activePaper, setActivePaper] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [sessions, setSessions]       = useState([]);
  const sessionsRef = useRef([]);
  const [plan, setPlan]               = useState('free'); // 'free' | 'pro' | 'annual'
  const [planExpiresAt, setPlanExpiresAt] = useState(null);
  const [userGoal, setUserGoal]       = useState(null);
  const [isOnline, setIsOnline]       = useState(() => typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    let cleanup = () => {};
    initNativeApp({
      onBack: () => {
        const path = window.location.pathname;
        if (path === "/" || path === "/dashboard") return false; // allow native exit at root
        navigate(-1);
        return true;
      },
    }).then((fn) => { cleanup = fn; }).catch(() => {});
    return () => { cleanup(); };
  }, [navigate]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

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
    setUserGoal(extractGoalFromProfile(profile));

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
      if (isAppHost() && !IS_LOCAL_DEV && window.location.pathname !== "/bridge") {
        // Never expose a protected app route to the guest shell on app.eamcetpro.tech.
        goToMarketing("/login");
      }
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(window._firebaseAuth, async (firebaseUser) => {
      if (firebaseUser) {
        const passwordProvider = firebaseUser.providerData.some((provider) => provider.providerId === "password");
        const emailVerified = !passwordProvider || firebaseUser.emailVerified;
        setUser({
          uid:   firebaseUser.uid,
          name:  firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User",
          email: firebaseUser.email,
          emailVerified,
        });
        // Render app shell immediately instead of blocking LCP on a Firestore round-trip.
        setBootstrapping(false);

        let profile = null;
        try { profile = await db.get(`users/${firebaseUser.uid}`); } catch (_) { profile = null; }

        if (profile?.status === "suspended") {
          await signOut(window._firebaseAuth).catch(() => {});
          setUser(null);
          sessionsRef.current = [];
          setSessions([]);
          setPlan('free');
          setPlanExpiresAt(null);
          setBootstrapping(false);
          goToMarketing("/login?reason=suspended");
          return;
        }

        // Decide where a freshly signed-in user should land.
        // Onboarding MUST run ONLY once for brand-new signups and NEVER again.
        const localOnboarded = (() => {
          try { return localStorage.getItem(`eamcet_onboarded_${firebaseUser.uid}`) === "1"; } catch (_) { return false; }
        })();
        const hasCompletedOnboarding = Boolean(
          localOnboarded ||
          profile?.onboardingCompleted === true ||
          profile?.onboardingChoice
        );
        const hasExistingActivity = Array.isArray(profile?.sessions) && profile.sessions.length > 0;
        const joinedAtMs = Number(profile?.joinedAt || 0);
        const isBrandNewAccount = !profile || (!hasExistingActivity && (!joinedAtMs || Date.now() - joinedAtMs < 24 * 60 * 60 * 1000));
        const shouldOnboard = !hasCompletedOnboarding && isBrandNewAccount;

        const onboardingChoice = profile?.onboardingChoice;
        const appDestination = shouldOnboard
          ? "/onboarding"
          : onboardingChoice === "ap"
            ? "/coming-soon"
            : "/dashboard";

        if (emailVerified && isAppHost() && (IS_LOCAL_DEV ? ["/login", "/signup"] : ["/", "/login", "/signup"]).includes(window.location.pathname)) {
          goToApp(appDestination);
        }
        if (emailVerified && !isAppHost() && ["/login", "/signup", "/pricing", "/refer", "/dashboard", "/papers", "/progress", "/flashcards", "/leaderboard", "/syllabus", "/predictor", "/admin"].includes(window.location.pathname)) {
          const isAuthRoute = window.location.pathname === "/login" || window.location.pathname === "/signup";
          const nextParam = new URLSearchParams(window.location.search).get("next") || "";
          const targetPath = isAuthRoute ? nextParam : `${window.location.pathname}${window.location.search}`;
          handoffToApp(targetPath).catch((error) => console.error("[Auth bridge] Could not open app:", error));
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
          const path = window.location.pathname;
          const isPublicOrSelfGated =
            path === "/privacy" ||
            path === "/terms" ||
            path === "/refund-policy" ||
            path === "/shipping-policy" ||
            path === "/contact" ||
            path === "/download" ||
            path === "/marks-vs-rank" ||
            path === "/colleges" ||
            path.startsWith("/colleges/") ||
            path.startsWith("/pyq/") ||
            path === "/admin";
          if (isPublicOrSelfGated) {
            // Public legal/contact/SEO pages and self-gated /admin stay open.
          } else if (IS_LOCAL_DEV) {
            // In local dev, allow viewing the public Home page and guest-accessible pages directly.
            const publicLocalPaths = ["/", "/logout", "/login", "/signup", "/verify", "/contact", "/admin", "/pricing", "/refer", "/predictor", "/planner", "/videos", "/resources", "/syllabus", "/papers", "/flashcards", "/leaderboard", "/download", "/marks-vs-rank", "/colleges"];
            if (!publicLocalPaths.includes(path) && !path.startsWith("/colleges/") && !path.startsWith("/pyq/")) navigate("/login");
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
      const nextParam = new URLSearchParams(window.location.search).get("next") || "";
      handoffToApp(nextParam).catch((error) => console.error("[Auth bridge] Could not open app:", error));
    };
    window.addEventListener("pageshow", resumeHandoff);
    return () => window.removeEventListener("pageshow", resumeHandoff);
  }, []);

  // ── Load sessions + plan (localStorage first, then Firestore) ───────────────
  useEffect(() => {
    if (!user) { sessionsRef.current = []; setSessions([]); setPlan('free'); setPlanExpiresAt(null); setUserGoal(null); return; }

    loadUserData(user)
      .then(d => {
        const myCode = `EAMCET-${user.uid.slice(0, 8).toUpperCase()}`;
        // Make sure every account has a profile document & referralCode so both the
        // admin console and referral claim API can locate accounts reliably.
        if (!d) {
          db.update(`users/${user.uid}`, {
            name: user.name,
            email: user.email,
            referralCode: myCode,
            joinedAt: Date.now(),
          }).catch(() => {});
        } else if (!d.referralCode) {
          db.update(`users/${user.uid}`, { referralCode: myCode }).catch(() => {});
        }

        // Atomically claim referral reward server-side if signed up with a ?ref= link.
        if (!d?.referralCredited && user.emailVerified) {
          const refCode = (sessionStorage.getItem('eamcet_referral_code') || '').trim().toUpperCase();
          if (refCode && refCode !== myCode) {
            apiPost('/api/referrals/claim', { code: refCode })
              .then(() => {
                sessionStorage.removeItem('eamcet_referral_code');
                refreshEntitlement();
              })
              .catch((err) => {
                console.warn('[Referral] Claim skipped:', err?.message || err);
                sessionStorage.removeItem('eamcet_referral_code');
              });
          } else if (refCode === myCode) {
            sessionStorage.removeItem('eamcet_referral_code');
          }
        }
      })
      .catch(() => {/* localStorage already displayed */});
  }, [user]);

  const refreshEntitlement = async () => {
    if (!user) return;
    const profile = await db.get(`users/${user.uid}`);
    setPlan(getActivePlan(profile));
    setPlanExpiresAt(getPlanExpiresAt(profile));
    setUserGoal(extractGoalFromProfile(profile));
  };

  const handleGoalUpdated = (payload) => {
    setUserGoal(extractGoalFromProfile(payload));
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
    recordEngagementAction("exam_completed");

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
    return <LogoLoader fullScreen />;
  }

  // ── Main App Render ─────────────────────────────────────────────────────────
  return (
    <>
      {!isOnline && (
        <div role="status" style={{
          position: "fixed", bottom: 16, right: 16, left: 16, maxWidth: 380, marginLeft: "auto", zIndex: 9999,
          background: "#191919", border: "1px solid rgba(248,113,113,0.45)", borderRadius: 16, padding: "12px 14px",
          display: "flex", alignItems: "center", gap: 12, boxShadow: "0 16px 40px rgba(0,0,0,0.65)",
          fontFamily: "'Plus Jakarta Sans',sans-serif",
        }}>
          <MascotSticker name="offline" size={56} alt="Eamy looking at disconnected Wi-Fi" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#f4f4f4" }}>No internet connection</div>
            <div style={{ fontSize: 11.5, color: "#8c8c8c", marginTop: 2 }}>Check your network to sync progress.</div>
          </div>
          <button onClick={() => window.location.reload()} style={{
            background: "#c8f751", color: "#0b0b0b", border: 0, borderRadius: 9,
            padding: "7px 11px", fontSize: 11.5, fontWeight: 800, cursor: "pointer", flexShrink: 0,
          }}>Retry</button>
        </div>
      )}
      <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<>
          <SEO title="Sign In" description="Securely log in to your EAMCET Pro account to access TG EAPCET mock tests, PYQ papers, and college predictor analytics." path="/login" />
          <AuthPage user={user} onLogin={u => { setUser(u); if (u.emailVerified) goToApp("/onboarding"); }} defaultMode="login" />
        </>} />
        <Route path="/signup" element={<>
          <SEO title="Create Free Account" description="Join thousands of TG EAPCET & TS EAMCET aspirants. Create your free account for official PYQ mock tests, formula PDFs, and rank prediction." path="/signup" />
          <AuthPage user={user} onLogin={u => { setUser(u); if (u.emailVerified) goToApp("/onboarding"); }} defaultMode="signup" />
        </>} />
        <Route path="/verify" element={<>
          <SEO title="Verify Email" description="Confirm your email address to activate your EAMCET Pro account." path="/verify" noindex />
          <VerifyPage onVerified={(u) => { setUser(u); goToApp("/dashboard"); }} />
        </>} />
        <Route path="/bridge" element={<><SEO title="Signing In" description="Redirecting to EAMCET Pro app." path="/bridge" noindex /><AuthBridgePage /></>} />
        <Route path="/logout" element={<><SEO title="Signed Out" description="You have been signed out of EAMCET Pro." path="/logout" noindex /><LogoutPage /></>} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="/refund-policy" element={<LegalPage type="refunds" />} />
        <Route path="/shipping-policy" element={<LegalPage type="shipping" />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/onboarding" element={<><SEO title="Set Your Goal" description="Personalize your TG EAPCET preparation target." path="/onboarding" noindex /><OnboardingPage user={user} onGoalUpdated={handleGoalUpdated} /></>} />
        <Route path="/coming-soon" element={<><SEO title="AP EAPCET Coming Soon" description="AP EAPCET mock tests and cutoffs launching soon on EAMCET Pro." path="/coming-soon" noindex /><ComingSoonPage user={user} /></>} />
        <Route path="/pricing" element={<PricingPage user={user} plan={plan} onPaymentConfirmed={refreshEntitlement} />} />
        <Route path="/refer" element={<ReferPage user={user} plan={plan} />} />
        <Route path="/download" element={<DownloadPage />} />
        <Route path="/marks-vs-rank" element={<MarksVsRankPage />} />
        <Route path="/colleges" element={<CollegesDirectoryPage />} />
        <Route path="/colleges/:slug" element={<CollegeDetailPage />} />
        <Route path="/pyq/:year" element={<PyqYearPage />} />
        <Route path="/admin" element={<><SEO title="Admin Portal" description="EAMCET Pro administrator console." path="/admin" noindex /><AdminPage /></>} />
        
        {/* Shell-wrapped routes */}
        <Route path="/*" element={
          <Shell user={user} plan={plan} onLogout={handleLogout}>
            <Routes>
              <Route path="dashboard" element={<>
                <SEO title="Dashboard" description="Track your TG EAPCET mock test streak, accuracy, dream college goal, and daily study progress." path="/dashboard" />
                <Dashboard user={user} plan={plan} goal={userGoal} streak={streak} accuracy={accuracy} totalPapers={totalPapers} sessions={sessions} onStartPaper={p => { if(!user) { handleRequireAuth(); return; } setActivePaper(p); navigate("/exam"); }} onRequireAuth={handleRequireAuth} />
              </>} />

              <Route path="planner" element={<>
                <SEO title="Study Planner & Pomodoro Timer" description="Notion-style TG EAPCET to-do checklist and Pomodoro focus timer synced to the cloud." path="/planner" />
                <PlannerPage user={user} />
              </>} />

              <Route path="videos" element={<>
                <SEO title="Chapter-Wise Video Lectures" description="Curated TG EAPCET / TS EAMCET YouTube playlists and topic videos mapped chapter by chapter with progress tracking." path="/videos" />
                <VideoTimelinePage user={user} />
              </>} />

              <Route path="resources" element={<>
                <SEO title="Free Formula Sheets & PDF Notes" description="Download and read free TG EAPCET Physics, Chemistry, and Maths formula sheets, short notes, and exam strategies." path="/resources" />
                <ResourcesPage user={user} />
              </>} />

              <Route path="papers" element={<>
                <SEO title="TG EAPCET PYQ Papers & Mock Tests" description="Practice 27+ official TS EAMCET & TG EAPCET previous year question papers in a real CBT exam interface with instant analysis." path="/papers" />
                <PapersPage plan={plan} sessions={sessions} onStart={p => { if(!user) { handleRequireAuth(); return; } setActivePaper(p); navigate("/exam"); }} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="progress" element={<>
                <SEO title="Preparation Progress & Analytics" description="Analyze subject accuracy, score trends, and distance to your dream TG EAPCET college cutoff." path="/progress" />
                <ProgressPage user={user} plan={plan} goal={userGoal} sessions={sessions} streak={streak} accuracy={accuracy} onRequireAuth={handleRequireAuth} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="flashcards" element={<>
                <SEO title="Revision Flashcards" description="Revise high-weightage TG EAPCET Physics, Chemistry, and Maths formulas rapidly with smart flashcards." path="/flashcards" />
                <FlashcardsPage plan={plan} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="leaderboard" element={<>
                <SEO title="Aspirants Leaderboard" description="Compare your TG EAPCET mock test streak and accuracy with thousands of Telangana & AP aspirants." path="/leaderboard" />
                <LeaderboardPage user={user} plan={plan} streak={streak} accuracy={accuracy} sessions={sessions} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="syllabus" element={<>
                <SEO title="TG EAPCET 2026 & 2027 Syllabus" description="Complete chapter-by-chapter TS EAMCET / TG EAPCET syllabus for Physics, Chemistry, and Mathematics." path="/syllabus" />
                <SyllabusPage />
              </>} />

              <Route path="predictor" element={<>
                <SEO title="TG EAPCET College & Rank Predictor" description="Free TS EAMCET rank and college predictor covering 177 colleges and exact closing cutoffs with Top 50 PDF export." path="/predictor" />
                <PredictorPage plan={plan} onUpgrade={() => navigate('/pricing')} />
              </>} />

              <Route path="pricing" element={<>
                <SEO title="Pro Pricing Plans" description="Upgrade to EAMCET Pro — Free plan, Pro at ₹99/month, or Pro Annual at ₹699/year with verified Razorpay checkout." path="/pricing" />
                <PricingPage user={user} plan={plan} onPaymentConfirmed={refreshEntitlement} />
              </>} />

              <Route path="refer" element={<>
                <SEO title="Refer & Earn Free Pro" description="Invite friends to EAMCET Pro and automatically earn verified free Pro days when they verify their account." path="/refer" />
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
            <SEO title={`Exam: ${activePaper.label}`} description={`Attempt the ${activePaper.label} mock test on EAMCET Pro.`} path="/exam" noindex />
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
            <SEO title="Performance Analysis" description="Detailed breakdown of your recent EAMCET mock test performance." path="/analysis" noindex />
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
      </ErrorBoundary>
      <InstallAppPrompt />
      <Suspense fallback={null}>
        <FeedbackPrompt user={user} plan={plan} sessionsCount={sessions.length} />
      </Suspense>
    </>
  );
}
