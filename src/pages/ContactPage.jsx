import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, Clock, Loader2, Mail, MessageSquare,
  Send, ShieldCheck, Phone, ArrowRight,
} from "lucide-react";
import SEO from "../components/SEO.jsx";
import { MascotSticker } from "../components/MascotSticker.jsx";
import {
  CONTACT_CATEGORIES,
  createContactMessage,
  fetchSiteSettings,
  cachedSiteSettings,
} from "../lib/siteStore.js";

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Anton&family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap');
  @keyframes spin { to { transform: rotate(360deg); } }
  .ct-page { min-height: 100vh; background: #0a0a0a; color: #f4f4f4; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; position: relative; overflow-x: hidden; }
  .ct-page * { box-sizing: border-box; }
  .ct-glow { position: absolute; width: 460px; height: 460px; border-radius: 50%; background: radial-gradient(circle, rgba(200,247,81,0.12), transparent 70%); top: -160px; right: -120px; pointer-events: none; }
  .ct-top { position: relative; z-index: 2; max-width: 1080px; margin: 0 auto; padding: 22px 24px 0; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .ct-brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; }
  .ct-brand img { height: 24px; width: auto; display: block; }
  .ct-brand span { font-family: 'Anton', sans-serif; font-size: 24px; font-weight: 400; line-height: 1; color: #f4f4f4; letter-spacing: 0.03em; text-transform: uppercase; }
  .ct-brand span b { color: #c8f751; }
  .ct-back { display: inline-flex; align-items: center; gap: 7px; text-decoration: none; color: #a3a3a3; font-size: 13px; font-weight: 600; padding: 9px 14px; border: 1px solid #262626; border-radius: 99px; background: #121212; transition: all .18s; }
  .ct-back:hover { color: #f4f4f4; border-color: #c8f751; }
  .ct-wrap { position: relative; z-index: 2; max-width: 1080px; margin: 0 auto; padding: 48px 24px 80px; display: grid; grid-template-columns: 0.92fr 1.08fr; gap: 38px; align-items: start; }
  .ct-eyebrow { display: inline-flex; align-items: center; gap: 7px; background: rgba(200,247,81,0.1); border: 1px solid rgba(200,247,81,0.28); color: #c8f751; font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; padding: 5px 12px; border-radius: 99px; margin-bottom: 16px; }
  .ct-h1 { margin: 0 0 14px; font-size: clamp(32px, 4.6vw, 48px); line-height: 1.08; letter-spacing: -0.03em; font-weight: 800; color: #fff; }
  .ct-h1 span { color: #c8f751; }
  .ct-sub { margin: 0 0 26px; font-size: 15.5px; color: #9a9a9a; line-height: 1.68; }
  .ct-info-card { background: #141414; border: 1px solid #242424; border-radius: 16px; padding: 16px 18px; display: flex; align-items: center; gap: 14px; margin-bottom: 12px; text-decoration: none; color: inherit; transition: border-color .18s; }
  .ct-info-card:hover { border-color: rgba(200,247,81,0.45); }
  .ct-info-icon { width: 42px; height: 42px; border-radius: 12px; background: rgba(200,247,81,0.1); color: #c8f751; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .ct-form-card { background: #161616; border: 1px solid #272727; border-radius: 24px; padding: 28px; box-shadow: 0 28px 60px rgba(0,0,0,0.45); }
  .ct-label { display: block; font-size: 11px; font-weight: 700; color: #8c8c8c; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
  .ct-input { width: 100%; padding: 12px 14px; border-radius: 12px; border: 1px solid #2a2a2a; background: #0e0e0e; color: #f4f4f4; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; outline: none; transition: border-color .16s; }
  .ct-input:focus { border-color: #c8f751; }
  .ct-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .ct-submit { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; padding: 14px 20px; border-radius: 12px; border: none; background: #c8f751; color: #0b0b0b; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14.5px; font-weight: 800; cursor: pointer; transition: all .18s; }
  .ct-submit:hover { background: #d9ff6e; }
  .ct-submit:disabled { opacity: 0.65; cursor: wait; }
  .ct-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  @media (max-width: 860px) {
    .ct-wrap { grid-template-columns: 1fr; padding: 32px 18px 60px; gap: 28px; }
    .ct-two { grid-template-columns: 1fr; }
    .ct-form-card { padding: 22px 18px; }
  }
`;

export default function ContactPage() {
  const [settings, setSettings] = useState(cachedSiteSettings);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    category: "General Query",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState("idle"); // idle | saving | done
  const [ticketId, setTicketId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSiteSettings().then(setSettings).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) { setError("Please enter your full name."); return; }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      setError("Please write a brief message (at least 10 characters).");
      return;
    }

    setStatus("saving");
    try {
      const saved = await createContactMessage(form);
      setTicketId(saved.id);
      setStatus("done");
    } catch (err) {
      console.error("[Contact] Submit failed:", err);
      setStatus("idle");
      setError("Could not send your message right now. Please try again or email us directly.");
    }
  };

  const supportEmail = settings.supportEmail || "support@eamcetpro.tech";

  return (
    <div className="ct-page">
      <SEO
        title="Contact Us"
        description="Get in touch with EAMCET Pro support for technical help, payments, refunds, college predictor questions, or partnerships."
        path="/contact"
      />
      <style>{STYLES}</style>
      <div className="ct-glow" />

      <header className="ct-top">
        <Link className="ct-brand" to="/">
          <img src="/logo-white.png" alt="EAMCET Pro Logo" />
          <span>EAMCET<b>PRO</b></span>
        </Link>
        <Link className="ct-back" to="/">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>

      <main className="ct-wrap">
        <div>
          <div className="ct-eyebrow"><MessageSquare size={13} /> Support &amp; Inquiries</div>
          <h1 className="ct-h1">Need help? <span>Talk to us.</span></h1>
          <p className="ct-sub">
            Have a question about mock tests, the college predictor, Pro plans, refunds, or partnerships? Send us a message and our team will reply right away.
          </p>

          <a className="ct-info-card" href={`mailto:${supportEmail}`}>
            <div className="ct-info-icon"><Mail size={19} /></div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>Direct Email</div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "#f4f4f4", marginTop: 2 }}>{supportEmail}</div>
            </div>
          </a>

          {settings.whatsappNumber && (
            <a
              className="ct-info-card"
              href={`https://wa.me/${String(settings.whatsappNumber).replace(/[^\d]/g, "")}`}
              target="_blank"
              rel="noreferrer"
            >
              <div className="ct-info-icon"><Phone size={19} /></div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>WhatsApp Support</div>
                <div className="ct-num" style={{ fontSize: 14.5, fontWeight: 700, color: "#f4f4f4", marginTop: 2 }}>{settings.whatsappNumber}</div>
              </div>
            </a>
          )}

          <div className="ct-info-card" style={{ cursor: "default" }}>
            <div className="ct-info-icon"><Clock size={19} /></div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#8c8c8c", textTransform: "uppercase", letterSpacing: "0.06em" }}>Average Response Time</div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "#f4f4f4", marginTop: 2 }}>Within 24 hours · Mon – Sun</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22 }}>
            <MascotSticker name="doubts" size={84} alt="Eamy ready to answer questions" />
            <div style={{ fontSize: 13, color: "#9a9a9a", lineHeight: 1.6 }}>
              <strong style={{ color: "#f4f4f4", display: "block" }}>Looking for quick links?</strong>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 4 }}>
                <Link to="/privacy" style={{ color: "#c8f751", textDecoration: "none", fontWeight: 700, fontSize: 12.5 }}>Privacy Policy <ArrowRight size={11} style={{ verticalAlign: -1 }} /></Link>
                <Link to="/terms" style={{ color: "#c8f751", textDecoration: "none", fontWeight: 700, fontSize: 12.5 }}>Terms &amp; Refunds <ArrowRight size={11} style={{ verticalAlign: -1 }} /></Link>
              </div>
            </div>
          </div>
        </div>

        <div className="ct-form-card">
          {status === "done" ? (
            <div style={{ textAlign: "center", padding: "32px 12px" }}>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(200,247,81,0.12)", border: "1px solid rgba(200,247,81,0.35)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <CheckCircle2 size={32} color="#c8f751" />
              </div>
              <h2 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 800, color: "#fff" }}>Message Received!</h2>
              <p style={{ margin: "0 0 18px", fontSize: 14, color: "#9a9a9a", lineHeight: 1.65 }}>
                Thanks, <strong style={{ color: "#f4f4f4" }}>{form.name.split(" ")[0]}</strong>. Your inquiry is now in our support inbox and we&apos;ll reply to <strong style={{ color: "#c8f751" }}>{form.email}</strong> shortly.
              </p>
              <div style={{ display: "inline-block", background: "#0e0e0e", border: "1px solid #2a2a2a", borderRadius: 10, padding: "8px 14px", fontSize: 12, color: "#8c8c8c", marginBottom: 22 }}>
                Ticket Ref: <span className="ct-num" style={{ color: "#c8f751", fontWeight: 700 }}>{ticketId}</span>
              </div>
              <div>
                <button
                  type="button"
                  className="ct-submit"
                  style={{ width: "auto", padding: "11px 22px" }}
                  onClick={() => {
                    setForm({ name: "", email: "", phone: "", category: "General Query", subject: "", message: "" });
                    setStatus("idle");
                  }}
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
              <div style={{ marginBottom: 2 }}>
                <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800, color: "#fff" }}>Send us a message</h2>
                <p style={{ margin: 0, fontSize: 13, color: "#8c8c8c" }}>Delivered directly to the EAMCET Pro admin support inbox.</p>
              </div>

              <div className="ct-two">
                <label>
                  <span className="ct-label">Full name *</span>
                  <input className="ct-input" placeholder="Your name" value={form.name} onChange={set("name")} />
                </label>
                <label>
                  <span className="ct-label">Email address *</span>
                  <input className="ct-input" type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
                </label>
              </div>

              <div className="ct-two">
                <label>
                  <span className="ct-label">Phone / WhatsApp</span>
                  <input className="ct-input" placeholder="+91 98765 43210" value={form.phone} onChange={set("phone")} />
                </label>
                <label>
                  <span className="ct-label">Category</span>
                  <select className="ct-input" value={form.category} onChange={set("category")}>
                    {CONTACT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </div>

              <label>
                <span className="ct-label">Subject</span>
                <input className="ct-input" placeholder="e.g. Payment ID or question summary" value={form.subject} onChange={set("subject")} />
              </label>

              <label>
                <span className="ct-label">Message *</span>
                <textarea
                  className="ct-input"
                  rows={5}
                  style={{ resize: "vertical", minHeight: 112 }}
                  placeholder="Tell us how we can help…"
                  value={form.message}
                  onChange={set("message")}
                />
              </label>

              {error && (
                <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#fca5a5", borderRadius: 10, padding: "10px 12px", fontSize: 12.5, fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <button type="submit" className="ct-submit" disabled={status === "saving"}>
                {status === "saving" ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Sending…</> : <><Send size={16} /> Send Message</>}
              </button>

              <p style={{ margin: 0, fontSize: 11, color: "#6f6f6f", textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <ShieldCheck size={13} color="#c8f751" /> Your message is private and only visible to our support team.
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
