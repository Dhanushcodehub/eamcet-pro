import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import SEO from '../components/SEO.jsx';
import LeadForm from '../components/LeadForm.jsx';
import { marketingUrl } from '../lib/utils.js';
import { BRAND_LINKS, EXAM_CYCLE, getNextExamCountdown } from '../lib/brand.js';
import { MascotSticker, MascotStyles } from '../components/MascotSticker.jsx';
import {
  ArrowRight, CheckCircle2, Star, Menu, X, Clock, Sparkles,
  Play, Smartphone, ChevronDown, ShieldCheck, BookOpen, Building2,
} from 'lucide-react';

function estimateQuickRank(score) {
  const s = Math.max(0, Math.min(160, Number(score) || 0));
  if (s >= 150) return { rank: '20 – 130', tier: 'JNTUH / OU · CSE' };
  if (s >= 135) return { rank: '600 – 1,000', tier: 'JNTUH / CBIT / VNR · CSE' };
  if (s >= 120) return { rank: '2,400 – 3,400', tier: 'CBIT / VNR / Vasavi · CSE/IT' };
  if (s >= 105) return { rank: '6,400 – 8,500', tier: 'GRIET / CVR / BVRIT · CSE/ECE' };
  if (s >= 90)  return { rank: '14,500 – 18,800', tier: 'Top Hyd & Warangal Private · ECE/IT' };
  if (s >= 70)  return { rank: '42,000 – 55,000', tier: 'Wide Private Engineering Options' };
  return { rank: '72,000+', tier: 'Explore 177 Colleges in Predictor' };
}

const LANDING_FAQS = [
  {
    q: 'Is EAMCET Pro free to use?',
    a: 'Yes. You can start free with 3 full mock papers every month, the Notion-style Study Planner with Pomodoro timer, syllabus tracker, formula PDFs, and the Rank & College Predictor preview. Pro unlocks unlimited PYQs, deep weak-spot analytics, and the Top-50 College PDF report starting at ₹99/month.',
  },
  {
    q: 'Which exam years and shifts are included?',
    a: 'EAMCET Pro includes 27 full-length official TG EAPCET / TS EAMCET shifts from 2020 through 2026 — over 4,300 real questions across Mathematics, Physics, and Chemistry in an authentic 160-question, 180-minute CBT interface.',
  },
  {
    q: 'How accurate is the TG EAPCET College Predictor?',
    a: 'The predictor uses official 2024 closing ranks across 177 Telangana engineering colleges and 300+ reservation seat categories (OC, EWS, BC-A to BC-E, SC, ST, Girls, OU/UR regions) and exports a clean Top-50 college PDF report branded for web options.',
  },
  {
    q: 'Does EAMCET Pro support AP EAPCET too?',
    a: 'TG EAPCET / TS EAMCET is 100% live today. Dedicated AP EAPCET mock tests, shift papers, and cutoff predictor data are currently in progress and launching soon — you can select AP EAPCET during onboarding to get notified first.',
  },
  {
    q: 'Is there an Android app that works offline?',
    a: 'Yes. The native EAMCET Pro Android app (37.8 MB) bundles all 30 official 2020–2026 mock papers for 100% offline practice with full question-by-question analysis, College Predictor, Pomodoro planner, and zero ads.',
  },
  {
    q: 'How can students earn free Pro access?',
    a: 'Share your referral link from the Refer & Earn page or directly via WhatsApp. Invite 1 friend for 1 week free Pro, 3 friends for 1 month free, or 5 friends for 3 months free — automatically credited after email verification.',
  },
  {
    q: 'Are payments safe and refundable?',
    a: 'Every payment runs through Razorpay with UPI, Cards, and NetBanking support and instant server-side signature verification. We never store your card or UPI PIN. See our Cancellation & Refund Policy for full details.',
  },
];

function ExamCountdown() {
  const { year, days, live } = getNextExamCountdown();
  return (
    <div style={{ background: 'linear-gradient(90deg, rgba(200,247,81,0.12), rgba(125,211,252,0.08))', padding: '12px 20px', textAlign: 'center', borderTop: '1px solid #232323', borderBottom: '1px solid #232323' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Clock size={15} color="#c8f751" />
        <span style={{ fontWeight: 700, color: '#f4f4f4', fontSize: 13.5 }}>
          {!live && days > 0 ? (
            <>{EXAM_CYCLE.primaryExam} {year} Prep Window: <span className="lp-mono" style={{ color: '#c8f751', fontWeight: 800 }}>{days} days</span> left</>
          ) : (
            <>{EXAM_CYCLE.primaryExam} {year} Mock Tests &amp; Counseling Tools are Live!</>
          )}
        </span>
        <span style={{ color: '#8c8c8c' }}>·</span>
        <a href={marketingUrl('/signup')} style={{ fontWeight: 800, color: '#c8f751', fontSize: 13, textDecoration: 'underline' }}>
          Start your free account →
        </a>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoScore, setDemoScore] = useState(118);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [publicStats, setPublicStats] = useState({
    reviews: [],
    avgRating: null,
    reviewCount: 0,
    usersCount: 0,
    totalAttempts: 0,
  });
  const videoRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/public-stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setPublicStats({
          reviews: Array.isArray(data.reviews) ? data.reviews : [],
          avgRating: typeof data.avgRating === 'number' ? data.avgRating : null,
          reviewCount: Number(data.reviewCount) || 0,
          usersCount: Number(data.usersCount) || 0,
          totalAttempts: Number(data.totalAttempts) || 0,
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const handlePlayPromo = () => {
    setVideoPlaying(true);
    window.setTimeout(() => {
      videoRef.current?.play?.().catch(() => {});
    }, 30);
  };

  const demoEst = estimateQuickRank(demoScore);

  const styles = `
    .lp { font-family: 'Plus Jakarta Sans', sans-serif; color: #f4f4f4; background: #0b0b0b; overflow-x: hidden; }
    .lp * { box-sizing: border-box; }
    .lp-mono { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
    .lp-brand { font-family: 'Anton', sans-serif; font-weight: 400; line-height: 1; letter-spacing: 0.03em; text-transform: uppercase; }

    /* Navbar */
    .lp-nav { position: fixed; top: 0; left: 0; right: 0; padding: 16px 24px; z-index: 100; transition: all 0.25s ease; }
    .lp-nav.scrolled { background: rgba(11,11,11,0.92); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-bottom: 1px solid #1f1f1f; padding: 12px 24px; }
    .lp-wrap { max-width: 1200px; margin: 0 auto; }
    .lp-nav-in { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .lp-links { display: flex; gap: 22px; align-items: center; }
    .lp-link { color: #b5b5b5; font-weight: 600; font-size: 13.5px; text-decoration: none; transition: color 0.18s; white-space: nowrap; }
    .lp-link:hover { color: #f4f4f4; }
    .lp-mobile-btn { display: none; background: #191919; border: 1px solid #2a2a2a; border-radius: 10px; color: #f4f4f4; padding: 7px; cursor: pointer; }

    .lp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; border-radius: 12px; font-weight: 800; font-family: inherit; transition: all 0.18s ease; cursor: pointer; border: none; text-decoration: none; }
    .lp-btn-lime { background: #c8f751; color: #0b0b0b; padding: 13px 24px; font-size: 15px; box-shadow: 0 10px 30px rgba(200,247,81,0.2); }
    .lp-btn-lime:hover { background: #d8ff70; transform: translateY(-1px); }
    .lp-btn-ghost { background: #141414; color: #f4f4f4; border: 1px solid #2e2e2e; padding: 13px 22px; font-size: 15px; }
    .lp-btn-ghost:hover { border-color: #c8f751; background: #191919; }

    /* Hero */
    .lp-hero { min-height: 90vh; display: flex; align-items: center; position: relative; padding: 112px 24px 64px; overflow: hidden; }
    .lp-orb { position: absolute; border-radius: 50%; filter: blur(40px); pointer-events: none; animation: lpOrbFloat 14s ease-in-out infinite; }
    .lp-orb-1 { top: -160px; right: -100px; width: 520px; height: 520px; background: radial-gradient(circle, rgba(200,247,81,0.18), transparent 70%); }
    .lp-orb-2 { bottom: -180px; left: -140px; width: 460px; height: 460px; background: radial-gradient(circle, rgba(125,211,252,0.14), transparent 70%); animation-delay: -5s; }
    .lp-orb-3 { top: 30%; left: 40%; width: 300px; height: 300px; background: radial-gradient(circle, rgba(200,247,81,0.08), transparent 70%); animation-delay: -9s; }
    @keyframes lpOrbFloat { 0%,100% { transform: translate(0,0) scale(1); } 33% { transform: translate(30px,-20px) scale(1.08); } 66% { transform: translate(-20px,25px) scale(0.95); } }
    .lp-grid-bg { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 36px 36px; mask-image: radial-gradient(circle at 50% 40%, black 30%, transparent 80%); -webkit-mask-image: radial-gradient(circle at 50% 40%, black 30%, transparent 80%); pointer-events: none; animation: lpGridDrift 20s linear infinite; }
    @keyframes lpGridDrift { 0% { background-position: 0 0; } 100% { background-position: 36px 36px; } }
    .lp-hero-grid { display: grid; grid-template-columns: 1.12fr 0.88fr; gap: 44px; align-items: center; position: relative; z-index: 2; }
    .lp-badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(200,247,81,0.1); border: 1px solid rgba(200,247,81,0.28); color: #c8f751; font-weight: 700; font-size: 12.5px; padding: 6px 14px; border-radius: 99px; margin-bottom: 20px; }
    .lp-h1 { font-size: clamp(36px, 4.8vw, 64px); font-weight: 800; letter-spacing: -0.04em; line-height: 1.06; margin: 0 0 20px; color: #f4f4f4; }
    .lp-h1 span { background: linear-gradient(120deg, #c8f751 0%, #e8ff9a 50%, #a8d43a 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .lp-hero-sub { font-size: clamp(15.5px, 1.5vw, 18px); color: #a8a8a8; line-height: 1.65; margin: 0 0 28px; max-width: 560px; }

    /* Interactive Demo Card */
    .lp-demo-card { background: linear-gradient(180deg, rgba(20,20,20,0.9), rgba(14,14,14,0.96)); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border: 1px solid rgba(200,247,81,0.22); border-radius: 24px; padding: 24px; box-shadow: 0 30px 70px rgba(0,0,0,0.6), 0 0 60px rgba(200,247,81,0.06), inset 0 1px 0 rgba(255,255,255,0.04); position: relative; overflow: hidden; }
    .lp-demo-card::before { content: ''; position: absolute; top: -40%; left: -40%; width: 180%; height: 180%; background: radial-gradient(circle at 30% 20%, rgba(200,247,81,0.08), transparent 55%); pointer-events: none; }
    .lp-range-wrap { position: relative; height: 30px; cursor: grab; margin-bottom: 22px; }
    .lp-range-wrap:active { cursor: grabbing; }
    .lp-range-track { position: absolute; inset: 0; background: #1b1b1b; border: 1px solid #2b2b2b; border-radius: 9px; overflow: hidden; pointer-events: none; }
    .lp-range-grid { position: absolute; inset: 0; pointer-events: none; background-image: repeating-linear-gradient(90deg, transparent 0, transparent calc(25% - 1px), rgba(255,255,255,0.06) calc(25% - 1px), rgba(255,255,255,0.06) 25%); }
    .lp-range-fill { position: relative; height: 100%; background: linear-gradient(90deg, #c8f751aa, #c8f751); box-shadow: 0 4px 16px #c8f75155; border-radius: 9px; transition: width 0.08s ease; pointer-events: none; }
    .lp-range-pointer { position: absolute; top: 50%; width: 4px; height: 26px; background: linear-gradient(180deg, #f4f4f4 0%, #c8f751 55%); border-radius: 1px; transform: translate(-50%, -50%); box-shadow: 0 0 0 1px #0b0b0b, 0 0 14px rgba(200,247,81,0.55); transition: left 0.08s ease, height 0.16s ease, background 0.16s ease, box-shadow 0.16s ease; pointer-events: none; z-index: 3; }
    .lp-range-wrap:hover .lp-range-pointer, .lp-range-wrap:focus-within .lp-range-pointer { height: 38px; background: #c8f751; box-shadow: 0 0 0 1px #0b0b0b, 0 0 22px rgba(200,247,81,0.9); }
    .lp-range-ticks { position: absolute; left: 0; right: 0; bottom: -18px; display: flex; justify-content: space-between; font-family: 'Space Grotesk', sans-serif; font-size: 10px; color: #8c8c8c; font-weight: 600; pointer-events: none; }
    .lp-range-input { position: absolute; inset: -6px 0; width: 100%; height: calc(100% + 12px); opacity: 0; cursor: grab; margin: 0; padding: 0; border: none; background: transparent; z-index: 4; }
    .lp-range-input:active { cursor: grabbing; }

    /* Sections */
    .lp-sec { padding: 84px 24px; position: relative; }
    .lp-sec-alt { background: #101010; border-top: 1px solid #1c1c1c; border-bottom: 1px solid #1c1c1c; }
    .lp-h2 { font-size: clamp(28px, 4vw, 44px); font-weight: 800; letter-spacing: -0.03em; color: #f4f4f4; margin: 0 0 12px; text-align: center; }
    .lp-sub { text-align: center; color: #9a9a9a; font-size: 16px; max-width: 600px; margin: 0 auto 44px; line-height: 1.6; }

    /* Video Showcase */
    .lp-video-shell { max-width: 920px; margin: 0 auto; border-radius: 24px; overflow: hidden; border: 1px solid rgba(200,247,81,0.28); background: #0e0e0e; box-shadow: 0 32px 80px rgba(0,0,0,0.65), 0 0 70px rgba(200,247,81,0.08); position: relative; aspect-ratio: 16 / 9; }
    .lp-video-el { width: 100%; height: 100%; display: block; object-fit: cover; background: #0b0b0b; }
    .lp-video-overlay { position: absolute; inset: 0; border: 0; background: linear-gradient(180deg, rgba(11,11,11,0.18), rgba(11,11,11,0.48)); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; cursor: pointer; padding: 20px; transition: background 0.2s ease; }
    .lp-video-overlay:hover { background: linear-gradient(180deg, rgba(11,11,11,0.08), rgba(11,11,11,0.34)); }
    .lp-play-btn { width: 78px; height: 78px; border-radius: 50%; background: #c8f751; color: #0b0b0b; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 10px rgba(200,247,81,0.2), 0 18px 40px rgba(0,0,0,0.5); transition: transform 0.2s ease; }
    .lp-video-overlay:hover .lp-play-btn { transform: scale(1.07); }

    /* Bento Grid */
    .lp-bento { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .lp-bento-card { background: #161616; border: 1px solid #262626; border-radius: 22px; padding: 26px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; transition: border-color 0.2s, transform 0.2s; position: relative; overflow: hidden; }
    .lp-bento-card::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 50% 0%, rgba(200,247,81,0.08), transparent 60%); opacity: 0; transition: opacity 0.25s; pointer-events: none; }
    .lp-bento-card:hover { border-color: rgba(200,247,81,0.45); transform: translateY(-3px); }
    .lp-bento-card:hover::after { opacity: 1; }
    .lp-bento-card h3 { margin: 0 0 8px; font-size: 18.5px; font-weight: 800; color: #f4f4f4; }
    .lp-bento-card p { margin: 0; font-size: 14px; color: #a3a3a3; line-height: 1.6; }

    /* Comparison table */
    .lp-table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .lp-table { min-width: 560px; max-width: 920px; margin: 0 auto; background: #161616; border: 1px solid #262626; border-radius: 20px; overflow: hidden; }
    .lp-row { display: grid; grid-template-columns: 1.5fr 1fr 1fr; border-bottom: 1px solid #232323; }
    .lp-row:last-child { border-bottom: none; }
    .lp-row.head { background: #1c1c1c; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #a3a3a3; }
    .lp-cell { padding: 18px 22px; display: flex; align-items: center; font-size: 14.5px; }
    .lp-cell.pro { background: rgba(200,247,81,0.04); border-left: 1px solid #232323; border-right: 1px solid #232323; justify-content: center; font-weight: 700; color: #c8f751; }
    .lp-cell.oth { justify-content: center; color: #9a9a9a; }

    /* FAQ */
    .lp-faq { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .lp-faq-item { background: #151515; border: 1px solid #262626; border-radius: 16px; overflow: hidden; transition: border-color 0.2s; }
    .lp-faq-item.open { border-color: rgba(200,247,81,0.38); }
    .lp-faq-q { width: 100%; background: transparent; border: 0; color: #f4f4f4; font-family: inherit; font-size: 15.5px; font-weight: 700; padding: 18px 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px; text-align: left; cursor: pointer; }
    .lp-faq-a { padding: 0 20px 18px; color: #a8a8a8; font-size: 14.5px; line-height: 1.65; margin: 0; }

    /* Footer */
    .lp-footer { background: #080808; border-top: 1px solid #1b1b1b; padding: 56px 24px 28px; color: #9a9a9a; }
    .lp-footer-grid { max-width: 1200px; margin: 0 auto 36px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 36px; }
    .lp-footer ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .lp-footer a { color: #9a9a9a; text-decoration: none; font-size: 14px; transition: color 0.16s; }
    .lp-footer a:hover { color: #c8f751; }

    @media (max-width: 1040px) {
      .lp-links { display: none; }
      .lp-mobile-btn { display: inline-flex; }
      .lp-hero { padding: 96px 18px 52px; min-height: auto; }
      .lp-hero-grid { grid-template-columns: 1fr; gap: 32px; }
      .lp-bento { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 640px) {
      .lp-bento { grid-template-columns: 1fr; }
      .lp-sec { padding: 60px 18px; }
      .lp-hero-ctas { flex-direction: column; width: 100%; }
      .lp-hero-ctas .lp-btn { width: 100%; }
      .lp-play-btn { width: 62px; height: 62px; }
    }
  `;

  return (
    <main className="lp">
      <SEO
        title="TG EAPCET 2027 Mock Tests, PYQs, Marks vs Rank & College Predictor"
        description="Practice 27 official TG EAPCET / TS EAMCET shifts (2020–2026), estimate marks vs rank, predict 177 colleges with Top-50 PDF export, study with Pomodoro planner, and download the offline Android app. AP EAPCET launching soon."
        path="/"
        faq={LANDING_FAQS}
      />
      <MascotStyles />
      <style dangerouslySetInnerHTML={{ __html: styles }} />

      {/* ── Navbar ──────────────────────────────────────────────────────────── */}
      <nav className={`lp-nav ${isScrolled ? 'scrolled' : ''}`}>
        <div className="lp-wrap lp-nav-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <img src="/logo-white.png" alt="EAMCET Pro Logo" style={{ height: 24, width: 'auto', objectFit: 'contain', display: 'block' }} />
            <span className="lp-brand" style={{ fontSize: 24, color: '#f4f4f4' }}>
              EAMCET<span style={{ color: '#c8f751' }}>PRO</span>
            </span>
          </div>

          <div className="lp-links">
            <a href="#features" className="lp-link">Features</a>
            <Link to="/marks-vs-rank" className="lp-link">Marks vs Rank</Link>
            <Link to="/colleges" className="lp-link">Cutoffs</Link>
            <Link to="/predictor" className="lp-link">Predictor</Link>
            <Link to="/download" className="lp-link">Android App</Link>
            <a href="#pricing" className="lp-link">Pricing</a>
            <a href={marketingUrl('/login')} className="lp-btn lp-btn-ghost" style={{ padding: '8px 16px', fontSize: 13.5 }}>Sign In</a>
            <a href={marketingUrl('/signup')} className="lp-btn lp-btn-lime" style={{ padding: '9px 16px', fontSize: 13.5 }}>Start Free →</a>
          </div>

          <button className="lp-mobile-btn" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            style={{ position: 'fixed', inset: 0, background: '#0b0b0b', zIndex: 200, display: 'flex', flexDirection: 'column', padding: 22 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <img src="/logo-white.png" alt="EAMCET Pro Logo" style={{ height: 24, width: 'auto', display: 'block' }} />
                <span className="lp-brand" style={{ fontSize: 24, color: '#f4f4f4' }}>EAMCET<span style={{ color: '#c8f751' }}>PRO</span></span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} style={{ background: '#191919', border: '1px solid #2b2b2b', borderRadius: 10, color: '#f4f4f4', padding: 7, cursor: 'pointer' }} aria-label="Close menu">
                <X size={22} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, fontSize: 19, fontWeight: 700 }}>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>Features</a>
              <Link to="/marks-vs-rank" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>Marks vs Rank Guide</Link>
              <Link to="/colleges" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>177 College Cutoffs</Link>
              <Link to="/predictor" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>College Predictor</Link>
              <Link to="/pyq/2026" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>PYQ Papers (2020–2026)</Link>
              <Link to="/planner" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>Study Planner + Pomodoro</Link>
              <Link to="/download" onClick={() => setMobileMenuOpen(false)} style={{ color: '#7dd3fc', textDecoration: 'none' }}>Download Android App</Link>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} style={{ color: '#f4f4f4', textDecoration: 'none' }}>Pricing</a>
              <Link to="/refer" onClick={() => setMobileMenuOpen(false)} style={{ color: '#c8f751', textDecoration: 'none' }}>Refer &amp; Earn</Link>
            </div>
            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <a href={marketingUrl('/login')} className="lp-btn lp-btn-ghost" onClick={() => setMobileMenuOpen(false)}>Sign In</a>
              <a href={marketingUrl('/signup')} className="lp-btn lp-btn-lime" onClick={() => setMobileMenuOpen(false)}>Start Free Practice →</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Hero Section ────────────────────────────────────────────────────── */}
      <section className="lp-hero">
        <div className="lp-grid-bg" />
        <div className="lp-orb lp-orb-1" />
        <div className="lp-orb lp-orb-2" />
        <div className="lp-orb lp-orb-3" />

        <div className="lp-wrap lp-hero-grid">
          <div>
            <div className="lp-badge">
              <Sparkles size={14} /> {EXAM_CYCLE.primaryExam} {EXAM_CYCLE.year} Live · AP EAPCET Coming Soon
            </div>
            <h1 className="lp-h1">
              Crack EAMCET with <span>Unfair Precision.</span>
            </h1>
            <p className="lp-hero-sub">
              27 official 2020–2026 PYQ mock tests, smart flashcards, a Notion-style Study Planner with Pomodoro timer, and a 177-college Predictor with Top-50 PDF export — on Web &amp; offline Android App.
            </p>
            <div className="lp-hero-ctas" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
              <a href={marketingUrl('/signup')} className="lp-btn lp-btn-lime">
                Start Free Mock Test <ArrowRight size={17} />
              </a>
              <Link to="/download" className="lp-btn lp-btn-ghost" style={{ borderColor: 'rgba(125,211,252,0.4)', color: '#7dd3fc' }}>
                <Smartphone size={17} /> Get Android App
              </Link>
            </div>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { val: '27', lbl: 'Official Shifts (2020–26)' },
                { val: '4,300+', lbl: 'Real PYQ Questions' },
                { val: '177', lbl: 'Colleges Mapped' },
                ...(publicStats.usersCount >= 50 ? [{ val: `${publicStats.usersCount.toLocaleString('en-IN')}+`, lbl: 'Students Joined' }] : []),
                ...(publicStats.avgRating && publicStats.reviewCount >= 3 ? [{ val: `${publicStats.avgRating}★`, lbl: `${publicStats.reviewCount} Reviews` }] : []),
              ].map((s) => (
                <div key={s.lbl}>
                  <div className="lp-mono" style={{ fontSize: 22, fontWeight: 700, color: '#c8f751', lineHeight: 1 }}>{s.val}</div>
                  <div style={{ fontSize: 12, color: '#a3a3a3', marginTop: 4 }}>{s.lbl}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Live Rank Estimator + Eamy Mascot */}
          <div className="lp-demo-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase', color: '#c8f751' }}>
                  Interactive Preview
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, color: '#f4f4f4', marginTop: 2 }}>
                  Live TG EAPCET Rank Estimator
                </div>
              </div>
              <MascotSticker name="hero" size={82} alt="Eamy holding exam paper" />
            </div>

            <div style={{ background: '#0e0e0e', border: '1px solid #242424', borderRadius: 16, padding: 16, marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                <span style={{ fontSize: 12.5, color: '#a3a3a3', fontWeight: 600 }}>Drag your expected score</span>
                <span className="lp-mono" style={{ fontSize: 24, fontWeight: 800, color: '#c8f751' }}>
                  {demoScore} <span style={{ fontSize: 13, color: '#8c8c8c' }}>/ 160</span>
                </span>
              </div>
              {(() => {
                const pct = ((demoScore - 35) / (158 - 35)) * 100;
                return (
                  <div className="lp-range-wrap">
                    <div className="lp-range-track">
                      <div className="lp-range-grid" />
                      <div className="lp-range-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="lp-range-pointer" style={{ left: `${pct}%` }} />
                    <input
                      aria-label="Expected EAMCET score slider"
                      type="range" min="35" max="158" value={demoScore}
                      onChange={(e) => setDemoScore(Number(e.target.value))}
                      className="lp-range-input"
                    />
                    <div className="lp-range-ticks">
                      <span>35</span><span>70</span><span>100</span><span>130</span><span>158</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              <div style={{ background: '#191919', border: '1px solid #272727', borderRadius: 14, padding: 14 }}>
                <div style={{ fontSize: 10, color: '#a3a3a3', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Est. State Rank</div>
                <div className="lp-mono" style={{ fontSize: 20, fontWeight: 800, color: '#f4f4f4' }}>{demoEst.rank}</div>
              </div>
              <div style={{ background: '#191919', border: '1px solid #272727', borderRadius: 14, padding: 14 }}>
                <div style={{ fontSize: 10, color: '#a3a3a3', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Likely Tier</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#7dd3fc', lineHeight: 1.3 }}>{demoEst.tier}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
              <Link to="/predictor" className="lp-btn lp-btn-lime" style={{ padding: '12px 16px', fontSize: 14 }}>
                Get Top-50 College PDF <ArrowRight size={15} />
              </Link>
              <Link to="/marks-vs-rank" className="lp-btn lp-btn-ghost" style={{ padding: '12px 14px', fontSize: 13 }}>
                Full Table
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ExamCountdown />

      {/* ── 37-Second Product Promo Video ───────────────────────────────────── */}
      <section className="lp-sec lp-sec-alt" id="demo">
        <div className="lp-wrap">
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.3, color: '#c8f751', background: 'rgba(200,247,81,0.1)', border: '1px solid rgba(200,247,81,0.24)', padding: '5px 12px', borderRadius: 99 }}>
              Product Tour · 0:37
            </span>
          </div>
          <h2 className="lp-h2">See EAMCET Pro in 37 Seconds</h2>
          <p className="lp-sub">Real CBT mocks, instant weak-topic diagnosis, Pomodoro study planner, and exact college cutoffs — built for speed and focus.</p>

          <div className="lp-video-shell">
            <video
              ref={videoRef}
              className="lp-video-el"
              src="/eamcet-pro-ad.mp4"
              poster="/eamcet-pro-ad-poster.jpg"
              preload="none"
              playsInline
              controls={videoPlaying}
              onEnded={() => setVideoPlaying(false)}
            />
            {!videoPlaying && (
              <button type="button" className="lp-video-overlay" onClick={handlePlayPromo} aria-label="Play EAMCET Pro 37 second demo video">
                <div className="lp-play-btn"><Play size={30} fill="#0b0b0b" style={{ marginLeft: 3 }} /></div>
                <span style={{ background: 'rgba(11,11,11,0.82)', color: '#f4f4f4', border: '1px solid rgba(255,255,255,0.16)', padding: '7px 14px', borderRadius: 99, fontSize: 13, fontWeight: 700 }}>
                  Watch Promo Video (with sound)
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── Bento Features with Eamy Mascots ────────────────────────────────── */}
      <section id="features" className="lp-sec">
        <div className="lp-wrap">
          <h2 className="lp-h2">Your Complete EAMCET Arsenal</h2>
          <p className="lp-sub">From Day 1 of syllabus tracking to final seat allotment — zero scattered PDFs or guesswork.</p>

          <div className="lp-bento">
            {[
              { mascot: 'papers',     tag: 'Practice',    title: 'Official PYQ Mock Engine',        desc: 'Attempt 27 real TG EAPCET shifts (2020–2026) in an authentic 160Q, 3-hour CBT interface with instant analysis.' },
              { mascot: 'loading',    tag: 'Focus',       title: 'Notion Planner & Pomodoro',       desc: 'Organize chapters in List or Kanban views, break down subtasks, and lock in with a built-in Pomodoro timer.' },
              { mascot: 'results',    tag: 'Counseling',  title: '1-Lakh-Record College Predictor', desc: 'Official 2024 closing ranks across 177 colleges & 300+ seat categories, with instant Top-50 PDF export.' },
              { mascot: 'flashcards', tag: 'Memory',      title: 'Smart Active-Recall Flashcards',  desc: 'Master Physics formulas, named Organic reactions, and Calculus identities in 10 minutes a day.' },
              { mascot: 'dashboard',  tag: 'Analytics',   title: 'Topic-Level Deep Insights',       desc: 'Spot your weakest chapters, track accuracy trends, and monitor subject-wise time management.' },
              { mascot: 'podium',     tag: 'Consistency', title: 'State Leaderboard & Streaks',     desc: 'Build daily study streaks and compete honestly with serious aspirants across Telangana & AP.' },
            ].map((f, i) => (
              <motion.div
                key={f.title}
                className="lp-bento-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                whileHover={{ y: -5 }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, color: '#c8f751', background: 'rgba(200,247,81,0.1)', border: '1px solid rgba(200,247,81,0.22)', padding: '4px 10px', borderRadius: 99 }}>
                    {f.tag}
                  </span>
                  <MascotSticker name={f.mascot} size={74} alt={f.title} />
                </div>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Quick Explore SEO Links */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 30 }}>
            {[
              { to: '/pyq/2026', label: '2026 PYQ Papers', icon: <BookOpen size={14} /> },
              { to: '/pyq/2025', label: '2025 PYQ Papers', icon: <BookOpen size={14} /> },
              { to: '/pyq/2024', label: '2024 PYQ Papers', icon: <BookOpen size={14} /> },
              { to: '/colleges', label: 'Browse All 177 College Cutoffs', icon: <Building2 size={14} /> },
              { to: '/marks-vs-rank', label: 'Marks vs Rank 2027 Table', icon: <Sparkles size={14} /> },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  padding: '9px 14px', borderRadius: 99,
                  background: '#161616', border: '1px solid #2a2a2a',
                  color: '#d4d4d4', fontSize: 13, fontWeight: 700, textDecoration: 'none',
                }}
              >
                <span style={{ color: '#c8f751', display: 'inline-flex' }}>{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Android App Banner ──────────────────────────────────────────────── */}
      <section className="lp-sec lp-sec-alt" style={{ padding: '56px 24px' }}>
        <div className="lp-wrap">
          <div style={{
            maxWidth: 1040, margin: '0 auto',
            background: 'linear-gradient(135deg, #101d28 0%, #141414 60%, #181f0e 100%)',
            border: '1px solid rgba(125,211,252,0.32)', borderRadius: 26,
            padding: '34px 30px', display: 'flex', flexWrap: 'wrap',
            alignItems: 'center', justifyContent: 'space-between', gap: 24,
          }}>
            <div style={{ flex: '1 1 320px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
                <Smartphone size={14} /> Native Android App · {BRAND_LINKS.androidApkSizeMb}
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(22px, 3.6vw, 32px)', fontWeight: 800, color: '#f4f4f4' }}>
                Practice Offline Anywhere. Zero Ads.
              </h2>
              <p style={{ margin: 0, color: '#a8a8a8', fontSize: 14.5, lineHeight: 1.6 }}>
                All 30 official 2020–2026 mock papers bundled locally for instant offline CBT practice, full question-by-question analysis, College Predictor, and Pomodoro planner.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 220 }}>
              <Link to="/download" className="lp-btn lp-btn-lime" style={{ width: '100%' }}>
                <Smartphone size={17} /> Download Android APK
              </Link>
              <div style={{ textAlign: 'center', fontSize: 12, color: '#a3a3a3' }}>
                Android 8.0+ · Free to install · Syncs with Web
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Why EAMCET Pro Table ────────────────────────────────────────────── */}
      <section className="lp-sec">
        <div className="lp-wrap">
          <h2 className="lp-h2">Why Serious Aspirants Switch to EAMCET Pro</h2>
          <p className="lp-sub">Stop juggling random PDFs, paper books, and broken cutoff spreadsheets.</p>

          <div className="lp-table-wrap">
            <div className="lp-table">
              <div className="lp-row head">
                <div className="lp-cell">Capability</div>
                <div className="lp-cell pro">EAMCET Pro</div>
                <div className="lp-cell oth">Books &amp; PDFs</div>
              </div>
              {[
                { title: 'Real 160Q CBT Mock Interface (Online + Offline App)', pro: true, oth: false },
                { title: 'Notion-Style Study Planner & Pomodoro Timer', pro: true, oth: false },
                { title: '2024 Category-Exact 177-College Predictor + Top-50 PDF', pro: true, oth: false },
                { title: 'Topic-Wise Weak Spot Analytics', pro: true, oth: false },
                { title: 'Official PYQ Repository (2020–2026)', pro: true, oth: true },
              ].map((r) => (
                <div key={r.title} className="lp-row">
                  <div className="lp-cell" style={{ fontWeight: 600, color: '#e5e5e5' }}>{r.title}</div>
                  <div className="lp-cell pro"><CheckCircle2 size={20} color="#c8f751" /></div>
                  <div className="lp-cell oth">{r.oth ? <CheckCircle2 size={20} color="#4ade80" /> : <X size={20} color="#f87171" />}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Live Verified Student Reviews (zero fabricated quotes!) ─────────── */}
      <section className="lp-sec lp-sec-alt" id="reviews">
        <div className="lp-wrap">
          <h2 className="lp-h2">
            {publicStats.reviews.length > 0 ? 'What Real Students Say' : 'Built on Official Data — Zero Fluff'}
          </h2>
          <p className="lp-sub">
            {publicStats.reviews.length > 0
              ? `Verified feedback submitted by real EAMCET Pro students${publicStats.avgRating ? ` · ${publicStats.avgRating}/5 average across ${publicStats.reviewCount} ratings` : ''}.`
              : 'Every paper, closing rank, and question bank in EAMCET Pro comes straight from real TS EAMCET / TG EAPCET releases.'}
          </p>

          {publicStats.reviews.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 18 }}>
              {publicStats.reviews.map((t) => (
                <div key={t.id} style={{ background: '#161616', border: '1px solid #262626', borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} size={15} fill={j < t.rating ? '#c8f751' : 'transparent'} color={j < t.rating ? '#c8f751' : '#525252'} />
                    ))}
                  </div>
                  <p style={{ margin: 0, color: '#e5e5e5', fontSize: 14.5, lineHeight: 1.65, flex: 1 }}>&ldquo;{t.message}&rdquo;</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 10, borderTop: '1px solid #232323' }}>
                    <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#c8f751', color: '#0b0b0b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15 }}>
                      {(t.name || 'S')[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: '#f4f4f4' }}>{t.name || 'Verified Student'}</div>
                      <div style={{ fontSize: 12, color: '#a3a3a3' }}>{t.category || 'Verified Review'}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              {[
                { val: '27 Shifts', title: 'Official 2020–2026 Papers', desc: 'Authentic Mathematics, Physics & Chemistry CBT questions — no recycled junk.' },
                { val: '177 Colleges', title: 'Real 2024 Closing Ranks', desc: 'Covers JNTUH, OU, CBIT, VNR VJIET, Vasavi, GRIET & more across 300+ categories.' },
                { val: 'Ad-Free Pro', title: 'Distraction-Free Mock Mode', desc: 'Zero ads inside timed CBT exams or for Pro members. Secured checkout via Razorpay.' },
              ].map((item) => (
                <div key={item.title} style={{ background: '#161616', border: '1px solid #262626', borderRadius: 20, padding: 24 }}>
                  <div className="lp-mono" style={{ fontSize: 28, fontWeight: 800, color: '#c8f751', marginBottom: 8 }}>{item.val}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#f4f4f4', marginBottom: 6 }}>{item.title}</div>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#a3a3a3', lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Pricing Section ─────────────────────────────────────────────────── */}
      <section id="pricing" className="lp-sec">
        <div className="lp-wrap">
          <h2 className="lp-h2">Simple, Student-First Pricing</h2>
          <p className="lp-sub">Start free today. Upgrade only when you want unlimited mocks &amp; deep analytics.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, maxWidth: 1020, margin: '0 auto' }}>
            {/* Free */}
            <div style={{ background: '#161616', borderRadius: 22, padding: '28px 24px', border: '1px solid #272727', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#a3a3a3', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Free</div>
                <div className="lp-mono" style={{ fontSize: 42, fontWeight: 800, color: '#f4f4f4' }}>₹0</div>
                <div style={{ fontSize: 13, color: '#a3a3a3', marginTop: 4 }}>3 papers/month · Study Planner included</div>
              </div>
              <a href={marketingUrl('/signup')} className="lp-btn lp-btn-ghost" style={{ width: '100%' }}>Get Started Free</a>
              {['3 Papers / month', 'Notion Study Planner + Pomodoro', 'Complete Syllabus Viewer'].map((f) => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13.5, color: '#d4d4d4' }}>
                  <CheckCircle2 size={15} color="#a3a3a3" /> {f}
                </div>
              ))}
            </div>

            {/* Pro */}
            <div style={{ background: 'linear-gradient(165deg, #1b2210 0%, #161616 70%)', borderRadius: 22, padding: '28px 24px', border: '2px solid #c8f751', boxShadow: '0 20px 50px rgba(200,247,81,0.12)', display: 'flex', flexDirection: 'column', gap: 18, position: 'relative' }}>
              <div style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: '#c8f751', color: '#0b0b0b', fontSize: 11, fontWeight: 800, padding: '4px 14px', borderRadius: 99, whiteSpace: 'nowrap' }}>
                MOST POPULAR
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#c8f751', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Pro Monthly</div>
                <div className="lp-mono" style={{ fontSize: 42, fontWeight: 800, color: '#f4f4f4' }}>₹99<span style={{ fontSize: 15, color: '#a3a3a3', fontWeight: 500 }}>/mo</span></div>
                <div style={{ fontSize: 13, color: '#a3a3a3', marginTop: 4 }}>30 days · Unlimited mocks &amp; Predictor PDF</div>
              </div>
              <Link to="/pricing" className="lp-btn lp-btn-lime" style={{ width: '100%' }}>Unlock Pro Access →</Link>
              {['Unlimited PYQ & Mock Papers', 'Deep Weak-Spot Analytics', 'Top-50 College Predictor PDF', 'All Smart Flashcards', 'Leaderboard & Streaks'].map((f) => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13.5, color: '#f4f4f4' }}>
                  <CheckCircle2 size={15} color="#c8f751" /> {f}
                </div>
              ))}
            </div>

            {/* Annual */}
            <div style={{ background: '#161616', borderRadius: 22, padding: '28px 24px', border: '1px solid rgba(125,211,252,0.4)', display: 'flex', flexDirection: 'column', gap: 18, position: 'relative' }}>
              <div style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: '#7dd3fc', color: '#0b0b0b', fontSize: 11, fontWeight: 800, padding: '4px 14px', borderRadius: 99, whiteSpace: 'nowrap' }}>
                BEST VALUE
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#7dd3fc', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Pro Annual</div>
                <div className="lp-mono" style={{ fontSize: 42, fontWeight: 800, color: '#f4f4f4' }}>₹58<span style={{ fontSize: 15, color: '#a3a3a3', fontWeight: 500 }}>/mo</span></div>
                <div style={{ fontSize: 13, color: '#a3a3a3', marginTop: 4 }}>Billed ₹699 yearly · Save ₹489</div>
              </div>
              <Link to="/pricing" className="lp-btn lp-btn-ghost" style={{ width: '100%', borderColor: 'rgba(125,211,252,0.45)', color: '#7dd3fc' }}>Get Annual Deal</Link>
              {['Everything in Pro', 'Priority support', 'Exclusive Formula PDFs', 'Full Web + Android App sync'].map((f) => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13.5, color: '#d4d4d4' }}>
                  <CheckCircle2 size={15} color="#7dd3fc" /> {f}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 22, color: '#a3a3a3', fontSize: 13 }}>
            <ShieldCheck size={16} color="#4ade80" /> Secured by Razorpay · UPI, Cards &amp; NetBanking · Instant Activation
          </div>
        </div>
      </section>

      {/* ── Refer & Earn Teaser ─────────────────────────────────────────────── */}
      <section className="lp-sec lp-sec-alt">
        <div className="lp-wrap">
          <div style={{ maxWidth: 960, margin: '0 auto', background: 'linear-gradient(135deg, #171c0e 0%, #141414 75%)', border: '1px solid rgba(200,247,81,0.32)', borderRadius: 26, padding: '40px 32px', display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: '1 1 320px' }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#c8f751', marginBottom: 10, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Refer &amp; Earn Program</div>
              <h2 style={{ color: '#f4f4f4', textAlign: 'left', fontSize: 'clamp(24px,4vw,34px)', margin: '0 0 12px', fontWeight: 800 }}>Share &amp; Unlock Free Pro</h2>
              <p style={{ color: '#a8a8a8', fontSize: 15, lineHeight: 1.65, margin: 0 }}>Invite classmates via WhatsApp and automatically earn verified free Pro days — up to 6 months free.</p>
            </div>
            <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[{ n: '1 referral', r: '1 Week Free Pro' }, { n: '3 referrals', r: '1 Month Free Pro' }, { n: '5 referrals', r: '3 Months Free Pro' }].map((r) => (
                <div key={r.n} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#1c1c1c', border: '1px solid #292929', borderRadius: 12, padding: '11px 16px', gap: 12 }}>
                  <span style={{ fontSize: 13.5, color: '#a3a3a3', fontWeight: 600 }}>{r.n}</span>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: '#c8f751' }}>{r.r}</span>
                </div>
              ))}
              <Link to="/refer" className="lp-btn lp-btn-lime" style={{ width: '100%', padding: '12px 18px', fontSize: 14, marginTop: 4 }}>Start Referring Now →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ Section (paired with FAQPage JSON-LD schema) ────────────────── */}
      <section className="lp-sec" id="faq">
        <div className="lp-wrap">
          <h2 className="lp-h2">Frequently Asked Questions</h2>
          <p className="lp-sub">Quick answers about mock tests, cutoffs, offline Android practice, and pricing.</p>
          <div className="lp-faq">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`lp-faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="lp-faq-q"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      color={isOpen ? '#c8f751' : '#a3a3a3'}
                      style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s', flexShrink: 0 }}
                    />
                  </button>
                  {isOpen && <p className="lp-faq-a">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <LeadForm />

      {/* ── Final CTA ───────────────────────────────────────────────────────── */}
      <section style={{ padding: '84px 20px', background: 'linear-gradient(180deg, #101010 0%, #171d0d 100%)', borderTop: '1px solid #222', textAlign: 'center' }}>
        <div style={{ maxWidth: 620, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <MascotSticker name="streak" size={120} alt="Eamy cheering you on" />
          </div>
          <h2 className="lp-h2">Ready to Secure Your Dream Seat?</h2>
          <p style={{ color: '#a8a8a8', fontSize: 16.5, margin: '0 0 28px', lineHeight: 1.6 }}>
            Practice real {EXAM_CYCLE.primaryExam} papers, track weak topics daily, and plan your exact college options on eamcetpro.tech.
          </p>
          <div className="lp-hero-ctas" style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href={marketingUrl('/signup')} className="lp-btn lp-btn-lime" style={{ padding: '15px 30px', fontSize: 16 }}>
              Start Free Practice Now →
            </a>
            <Link to="/download" className="lp-btn lp-btn-ghost" style={{ padding: '15px 26px', fontSize: 15 }}>
              <Smartphone size={17} /> Get Android App
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="lp-footer">
        <div className="lp-footer-grid">
          <div style={{ maxWidth: 300 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
              <img src="/logo-white.png" alt="EAMCET Pro Logo" style={{ height: 22, width: 'auto', objectFit: 'contain', display: 'block' }} />
              <span className="lp-brand" style={{ fontSize: 22, color: '#f4f4f4' }}>EAMCET<span style={{ color: '#c8f751' }}>PRO</span></span>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0, color: '#a3a3a3' }}>
              All-in-one preparation, Pomodoro focus planner, and 177-college predictor for TG EAPCET / TS EAMCET aspirants. AP EAPCET launching soon.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 44, flexWrap: 'wrap' }}>
            <div>
              <h4 style={{ color: '#f4f4f4', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 14px' }}>Product</h4>
              <ul>
                <li><a href="#features">Features</a></li>
                <li><Link to="/predictor">College Predictor</Link></li>
                <li><Link to="/marks-vs-rank">Marks vs Rank</Link></li>
                <li><Link to="/planner">Study Planner</Link></li>
                <li><Link to="/resources">Resource PDFs</Link></li>
                <li><Link to="/download">Android App (APK)</Link></li>
                <li><Link to="/pricing">Pricing</Link></li>
                <li><Link to="/refer">Refer &amp; Earn</Link></li>
              </ul>
            </div>
            <div>
              <h4 style={{ color: '#f4f4f4', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 14px' }}>Cutoffs &amp; PYQs</h4>
              <ul>
                <li><Link to="/colleges">All 177 College Cutoffs</Link></li>
                <li><Link to="/pyq/2026">TG EAPCET 2026 Papers</Link></li>
                <li><Link to="/pyq/2025">TG EAPCET 2025 Papers</Link></li>
                <li><Link to="/pyq/2024">TG EAPCET 2024 Papers</Link></li>
                <li><Link to="/pyq/2023">TS EAMCET 2023 Papers</Link></li>
                <li><Link to="/syllabus">Syllabus Guide</Link></li>
              </ul>
            </div>
            <div>
              <h4 style={{ color: '#f4f4f4', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 14px' }}>Company &amp; Legal</h4>
              <ul>
                <li><Link to="/contact">Contact Us</Link></li>
                <li><Link to="/privacy">Privacy Policy</Link></li>
                <li><Link to="/terms">Terms &amp; Conditions</Link></li>
                <li><Link to="/refund-policy">Cancellation &amp; Refund Policy</Link></li>
                <li><Link to="/shipping-policy">Shipping &amp; Delivery Policy</Link></li>
              </ul>
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 1200, margin: '0 auto', borderTop: '1px solid #1b1b1b', paddingTop: 22, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: 13 }}>
          <div>&copy; {new Date().getFullYear()} EAMCET Pro (eamcetpro.tech). All rights reserved.</div>
          <div style={{ color: '#9a9a9a' }}>Built for Telangana &amp; Andhra Pradesh Engineering Aspirants</div>
        </div>
      </footer>
    </main>
  );
}
