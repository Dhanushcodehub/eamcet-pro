import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, FileText, TrendingUp, Trophy, BookOpen, Layers, Target, CheckSquare, PlaySquare, FolderOpen, Menu, X, ChevronLeft, ChevronRight, LogOut, LogIn, Zap, Star, Crown, MoreHorizontal, Download } from "lucide-react";
import { MascotStyles, MascotSticker, DoodleRocket } from "./MascotSticker.jsx";
import { cachedSiteSettings, fetchSiteSettings } from "../lib/siteStore.js";
import { usePwaInstall } from "./InstallAppPrompt.jsx";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { id: "dashboard", label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={19} /> },
      { id: "planner", label: "Study Planner", path: "/planner", icon: <CheckSquare size={19} />, badge: true },
      { id: "videos", label: "Video Lectures", path: "/videos", icon: <PlaySquare size={19} />, badge: true },
      { id: "resources", label: "Resources / PDFs", path: "/resources", icon: <FolderOpen size={19} />, badge: true },
      { id: "papers", label: "Papers", path: "/papers", icon: <FileText size={19} /> },
      { id: "flashcards", label: "Flashcards", path: "/flashcards", icon: <Layers size={19} /> },
      { id: "progress", label: "Progress", path: "/progress", icon: <TrendingUp size={19} /> },
    ],
  },
  {
    label: "Tools",
    items: [
      { id: "predictor", label: "Predictor", path: "/predictor", icon: <Target size={19} /> },
      { id: "syllabus", label: "Syllabus", path: "/syllabus", icon: <BookOpen size={19} /> },
      { id: "leaderboard", label: "Leaderboard", path: "/leaderboard", icon: <Trophy size={19} /> },
    ],
  },
];

function Shell({ user, plan = 'free', onLogout, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [siteSettings, setSiteSettings] = useState(cachedSiteSettings);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { canInstallNative, promptInstall } = usePwaInstall();

  useEffect(() => {
    let alive = true;
    fetchSiteSettings().then((s) => { if (alive && s) setSiteSettings(s); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const navRef = useRef(null);
  const itemRefs = useRef([]);
  const indicatorRef = useRef(null);
  const prevLeftRef = useRef(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  // Close menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  const currentId = location.pathname.split("/")[1] || "dashboard";

  // Sliding highlight indicator for the bottom tab bar
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const idx = ["dashboard", "papers", "flashcards", "progress"].indexOf(currentId);
    const target = idx >= 0 ? itemRefs.current[idx] : null;
    if (target) {
      const navRect = nav.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const newLeft = tRect.left - navRect.left;
      const newWidth = tRect.width;
      const el = indicatorRef.current;
      if (el) {
        const oldLeft = prevLeftRef.current;
        el.style.left = newLeft + 'px';
        el.style.width = newWidth + 'px';
        el.style.opacity = '1';
        if (oldLeft !== null && oldLeft !== newLeft) {
          el.animate(
            [{ transform: `translateX(${oldLeft - newLeft}px)` }, { transform: 'translateX(0px)' }],
            { duration: 420, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'none' }
          );
        }
      }
      prevLeftRef.current = newLeft;
      setIndicator({ left: newLeft, width: newWidth, ready: true });
    } else {
      // "More" tab (index 4) or unknown
      const moreEl = itemRefs.current[4];
      if (moreEl) {
        const navRect = nav.getBoundingClientRect();
        const tRect = moreEl.getBoundingClientRect();
        const newLeft = tRect.left - navRect.left;
        const newWidth = tRect.width;
        const el = indicatorRef.current;
        if (el) {
          const oldLeft = prevLeftRef.current;
          el.style.left = newLeft + 'px';
          el.style.width = newWidth + 'px';
          el.style.opacity = '1';
          if (oldLeft !== null && oldLeft !== newLeft) {
            el.animate(
              [{ transform: `translateX(${oldLeft - newLeft}px)` }, { transform: 'translateX(0px)' }],
              { duration: 420, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'none' }
            );
          }
        }
        prevLeftRef.current = newLeft;
        setIndicator({ left: newLeft, width: newWidth, ready: true });
      }
    }
  }, [currentId, moreOpen]);

  useEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      if (!nav) return;
      const idx = ["dashboard", "papers", "flashcards", "progress"].indexOf(currentId);
      const target = idx >= 0 ? itemRefs.current[idx] : itemRefs.current[4];
      if (target) {
        const navRect = nav.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const newLeft = tRect.left - navRect.left;
        const newWidth = tRect.width;
        const el = indicatorRef.current;
        if (el) {
          el.style.left = newLeft + 'px';
          el.style.width = newWidth + 'px';
          el.style.opacity = '1';
        }
        prevLeftRef.current = newLeft;
        setIndicator({ left: newLeft, width: newWidth, ready: true });
      }
    };
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [currentId]);
  const isDarkPage = ["dashboard", "planner", "videos", "papers", "flashcards", "progress", "predictor", "syllabus", "leaderboard", "resources"].includes(currentId);

  return (
    <div className="app-layout" style={isDarkPage ? { background: "#0f0f0f" } : undefined}>
      <MascotStyles />
      <style>{`
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 8px; }
        ::-webkit-scrollbar-thumb:hover { background: #3d3d3d; }

        * { box-sizing: border-box; }

        /* ── Layout ─────────────────────────────────────────────── */
        .app-layout { min-height: 100vh; background: #0b0b0b; font-family: 'Plus Jakarta Sans', sans-serif; display: flex; flex-direction: row; }

        /* ── Sidebar ────────────────────────────────────────────── */
        .sidebar {
          width: 248px;
          background: #080808;
          border-right: 1px solid #1c1c1c;
          display: flex;
          flex-direction: column;
          padding: 16px 14px;
          flex-shrink: 0;
          position: sticky;
          top: 0;
          align-self: flex-start;
          height: 100vh;
          z-index: 100;
          transition: width 0.35s cubic-bezier(0.4, 0, 0.2, 1), padding 0.35s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
          padding: 0 6px;
          height: 40px;
          flex-shrink: 0;
        }

        .brand-container { display: flex; align-items: center; gap: 9px; overflow: hidden; white-space: nowrap; }

        .brand-logo {
          width: auto; height: 24px; border-radius: 0;
          background: transparent;
          overflow: visible; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
        }
        .brand-logo img { width: auto; height: 24px; object-fit: contain; display: block; }

        .brand-text { font-family: 'Anton', sans-serif; font-size: 24px; font-weight: 400; line-height: 1; color: #f5f5f5; letter-spacing: 0.03em; text-transform: uppercase; transition: opacity 0.3s ease; display: inline-flex; align-items: center; }
        .brand-text span { color: #c8f751; }

        .desktop-toggle {
          display: flex; align-items: center; justify-content: center;
          width: 28px; height: 28px;
          background: #161616; border: 1px solid #262626;
          border-radius: 8px; color: #9a9a9a; cursor: pointer;
          transition: all 0.2s ease; flex-shrink: 0;
        }
        .desktop-toggle:hover { background: #222; color: #c8f751; border-color: #333; }

        .mobile-toggle { display: none; background: transparent; border: none; padding: 4px; color: #f5f5f5; cursor: pointer; }

        .sidebar-content { display: flex; flex-direction: column; flex: 1; overflow-y: auto; overflow-x: hidden; }

        .nav-group { display: flex; flex-direction: column; gap: 2px; margin-bottom: 12px; }
        .nav-group-label {
          font-size: 9.5px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase;
          color: #8f8f8f; padding: 0 12px; margin-bottom: 5px; white-space: nowrap;
        }

        .nav-btn {
          width: 100%; display: flex; align-items: center; gap: 11px;
          padding: 7.5px 12px; border-radius: 10px; border: none; cursor: pointer;
          font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; font-weight: 500;
          transition: background 0.18s ease, color 0.18s ease;
          white-space: nowrap; color: #9a9a9a; background: transparent;
          position: relative;
        }
        .nav-btn .icon-wrapper { display: flex; align-items: center; justify-content: center; color: inherit; flex-shrink: 0; transition: color 0.18s ease; }
        .nav-btn .nav-label { transition: opacity 0.3s ease, visibility 0.3s ease; display: flex; align-items: center; gap: 6px; }
        .nav-btn:hover { background: #141414; color: #e8e8e8; }
        .nav-btn.active { background: #1a1a1a; color: #ffffff; }
        .nav-btn.active .icon-wrapper { color: #c8f751; }
        .nav-btn.active::before {
          content: ""; position: absolute; left: -14px; top: 8px; bottom: 8px;
          width: 3px; border-radius: 0 3px 3px 0; background: #c8f751;
        }
        .nav-btn.active .nav-label { font-weight: 600; }

        .nav-badge {
          background: #c8f751; color: #0b0b0b; font-size: 9px; font-weight: 800;
          padding: 1px 6px; border-radius: 99px; letter-spacing: 0.04em;
        }

        /* Collapsed */
        @media (min-width: 901px) {
          .sidebar.collapsed { width: 76px; padding: 22px 12px; }
          .sidebar.collapsed .sidebar-header { flex-direction: column; gap: 18px; height: auto; padding: 0; justify-content: flex-start; }
          .sidebar.collapsed .brand-text { opacity: 0; display: none; }
          .sidebar.collapsed .nav-label { opacity: 0; display: none; }
          .sidebar.collapsed .nav-group-label { opacity: 0; height: 0; margin: 0; padding: 0; overflow: hidden; }
          .sidebar.collapsed .nav-btn { justify-content: center; padding: 11px; }
          .sidebar.collapsed .nav-btn.active::before { left: -12px; }
          .sidebar.collapsed .sidebar-profile-info { flex-direction: column; gap: 0; }
          .sidebar.collapsed .sidebar-profile-text,
          .sidebar.collapsed .logout-text { display: none; }
          .sidebar.collapsed .sidebar-logout { padding: 12px; justify-content: center; }
          .sidebar.collapsed .upgrade-card { display: none; }
        }

        /* Profile */
        .sidebar-profile { margin-top: 4px; border-top: 1px solid #1c1c1c; padding-top: 12px; display: flex; flex-direction: column; gap: 10px; flex-shrink: 0; }
        .sidebar-profile-info { display: flex; align-items: center; gap: 10px; overflow: hidden; white-space: nowrap; }

        .profile-avatar {
          width: 34px; height: 34px; border-radius: 50%;
          background: #1c1c1c; display: flex; align-items: center; justify-content: center;
          font-size: 13px; font-weight: 700; color: #9a9a9a; flex-shrink: 0;
        }
        .profile-avatar.logged-in { background: #c8f751; color: #0b0b0b; }

        .sidebar-profile-text p { transition: opacity 0.3s ease; }

        .sidebar-logout {
          width: 100%; padding: 9px 13px; border-radius: 10px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif;
          display: flex; align-items: center; gap: 9px; white-space: nowrap;
          transition: all 0.2s ease; border: 1px solid transparent;
        }
        .sidebar-logout.logged-in { background: #141414; color: #ef8a8a; border-color: #232323; }
        .sidebar-logout.logged-in:hover { background: #1e1414; border-color: #3a2222; }
        .sidebar-logout.logged-out { background: #c8f751; color: #0b0b0b; }
        .sidebar-logout.logged-out:hover { background: #d6ff63; }

        /* Upgrade card in sidebar */
        .upgrade-card {
          margin-top: auto; margin-bottom: 10px; padding: 12px 13px;
          border-radius: 14px; border: 1px solid rgba(200, 247, 81, 0.38);
          background: linear-gradient(155deg, #1d2610 0%, #121212 100%);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(200, 247, 81, 0.14);
          display: flex; flex-direction: column; gap: 10px; overflow: visible; flex-shrink: 0;
        }
        .upgrade-card-title { font-size: 13.5px; font-weight: 800; color: #ffffff; white-space: nowrap; line-height: 1.2; }
        .upgrade-card-sub { font-size: 11px; color: #c9d6ab; white-space: nowrap; line-height: 1.3; margin-top: 2px; }
        .upgrade-btn {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          padding: 8.5px 10px; border-radius: 9px; border: none; cursor: pointer;
          font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12.5px; font-weight: 800;
          background: #c8f751; color: #0b0b0b; transition: background 0.2s, transform 0.15s;
        }
        .upgrade-btn:hover { background: #daff75; transform: translateY(-1px); }

        /* ── Bottom nav (mobile app style) ──────────────────────── */
        .bottom-nav { display: none; }
        .mobile-sheet-backdrop { display: none; }

        /* ── Main content ───────────────────────────────────────── */
        .main-content {
          flex: 1; min-width: 0; overflow-y: auto;
          padding: 28px 30px;
          background: #f8faff;
        }
        .main-content.main-dark { background: #0f0f0f; padding: 22px 26px 40px; }

        /* Shared utilities used by inner pages */
        .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .question-text { color: #0f172a; font-size: 17px; line-height: 1.7; margin-bottom: 28px; font-weight: 500; }
        .option-btn { text-align: left; padding: 14px 18px; border-radius: 12px; font-size: 14px; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: all 0.15s; display: flex; align-items: center; gap: 12px; }

        /* ── Mobile ─────────────────────────────────────────────── */
        @media (max-width: 900px) {
          .app-layout { flex-direction: column; }
          .sidebar {
            width: 100% !important; height: auto;
            padding: 14px 18px !important;
            border-right: none; border-bottom: 1px solid #1c1c1c;
            position: relative; z-index: 100;
          }
          .sidebar-header { margin-bottom: 0; padding-left: 0; height: auto; }
          .mobile-toggle { display: none !important; }
          .desktop-toggle { display: none !important; }

          /* Bottom tab bar */
          .bottom-nav {
            display: flex;
            position: fixed;
            bottom: calc(12px + env(safe-area-inset-bottom));
            left: 12px; right: 12px;
            height: 64px;
            background: rgba(12, 12, 12, 0.90);
            border: 1px solid rgba(255, 255, 255, 0.06);
            border-radius: 22px;
            z-index: 200;
            padding: 6px 6px;
            align-items: stretch;
            justify-content: space-around;
            backdrop-filter: blur(20px) saturate(150%);
            -webkit-backdrop-filter: blur(20px) saturate(150%);
            box-shadow: 0 14px 44px rgba(0, 0, 0, 0.55), 0 3px 10px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05);
            animation: floatIn 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .bottom-nav-item {
            flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
            gap: 3px; border: none; background: transparent; cursor: pointer;
            color: #a8a8a8; font-family: 'Plus Jakarta Sans', sans-serif;
            font-size: 10px; font-weight: 600; padding: 4px 2px; border-radius: 16px;
            transition: color 0.22s ease, background 0.22s ease, transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
            position: relative;
          }
          .bottom-nav-indicator {
            position: absolute;
            top: 6px; height: calc(100% - 12px);
            border-radius: 16px;
            background: rgba(200, 247, 81, 0.16);
            box-shadow: 0 0 18px rgba(200, 247, 81, 0.14), inset 0 1px 0 rgba(200, 247, 81, 0.1);
            transition: opacity 0.2s ease;
            z-index: 0;
            pointer-events: none;
          }
          .bottom-nav-item { z-index: 1; }
          .bottom-nav-item .bn-icon { display: flex; align-items: center; justify-content: center; transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1); }
          .bottom-nav-item.active {
            color: #c8f751;
            background: transparent;
          }
          .bottom-nav-item.active .bn-icon { color: #c8f751; transform: translateY(-1px); }
          .bottom-nav-item.active .bn-icon { color: #c8f751; transform: translateY(-1px); }
          .bottom-nav-item:active { transform: scale(0.92); }
          .bottom-nav-item:active .bn-icon { transform: scale(0.9); }

          @keyframes floatIn { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

          /* Bottom sheet for "More" */
          .mobile-sheet-backdrop {
            display: block;
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.6);
            z-index: 300;
            animation: fadeIn 0.2s ease;
          }
          .mobile-sheet {
            position: fixed; left: 0; right: 0; bottom: 0;
            background: #080808;
            border-top: 1px solid #1c1c1c;
            border-radius: 18px 18px 0 0;
            z-index: 310;
            max-height: 80vh;
            overflow-y: auto;
            padding: 14px 16px calc(24px + env(safe-area-inset-bottom));
            animation: slideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .mobile-sheet-handle {
            width: 36px; height: 4px; border-radius: 2px;
            background: #2a2a2a; margin: 0 auto 12px;
          }
          .mobile-sheet-title { font-size: 13px; font-weight: 700; color: #9a9a9a; letter-spacing: 0.6px; text-transform: uppercase; margin: 10px 4px 6px; }
          .mobile-sheet-grid {
            display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 12px;
          }
          .mobile-sheet-tile {
            display: flex; align-items: center; gap: 9px;
            padding: 11px 11px; border-radius: 13px;
            background: #141414; border: 1px solid #242424;
            color: #d4d4d4; font-family: 'Plus Jakarta Sans', sans-serif;
            font-size: 12.5px; font-weight: 600; text-align: left;
            cursor: pointer; position: relative; min-width: 0;
          }
          .mobile-sheet-tile .icon-wrapper { display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #9a9a9a; }
          .mobile-sheet-tile.active {
            background: rgba(200, 247, 81, 0.12); border-color: rgba(200, 247, 81, 0.45); color: #ffffff;
          }
          .mobile-sheet-tile.active .icon-wrapper { color: #c8f751; }
          .mobile-sheet-tile-label {
            display: flex; align-items: center; gap: 5px; min-width: 0;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .mobile-sheet .nav-btn { justify-content: flex-start !important; padding: 12px 14px !important; font-size: 14px; }
          .mobile-sheet .sidebar-profile { margin-top: 12px; }
          .mobile-sheet .sidebar-profile-info { justify-content: flex-start !important; }
          .mobile-sheet .upgrade-card { margin: 8px 0 12px; }

          @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
          @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }

          .sidebar-content { display: none !important; }

          @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }

          .nav-btn { justify-content: flex-start !important; padding: 13px 14px !important; font-size: 14px; }
          .sidebar-profile { margin-top: 18px; }
          .sidebar-profile-info { justify-content: flex-start !important; }

          .main-content { padding: 20px 16px 88px; }
          .main-content.main-dark { padding: 18px 14px 88px; }

          .grid-4 { grid-template-columns: repeat(2, 1fr); }
          .grid-2 { grid-template-columns: 1fr; }
        }

        @media (max-width: 600px) {
          .grid-4 { grid-template-columns: 1fr; }
          .grid-3 { grid-template-columns: 1fr; }
          .question-text { font-size: 15px; margin-bottom: 20px; }
          .option-btn { padding: 12px 14px; font-size: 13px; gap: 10px; }
        }
      `}</style>

      {/* Sidebar */}
      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`} aria-label="Sidebar navigation">
        <div className="sidebar-header">
          <div className="brand-container">
            <div className="brand-logo"><img src="/logo-white.png" alt="EAMCET Pro Logo" width={24} height={24} decoding="async" /></div>
            <span className="brand-text">EAMCET<span>PRO</span></span>
          </div>

          <button className="desktop-toggle" onClick={() => setIsCollapsed(!isCollapsed)} aria-label="Toggle menu" title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}>
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          <button className="mobile-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle menu">
            {mobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        <div className={`sidebar-content ${mobileMenuOpen ? "open" : ""}`}>
          <nav aria-label="Workspace navigation">
            {NAV_GROUPS.map(group => (
              <div className="nav-group" key={group.label}>
                <div className="nav-group-label">{group.label}</div>
                {group.items.map(item => {
                  const isActive = currentId === item.id;
                  return (
                    <button
                      key={item.id}
                      className={`nav-btn ${isActive ? 'active' : ''}`}
                      onClick={() => navigate(item.path)}
                      title={isCollapsed ? item.label : ""}
                    >
                      <span className="icon-wrapper">{item.icon}</span>
                      <span className="nav-label">
                        {item.label}
                        {item.badge && <span className="nav-badge">NEW</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Upgrade banner — only for free users */}
          {user && plan === 'free' && (
            <div className="upgrade-card eamy-hover-parent">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <DoodleRocket size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="upgrade-card-title">Go Pro</div>
                  <div className="upgrade-card-sub">₹99/mo · all papers</div>
                </div>
              </div>
              <button className="upgrade-btn" onClick={() => navigate('/pricing')}>
                <Zap size={13} /> Upgrade to Pro
              </button>
            </div>
          )}

          <div className="sidebar-profile">
            <div className="sidebar-profile-info">
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div className={`profile-avatar ${user ? 'logged-in' : ''}`}>
                  {user ? user.name?.[0]?.toUpperCase() : 'G'}
                </div>
                {(plan === 'pro' || plan === 'annual') && (
                  <div style={{ position: 'absolute', bottom: -4, right: -4, background: '#c8f751', color: '#0b0b0b', fontSize: 8, fontWeight: 800, padding: '1px 5px', borderRadius: 99, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                    PRO
                  </div>
                )}
              </div>
              <div className="sidebar-profile-text" style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, color: '#f0f0f0', fontSize: 13, fontWeight: 600 }}>{user ? user.name : 'Guest'}</p>
                <p style={{ margin: 0, color: '#9a9a9a', fontSize: 11, fontWeight: 500, marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {plan === 'pro' ? (<><Star size={10} color="#c8f751" fill="#c8f751" /> Pro Member</>) : plan === 'annual' ? (<><Crown size={10} color="#c8f751" fill="#c8f751" /> Annual Pro</>) : user ? 'Free Plan' : 'Not logged in'}
                </p>
              </div>
              <div className="sidebar-profile-text" style={{ flexShrink: 0 }}>
                <MascotSticker name="profile" size={34} alt="Eamy thumbs up" />
              </div>
            </div>

            {canInstallNative && (
              <button
                type="button"
                className="nav-btn"
                style={{ background: "rgba(200,247,81,0.08)", border: "1px solid rgba(200,247,81,0.28)", color: "#c8f751", marginBottom: 4 }}
                onClick={promptInstall}
                title="Install EAMCET Pro App"
              >
                <span className="icon-wrapper"><Download size={17} /></span>
                <span className="nav-label" style={{ fontWeight: 700 }}>Install App</span>
              </button>
            )}

            <button
              className={`sidebar-logout ${user ? 'logged-in' : 'logged-out'}`}
              onClick={user ? onLogout : () => navigate("/login")}
              title={user ? "Sign Out" : "Sign In / Sign Up"}
            >
              {user ? <LogOut size={16} /> : <LogIn size={16} />}
              <span className="logout-text">{user ? "Sign Out" : "Sign In / Sign Up"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`main-content ${isDarkPage ? 'main-dark' : ''}`}
        onClick={() => { if (mobileMenuOpen) setMobileMenuOpen(false); }}
      >
        {siteSettings?.announcementEnabled && siteSettings?.announcementText && !bannerDismissed && (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap",
            background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.3)", borderRadius: 12,
            padding: "9px 14px", marginBottom: 14, color: "#f4f4f4", fontSize: 12.5, fontWeight: 600,
          }}>
            <span>{siteSettings.announcementText}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {siteSettings.announcementLink && (
                <button
                  type="button"
                  onClick={() => navigate(siteSettings.announcementLink)}
                  style={{ background: "#c8f751", color: "#0b0b0b", border: "none", borderRadius: 99, padding: "4px 11px", fontSize: 11, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
                >
                  Open →
                </button>
              )}
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss announcement"
                style={{ background: "none", border: "none", color: "#a3a3a3", cursor: "pointer", display: "flex", padding: 2 }}
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}
        {children}
      </div>

      {/* Bottom tab bar (mobile app style) */}
      <nav className="bottom-nav" aria-label="Primary" ref={navRef}>
        <div
          className="bottom-nav-indicator"
          ref={indicatorRef}
          style={{
            left: indicator.ready ? `${indicator.left}px` : 'auto',
            width: indicator.ready ? `${indicator.width}px` : 0,
            opacity: indicator.ready ? 1 : 0,
          }}
          aria-hidden="true"
        />
        {[
          { id: "dashboard", label: "Home", path: "/dashboard", icon: <LayoutDashboard size={22} /> },
          { id: "papers", label: "Papers", path: "/papers", icon: <FileText size={22} /> },
          { id: "flashcards", label: "Cards", path: "/flashcards", icon: <Layers size={22} /> },
          { id: "progress", label: "Progress", path: "/progress", icon: <TrendingUp size={22} /> },
        ].map((item, i) => {
          const isActive = currentId === item.id;
          return (
            <button
              key={item.id}
              ref={el => { itemRefs.current[i] = el; }}
              className={`bottom-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="bn-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          ref={el => { itemRefs.current[4] = el; }}
          className={`bottom-nav-item ${moreOpen || !["dashboard", "papers", "flashcards", "progress"].includes(currentId) ? 'active' : ''}`}
          onClick={() => setMoreOpen(v => !v)}
          aria-label="All Menu"
        >
          <span className="bn-icon"><MoreHorizontal size={22} /></span>
          <span>Menu</span>
        </button>
      </nav>

      {/* "More" bottom sheet — shows ALL Workspace & Tools routes in a clean 2-col grid */}
      {moreOpen && (
        <>
          <div className="mobile-sheet-backdrop" onClick={() => setMoreOpen(false)} />
          <div className="mobile-sheet" role="dialog" aria-modal="true" aria-label="All navigation pages">
            <div className="mobile-sheet-handle" />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 15.5, fontWeight: 800, color: '#f5f5f5' }}>All Menu</span>
              <button onClick={() => setMoreOpen(false)} style={{ background: 'transparent', border: 'none', color: '#9a9a9a', cursor: 'pointer', padding: 4 }} aria-label="Close"><X size={20} /></button>
            </div>

            {NAV_GROUPS.map(group => (
              <div key={group.label} style={{ marginBottom: 4 }}>
                <div className="mobile-sheet-title">{group.label}</div>
                <div className="mobile-sheet-grid">
                  {group.items.map(item => {
                    const isActive = currentId === item.id;
                    return (
                      <button
                        key={item.id}
                        className={`mobile-sheet-tile ${isActive ? 'active' : ''}`}
                        onClick={() => navigate(item.path)}
                      >
                        <span className="icon-wrapper">{item.icon}</span>
                        <span className="mobile-sheet-tile-label">
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                          {item.badge && <span className="nav-badge" style={{ marginLeft: 0, fontSize: 8, padding: '1px 5px' }}>NEW</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {user && plan === 'free' && (
              <div className="upgrade-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <DoodleRocket size={36} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="upgrade-card-title">Go Pro</div>
                    <div className="upgrade-card-sub">₹99/mo · Unlock all papers</div>
                  </div>
                </div>
                <button className="upgrade-btn" onClick={() => navigate('/pricing')}>
                  <Zap size={13} /> Upgrade to Pro
                </button>
              </div>
            )}

            <div className="sidebar-profile">
              <div className="sidebar-profile-info">
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <div className={`profile-avatar ${user ? 'logged-in' : ''}`}>
                    {user ? user.name?.[0]?.toUpperCase() : 'G'}
                  </div>
                </div>
                <div className="sidebar-profile-text">
                  <p style={{ margin: 0, color: '#f0f0f0', fontSize: 13, fontWeight: 600 }}>{user ? user.name : 'Guest'}</p>
                  <p style={{ margin: 0, color: '#9a9a9a', fontSize: 11, fontWeight: 500, marginTop: 2 }}>
                    {plan === 'pro' ? 'Pro Member' : plan === 'annual' ? 'Annual Pro' : user ? 'Free Plan' : 'Not logged in'}
                  </p>
                </div>
              </div>
              {canInstallNative && (
                <button
                  type="button"
                  className="nav-btn"
                  style={{ background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.35)", color: "#c8f751", marginBottom: 6 }}
                  onClick={() => { setMoreOpen(false); promptInstall(); }}
                >
                  <span className="icon-wrapper"><Download size={18} /></span>
                  <span className="nav-label" style={{ fontWeight: 700 }}>Install EAMCET Pro App</span>
                </button>
              )}
              <button
                className={`sidebar-logout ${user ? 'logged-in' : 'logged-out'}`}
                onClick={user ? onLogout : () => navigate("/login")}
              >
                {user ? <LogOut size={16} /> : <LogIn size={16} />}
                <span className="logout-text">{user ? "Sign Out" : "Sign In / Sign Up"}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Shell;
