import { useState, useMemo } from "react";
import { Star, AlertTriangle, CheckCircle2, Trash2, Download, Sparkles, MessageSquare } from "lucide-react";
import { exportCsv } from "../../lib/adminStore.js";
import { updateFeedback, deleteFeedback } from "../../lib/feedbackStore.js";

function StarsRow({ count = 0 }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={12} color={i <= count ? "#c8f751" : "#3a3a3a"} fill={i <= count ? "#c8f751" : "none"} />
      ))}
    </span>
  );
}

export default function FeedbackAdminTab({ items = [], setItems, onToast }) {
  const [filter, setFilter] = useState("all"); // all | review | problem | approved
  const [busyId, setBusyId] = useState("");

  const stats = useMemo(() => {
    const reviews = items.filter((i) => i.type === "review");
    const problems = items.filter((i) => i.type === "problem");
    const rated = items.filter((i) => i.rating > 0);
    const avg = rated.length ? (rated.reduce((s, i) => s + i.rating, 0) / rated.length).toFixed(1) : "—";
    const openProblems = problems.filter((i) => i.status !== "Resolved" && i.status !== "Hidden").length;
    const approved = reviews.filter((i) => i.featured && i.status === "Approved").length;
    return { reviews: reviews.length, openProblems, avg, approved };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === "review") return items.filter((i) => i.type === "review");
    if (filter === "problem") return items.filter((i) => i.type === "problem");
    if (filter === "approved") return items.filter((i) => i.featured && i.status === "Approved");
    return items;
  }, [items, filter]);

  const patchItem = async (id, patch, okMsg) => {
    setBusyId(id);
    try {
      await updateFeedback(id, patch);
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
      onToast?.(okMsg);
    } catch (err) {
      onToast?.(err?.message || "Failed to update feedback");
    } finally {
      setBusyId("");
    }
  };

  const removeItem = async (id) => {
    setBusyId(id);
    try {
      await deleteFeedback(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      onToast?.("Feedback deleted");
    } catch (err) {
      onToast?.(err?.message || "Failed to delete feedback");
    } finally {
      setBusyId("");
    }
  };

  const handleExport = () => {
    exportCsv(
      "eamcetpro-feedback.csv",
      ["Date", "Type", "Rating", "Category", "Name", "Email", "Plan", "Page", "Device", "Status", "Featured", "Message"],
      filtered.map((i) => [
        i.createdAt, i.type, i.rating, i.category, i.name, i.email, i.plan, i.pagePath, i.device, i.status, i.featured ? "Yes" : "No", i.message,
      ])
    );
  };

  return (
    <>
      <div className="adm-head">
        <div>
          <h1 className="adm-title">Feedback &amp; Reviews</h1>
          <p className="adm-sub">Responses from the engagement popup · Zero raw IPs stored</p>
        </div>
        <button className="adm-ghost" onClick={handleExport} disabled={!filtered.length}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* KPI strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 16 }}>
        {[
          { label: "Average rating", value: stats.avg === "—" ? "—" : `${stats.avg} ★`, color: "#c8f751" },
          { label: "Total reviews", value: stats.reviews, color: "#7dd3fc" },
          { label: "Open problems", value: stats.openProblems, color: "#fbbf77" },
          { label: "Approved quotes", value: stats.approved, color: "#4ade80" },
        ].map((k) => (
          <div key={k.label} className="adm-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: "#8c8c8c", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>{k.label}</div>
            <div className="adm-num" style={{ fontSize: 26, fontWeight: 800, color: k.color, marginTop: 4 }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Filter pills */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {[
          ["all", `All (${items.length})`],
          ["review", `Reviews (${items.filter((i) => i.type === "review").length})`],
          ["problem", `Problems (${items.filter((i) => i.type === "problem").length})`],
          ["approved", `Featured (${stats.approved})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            style={{
              padding: "7px 13px", borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: "pointer",
              border: filter === id ? "1px solid #c8f751" : "1px solid #2b2b2b",
              background: filter === id ? "rgba(200,247,81,0.14)" : "#141414",
              color: filter === id ? "#c8f751" : "#a0a0a0",
              fontFamily: "inherit",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* List */}
      {!filtered.length ? (
        <div className="adm-card" style={{ padding: 36, textAlign: "center", color: "#8c8c8c" }}>
          <MessageSquare size={26} style={{ opacity: 0.4, marginBottom: 8 }} />
          <div style={{ fontWeight: 700, color: "#e5e5e5" }}>No entries in this view yet</div>
          <div style={{ fontSize: 12, marginTop: 4 }}>Responses from engaged students will show up here live.</div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {filtered.map((it) => {
            const isReview = it.type === "review";
            const isApproved = it.featured && it.status === "Approved";
            return (
              <div key={it.id} className="adm-card" style={{ padding: 15, display: "grid", gap: 9 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 800,
                      padding: "3px 9px", borderRadius: 99,
                      background: isReview ? "rgba(200,247,81,0.14)" : "rgba(251,191,119,0.14)",
                      color: isReview ? "#c8f751" : "#fbbf77",
                    }}>
                      {isReview ? <Sparkles size={11} /> : <AlertTriangle size={11} />}
                      {isReview ? "REVIEW" : it.category || "PROBLEM"}
                    </span>
                    <StarsRow count={it.rating} />
                    <span style={{ fontSize: 11, color: "#8c8c8c" }}>{it.createdAt}</span>
                    <span style={{ fontSize: 10.5, color: "#7dd3fc", background: "rgba(125,211,252,0.1)", padding: "2px 7px", borderRadius: 6 }}>
                      {it.status}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {isReview && (
                      <button
                        type="button"
                        className="adm-ghost"
                        disabled={busyId === it.id}
                        style={{ padding: "5px 10px", fontSize: 11.5, color: isApproved ? "#4ade80" : "#c8f751" }}
                        onClick={() =>
                          patchItem(
                            it.id,
                            isApproved ? { featured: false, status: "New" } : { featured: true, status: "Approved" },
                            isApproved ? "Removed from featured reviews" : "Approved & featured!"
                          )
                        }
                      >
                        <CheckCircle2 size={12} /> {isApproved ? "Featured" : "Approve"}
                      </button>
                    )}
                    {!isReview && it.status !== "Resolved" && (
                      <button
                        type="button"
                        className="adm-ghost"
                        disabled={busyId === it.id}
                        style={{ padding: "5px 10px", fontSize: 11.5, color: "#4ade80" }}
                        onClick={() => patchItem(it.id, { status: "Resolved" }, "Problem marked resolved")}
                      >
                        <CheckCircle2 size={12} /> Mark Resolved
                      </button>
                    )}
                    <button
                      type="button"
                      className="adm-ghost"
                      disabled={busyId === it.id}
                      style={{ padding: "5px 9px", fontSize: 11.5, color: "#f87171" }}
                      onClick={() => removeItem(it.id)}
                      aria-label="Delete feedback"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {it.message && (
                  <p style={{ margin: 0, fontSize: 13, color: "#ececec", lineHeight: 1.55 }}>{it.message}</p>
                )}

                <div style={{ fontSize: 11, color: "#8c8c8c", display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {it.name && <span><strong style={{ color: "#cfcfcf" }}>{it.name}</strong></span>}
                  {it.email && <span>{it.email}</span>}
                  {it.pagePath && <span>Page: <code>{it.pagePath}</code></span>}
                  {it.device && <span>{it.device}</span>}
                  <span>Plan: {it.plan}</span>
                  {isReview && <span>Public consent: {it.allowPublic ? "Yes" : "No"}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
