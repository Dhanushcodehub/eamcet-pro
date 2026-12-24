import { Link } from "react-router-dom";
import { marketingUrl } from "../lib/utils.js";
import { ArrowRight } from "lucide-react";

const STYLES = `
  .mc-page { min-height: 100vh; background: #0b0b0b; color: #f4f4f4; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; overflow-x: hidden; }
  .mc-page * { box-sizing: border-box; }
  .mc-mono { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .mc-brand { font-family: 'Anton', sans-serif; font-weight: 400; line-height: 1; letter-spacing: 0.03em; text-transform: uppercase; }
  .mc-nav { position: sticky; top: 0; z-index: 90; background: rgba(11,11,11,0.92); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-bottom: 1px solid #1f1f1f; padding: 13px 20px; }
  .mc-nav-in { max-width: 1160px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .mc-nav-links { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
  .mc-link { color: #b5b5b5; text-decoration: none; font-size: 13.5px; font-weight: 600; transition: color 0.16s; white-space: nowrap; }
  .mc-link:hover { color: #c8f751; }
  .mc-cta { display: inline-flex; align-items: center; gap: 6px; padding: 9px 15px; border-radius: 10px; background: #c8f751; color: #0b0b0b; font-size: 13px; font-weight: 800; text-decoration: none; white-space: nowrap; }
  .mc-cta:hover { background: #d9ff70; }
  .mc-main { max-width: 1160px; margin: 0 auto; padding: 36px 20px 64px; }
  .mc-crumbs { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 12.5px; color: #9a9a9a; margin-bottom: 18px; }
  .mc-crumbs a { color: #a8a8a8; text-decoration: none; }
  .mc-crumbs a:hover { color: #c8f751; }
  .mc-card { background: #141414; border: 1px solid #262626; border-radius: 20px; padding: 22px; }
  .mc-btn-lime { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: 12px; background: #c8f751; color: #0b0b0b; font-weight: 800; font-size: 14px; border: 0; cursor: pointer; text-decoration: none; font-family: inherit; }
  .mc-btn-lime:hover { background: #d9ff70; }
  .mc-btn-ghost { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 18px; border-radius: 12px; background: #191919; color: #f4f4f4; border: 1px solid #2f2f2f; font-weight: 700; font-size: 13.5px; cursor: pointer; text-decoration: none; font-family: inherit; }
  .mc-btn-ghost:hover { border-color: #c8f751; }
  .mc-foot { border-top: 1px solid #1d1d1d; background: #080808; padding: 34px 20px; color: #9a9a9a; font-size: 13px; }
  .mc-foot-in { max-width: 1160px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; }
  .mc-foot-links { display: flex; flex-wrap: wrap; gap: 16px; }
  .mc-foot-links a { color: #a3a3a3; text-decoration: none; }
  .mc-foot-links a:hover { color: #c8f751; }
  @media (max-width: 780px) {
    .mc-nav-links .mc-hide-sm { display: none; }
    .mc-main { padding: 24px 14px 48px; }
    .mc-card { padding: 18px 16px; border-radius: 16px; }
  }
`;

export default function MarketingChrome({ breadcrumbs = [], children }) {
  return (
    <div className="mc-page">
      <style>{STYLES}</style>
      <header className="mc-nav">
        <div className="mc-nav-in">
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}>
            <img src="/logo-white.png" alt="EAMCET Pro" style={{ height: 22, width: "auto", display: "block" }} />
            <span className="mc-brand" style={{ fontSize: 22, color: "#f4f4f4" }}>
              EAMCET<span style={{ color: "#c8f751" }}>PRO</span>
            </span>
          </Link>
          <nav className="mc-nav-links" aria-label="Primary navigation">
            <Link to="/marks-vs-rank" className="mc-link mc-hide-sm">Marks vs Rank</Link>
            <Link to="/colleges" className="mc-link mc-hide-sm">Cutoffs</Link>
            <Link to="/pyq/2026" className="mc-link mc-hide-sm">PYQs</Link>
            <Link to="/predictor" className="mc-link mc-hide-sm">Predictor</Link>
            <Link to="/download" className="mc-link mc-hide-sm">Android App</Link>
            <a href={marketingUrl("/signup")} className="mc-cta">
              Start Free <ArrowRight size={14} />
            </a>
          </nav>
        </div>
      </header>

      <main className="mc-main">
        {breadcrumbs.length > 0 && (
          <nav className="mc-crumbs" aria-label="Breadcrumb">
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.path || crumb.name} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {idx > 0 && <span aria-hidden="true">/</span>}
                {idx < breadcrumbs.length - 1 ? (
                  <Link to={crumb.path}>{crumb.name}</Link>
                ) : (
                  <span style={{ color: "#f4f4f4", fontWeight: 600 }}>{crumb.name}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {children}
      </main>

      <footer className="mc-foot">
        <div className="mc-foot-in">
          <div>&copy; {new Date().getFullYear()} EAMCET Pro (eamcetpro.tech)</div>
          <div className="mc-foot-links">
            <Link to="/colleges">177 Colleges</Link>
            <Link to="/marks-vs-rank">Marks vs Rank</Link>
            <Link to="/pyq/2026">2026 PYQs</Link>
            <Link to="/predictor">Predictor</Link>
            <Link to="/download">Android App</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
