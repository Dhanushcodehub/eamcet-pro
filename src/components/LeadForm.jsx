import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { createLead } from "../lib/adminStore.js";

const input = {
  width: "100%", padding: "13px 14px", borderRadius: 12, border: "1px solid #e2e8f0",
  fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 14, color: "#0f172a", outline: "none", background: "#fff",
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
    <section id="guidance" style={{ padding: "80px 24px", background: "#f8faff" }}>
      <div style={{ maxWidth: 980, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center" }}>
        <div style={{ flex: "1 1 320px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#2563eb", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 10 }}>
            Free guidance
          </div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: "clamp(26px,4vw,36px)", color: "#0f172a", margin: "0 0 14px", letterSpacing: -0.8 }}>
            Not sure where to start?
          </h2>
          <p style={{ fontSize: 16, color: "#64748b", lineHeight: 1.7, margin: 0 }}>
            Leave your details and our counsellors will call you with a personalised study plan,
            target college list and a free trial of the mock test platform.
          </p>
        </div>

        <div style={{ flex: "1 1 360px", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 20, padding: 26, boxShadow: "0 18px 40px rgba(15,23,42,0.06)" }}>
          {status === "done" ? (
            <div style={{ textAlign: "center", padding: "18px 0" }}>
              <CheckCircle2 size={40} color="#10b981" style={{ marginBottom: 10 }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 17, color: "#0f172a" }}>Thanks, {form.name.split(" ")[0]}!</h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>We received your details and will reach out shortly.</p>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 11 }}>
              <input style={input} placeholder="Full name" value={form.name} onChange={set("name")} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
                <input style={input} placeholder="Phone number" value={form.phone} onChange={set("phone")} />
                <input style={input} placeholder="City" value={form.city} onChange={set("city")} />
              </div>
              <input style={input} type="email" placeholder="Email address" value={form.email} onChange={set("email")} />
              <select style={input} value={form.examYear} onChange={set("examYear")}>
                <option value="2026">EAMCET 2026</option>
                <option value="2027">EAMCET 2027</option>
                <option value="2028">EAMCET 2028</option>
              </select>
              {error && <p style={{ margin: 0, color: "#ef4444", fontSize: 12, fontWeight: 600 }}>{error}</p>}
              <button
                type="submit"
                disabled={status === "saving"}
                style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
                  padding: "14px 20px", borderRadius: 12, border: "none", background: "#2563eb", color: "#fff",
                  fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 14, fontWeight: 700, cursor: status === "saving" ? "wait" : "pointer",
                  opacity: status === "saving" ? 0.75 : 1,
                }}
              >
                {status === "saving" ? <><Loader2 size={16} /> Sending…</> : <>Get my free study plan <ArrowRight size={16} /></>}
              </button>
              <p style={{ margin: 0, fontSize: 11, color: "#94a3b8", textAlign: "center" }}>
                No spam. We only use this to contact you about your preparation.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
