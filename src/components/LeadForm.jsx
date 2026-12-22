import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { createLead } from "../lib/adminStore.js";
import { MascotSticker } from "./MascotSticker.jsx";

const inputStyle = {
  width: "100%",
  padding: "13px 14px",
  borderRadius: 12,
  border: "1px solid #272727",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  fontSize: 14,
  color: "#f4f4f4",
  outline: "none",
  background: "#101010",
  boxSizing: "border-box",
};

export default function LeadForm() {
  const [form, setForm] = useState({ name: "", phone: "", email: "", city: "", examYear: "2026" });
  const [status, setStatus] = useState("idle"); // idle | saving | done
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) { setError("Please enter your name."); return; }
    if (!form.phone.trim() && !form.email.trim()) { setError("Add a phone number or email so we can reach you."); return; }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setError("Please enter a valid email."); return; }

    setStatus("saving");
    try {
      await createLead({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        examYear: form.examYear,
        source: "Website",
        status: "New",
      });
      setStatus("done");
    } catch (err) {
      console.error("[Lead] Could not save:", err);
      setStatus("idle");
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <section id="guidance" style={{ padding: "88px 20px", background: "#0b0b0b", position: "relative", overflow: "hidden" }}>
      <style>{`
        .lf-two { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; }
        .lf-input:focus { border-color: #c8f751 !important; }
        @media (max-width: 480px) { .lf-two { grid-template-columns: 1fr; } }
      `}</style>
      <div style={{
        position: "absolute", top: -120, left: "50%", transform: "translateX(-50%)",
        width: 520, height: 520, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(200,247,81,0.09), transparent 70%)", pointerEvents: "none",
      }} />

      <div style={{ maxWidth: 1020, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center", position: "relative", zIndex: 1 }}>
        <div style={{ flex: "1 1 320px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.28)", color: "#c8f751", fontSize: 11.5, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", padding: "5px 12px", borderRadius: 99, marginBottom: 14 }}>
            Free 1-on-1 Roadmap
          </div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: "clamp(28px,4vw,38px)", color: "#f4f4f4", margin: "0 0 14px", letterSpacing: -0.9, lineHeight: 1.15, textAlign: "left" }}>
            Get Your Personalized <span style={{ color: "#c8f751" }}>Rank Strategy</span>
          </h2>
          <p style={{ fontSize: 15.5, color: "#8c8c8c", lineHeight: 1.7, margin: "0 0 22px" }}>
            Share your details to unlock a tailored TG EAMCET study roadmap, target college cutoff sheet, and priority Pro trial access.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <MascotSticker name="profile" size={76} alt="Eamy giving thumbs up" />
            <div style={{ fontSize: 12.5, color: "#cfcfcf", lineHeight: 1.55 }}>
              <strong style={{ color: "#c8f751", display: "block" }}>Zero spam guarantee</strong>
              Only exam prep resources &amp; rank guidance.
            </div>
          </div>
        </div>

        <div style={{ flex: "1 1 360px", background: "#191919", border: "1px solid #272727", borderRadius: 22, padding: 28, boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}>
          {status === "done" ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <CheckCircle2 size={44} color="#c8f751" style={{ marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 19, color: "#f4f4f4", fontWeight: 800 }}>You&apos;re on the list, {form.name.split(" ")[0]}!</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "#8c8c8c", lineHeight: 1.6 }}>We received your details and will send your personalized EAMCET roadmap shortly.</p>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
              <input className="lf-input" style={inputStyle} placeholder="Full name" value={form.name} onChange={set("name")} />
              <div className="lf-two">
                <input className="lf-input" style={inputStyle} placeholder="Phone / WhatsApp" value={form.phone} onChange={set("phone")} />
                <input className="lf-input" style={inputStyle} placeholder="City (e.g. Hyderabad)" value={form.city} onChange={set("city")} />
              </div>
              <input className="lf-input" style={inputStyle} type="email" placeholder="Email address" value={form.email} onChange={set("email")} />
              <select className="lf-input" style={inputStyle} value={form.examYear} onChange={set("examYear")}>
                <option value="2026">Target: TS EAMCET 2026</option>
                <option value="2027">Target: TS EAMCET 2027</option>
                <option value="2028">Target: TS EAMCET 2028</option>
              </select>
              {error && <p style={{ margin: 0, color: "#f87171", fontSize: 12, fontWeight: 600 }}>{error}</p>}
              <button
                type="submit"
                disabled={status === "saving"}
                style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
                  padding: "14px 20px", borderRadius: 12, border: "none", background: "#c8f751", color: "#0b0b0b",
                  fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 14.5, fontWeight: 800,
                  cursor: status === "saving" ? "wait" : "pointer", opacity: status === "saving" ? 0.75 : 1,
                }}
              >
                {status === "saving" ? <><Loader2 size={16} /> Sending…</> : <>Get My Free Study Plan <ArrowRight size={16} /></>}
              </button>
              <p style={{ margin: 0, fontSize: 11, color: "#6f6f6f", textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <ShieldCheck size={13} color="#c8f751" /> 100% Free · Takes 15 seconds
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
