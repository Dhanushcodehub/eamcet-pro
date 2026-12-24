import { Link } from "react-router-dom";
import SEO from "../components/SEO.jsx";
import MarketingChrome from "../components/MarketingChrome.jsx";
import { BRAND_LINKS } from "../lib/brand.js";
import { buildShareUrl, shareNativeOrWhatsApp } from "../lib/share.js";
import {
  Smartphone, Download, WifiOff, ShieldCheck, Zap, CheckCircle2,
  Share2, ArrowRight, BookOpen, Compass, Clock,
} from "lucide-react";

const DOWNLOAD_FAQS = [
  {
    q: "Is the EAMCET Pro Android APK safe to install?",
    a: "Yes. The official APK is built directly from the EAMCET Pro codebase, contains zero ads or trackers, and asks only for standard network access to sync your mock history and verify Razorpay payments.",
  },
  {
    q: "Do mock tests work without internet?",
    a: "Yes! All 30 official 2020–2026 TG EAPCET / TS EAMCET mock papers are bundled inside the app so you can practice full 160-question CBT tests offline anytime and sync results once back online.",
  },
  {
    q: "Does my Pro subscription sync between Web and Android?",
    a: "Yes. Sign in with the same Google or email account and your Pro / Annual plan, referral days, study planner tasks, mock scores, and streaks sync automatically.",
  },
  {
    q: "How do I install an APK file on Android?",
    a: "Tap Download APK, open the downloaded file from your Notifications or Downloads folder, allow 'Install unknown apps' for your browser once when prompted, and tap Install.",
  },
];

export default function DownloadPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Download Android App", path: "/download" },
  ];

  const mobileAppSchema = [
    {
      "@type": "MobileApplication",
      name: "EAMCET Pro",
      operatingSystem: "Android 8.0+",
      applicationCategory: "EducationalApplication",
      softwareVersion: BRAND_LINKS.androidApkVersion,
      fileSize: BRAND_LINKS.androidApkSizeMb,
      downloadUrl: BRAND_LINKS.androidApkUrl,
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
  ];

  const handleShare = () => {
    const url = buildShareUrl("/download", null, { utmSource: "whatsapp_apk" });
    shareNativeOrWhatsApp({
      title: "EAMCET Pro Android App",
      text: "Download the EAMCET Pro Android App — 30 offline TG EAPCET mock tests, 177-college predictor, Pomodoro planner & zero ads!",
      url,
    });
  };

  return (
    <MarketingChrome breadcrumbs={breadcrumbs}>
      <SEO
        title="Download EAMCET Pro Android App (APK) — Offline Mock Tests"
        description="Download the native EAMCET Pro Android APK (37.8 MB). Practice 30 official 2020–2026 TG EAPCET mock papers 100% offline, predict 177 colleges, and study with Pomodoro planner — zero ads."
        path="/download"
        breadcrumbs={breadcrumbs}
        faq={DOWNLOAD_FAQS}
        extraGraph={mobileAppSchema}
      />

      <section className="mc-card" style={{
        background: "linear-gradient(135deg, #0f1d28 0%, #141414 55%, #17200d 100%)",
        borderColor: "rgba(125,211,252,0.32)",
        padding: "36px 28px",
        marginBottom: 28,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 28,
      }}>
        <div style={{ flex: "1 1 340px" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 7,
            background: "rgba(125,211,252,0.12)", border: "1px solid rgba(125,211,252,0.3)",
            color: "#7dd3fc", padding: "5px 12px", borderRadius: 99,
            fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 16,
          }}>
            <Smartphone size={14} /> Native Android App · v{BRAND_LINKS.androidApkVersion}
          </div>
          <h1 style={{ fontSize: "clamp(28px, 4.4vw, 46px)", fontWeight: 800, margin: "0 0 12px", lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            EAMCET Pro in Your Pocket. <span style={{ color: "#c8f751" }}>100% Offline.</span>
          </h1>
          <p style={{ color: "#b5b5b5", fontSize: 16, lineHeight: 1.65, margin: "0 0 24px", maxWidth: 580 }}>
            Take full 160-question TG EAPCET / TS EAMCET mock tests without mobile data, review detailed solutions, check 177 college cutoffs, and stay consistent with Pomodoro focus timers.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <a
              href={BRAND_LINKS.androidApkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mc-btn-lime"
              style={{ padding: "14px 24px", fontSize: 15 }}
            >
              <Download size={18} /> Download APK ({BRAND_LINKS.androidApkSizeMb})
            </a>
            <button type="button" onClick={handleShare} className="mc-btn-ghost" style={{ color: "#4ade80", borderColor: "rgba(74,222,128,0.4)" }}>
              <Share2 size={16} /> Share App Link
            </button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 18, fontSize: 12.5, color: "#a3a3a3" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><ShieldCheck size={14} color="#4ade80" /> Zero Ads</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><WifiOff size={14} color="#7dd3fc" /> Offline Mocks</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Zap size={14} color="#c8f751" /> Android 8.0+ (arm64)</span>
          </div>
        </div>

        <div style={{
          flex: "0 1 280px", width: "100%",
          background: "#0d0d0d", border: "1px solid #2b2b2b", borderRadius: 24, padding: 22,
          display: "grid", gap: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: "#0b0b0b", border: "1px solid #2d2d2d", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <img src="/logo-white.png" alt="EAMCET Pro icon" style={{ height: 24, width: "auto" }} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>EAMCET Pro</div>
              <div style={{ fontSize: 12, color: "#9a9a9a" }}>tech.eamcetpro.app</div>
            </div>
          </div>
          {[
            { label: "Bundled PYQ Papers", val: "30 Shifts" },
            { label: "College Cutoffs", val: "177 Colleges" },
            { label: "APK Download Size", val: BRAND_LINKS.androidApkSizeMb },
            { label: "Sync with Web", val: "Instant" },
          ].map((row) => (
            <div key={row.label} style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", background: "#161616", borderRadius: 10, fontSize: 13 }}>
              <span style={{ color: "#a3a3a3" }}>{row.label}</span>
              <span className="mc-mono" style={{ fontWeight: 800, color: "#c8f751" }}>{row.val}</span>
            </div>
          ))}
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, marginBottom: 28 }}>
        {[
          { icon: <WifiOff size={20} color="#7dd3fc" />, title: "Offline CBT Mock Engine", desc: "Practice 2020–2026 papers even during bus commutes or power cuts. Full question-by-question analysis works offline." },
          { icon: <Compass size={20} color="#c8f751" />, title: "177-College Predictor", desc: "Check your rank against official 2024 closing cutoffs across OC, EWS, BC, SC, and ST reservation categories." },
          { icon: <Clock size={20} color="#f5b544" />, title: "Pomodoro Study Planner", desc: "Manage chapter checklists and focus sessions with real-time progress synced to your account." },
          { icon: <BookOpen size={20} color="#4ade80" />, title: "Flashcards & Formula PDFs", desc: "Revise Physics, Chemistry, and Maths formulas rapidly with zero distractions." },
        ].map((f) => (
          <div key={f.title} className="mc-card">
            <div style={{ marginBottom: 10 }}>{f.icon}</div>
            <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 800 }}>{f.title}</h2>
            <p style={{ margin: 0, color: "#a3a3a3", fontSize: 13.5, lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </section>

      <section className="mc-card" style={{ marginBottom: 28 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 22, fontWeight: 800 }}>How to Install in 3 Quick Steps</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {[
            { n: "1", title: "Download the APK", desc: "Tap the Download APK button above to open the latest GitHub Release and save the .apk file." },
            { n: "2", title: "Allow Browser Install", desc: "Open the downloaded APK. If Android asks for 'Install unknown apps', allow it once for your browser." },
            { n: "3", title: "Sign In & Practice", desc: "Sign in with Google or email to sync your Pro plan, streaks, and planner tasks." },
          ].map((s) => (
            <div key={s.n} style={{ background: "#191919", border: "1px solid #282828", borderRadius: 14, padding: 16 }}>
              <div className="mc-mono" style={{ width: 28, height: 28, borderRadius: 8, background: "#c8f751", color: "#0b0b0b", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
                {s.n}
              </div>
              <div style={{ fontWeight: 800, marginBottom: 4 }}>{s.title}</div>
              <div style={{ color: "#a3a3a3", fontSize: 13, lineHeight: 1.55 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mc-card" style={{ marginBottom: 28 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 22, fontWeight: 800 }}>Frequently Asked Questions</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {DOWNLOAD_FAQS.map((f) => (
            <div key={f.q} style={{ background: "#191919", border: "1px solid #262626", borderRadius: 12, padding: 16 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "flex-start", fontWeight: 700, marginBottom: 6 }}>
                <CheckCircle2 size={16} color="#c8f751" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{f.q}</span>
              </div>
              <p style={{ margin: "0 0 0 24px", color: "#a3a3a3", fontSize: 13.5, lineHeight: 1.6 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <div style={{ textAlign: "center" }}>
        <Link to="/papers" className="mc-btn-lime">
          Or Practice Directly in Your Browser <ArrowRight size={16} />
        </Link>
      </div>
    </MarketingChrome>
  );
}
