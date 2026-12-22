import { useState, useMemo } from "react";
import {
  Plus, Check, X, Trash2, Pencil, ExternalLink, Star, Eye,
  Download, FileText, ShieldCheck, Search,
} from "lucide-react";
import {
  createResource,
  updateResource,
  removeResource,
  normalizeResourceUrl,
  SEED_RESOURCES,
  RESOURCE_SUBJECTS,
  RESOURCE_CATEGORIES,
  SUBJECT_COLORS,
} from "../../lib/resourcesStore.js";

const inputStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid #2b2b2b",
  fontSize: 12.5, fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#f4f4f4",
  outline: "none", background: "#0f0f0f", boxSizing: "border-box",
};
const labelStyle = {
  display: "block", fontSize: 10.5, fontWeight: 700, color: "#8c8c8c",
  marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.06em",
};

export default function ResourcesManager({ resources, presence, onChange, setToast, currentUser }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState(null);
  const [rejectDraft, setRejectDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const pendingCount = resources.filter((r) => r.status === "pending").length;
  const approvedCount = resources.filter((r) => r.status === "approved").length;
  const totalReads = resources.reduce((s, r) => s + (Number(r.views) || 0), 0);
  const totalDownloads = resources.reduce((s, r) => s + (Number(r.downloads) || 0), 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources
      .filter((r) => {
        if (filter === "Pending") return r.status === "pending";
        if (filter === "Approved") return r.status === "approved";
        if (filter === "Rejected") return r.status === "rejected";
        if (filter === "Official") return r.isOfficial;
        if (filter === "Community") return !r.isOfficial;
        return true;
      })
      .filter((r) => !q || [r.title, r.subject, r.category, r.chapter, r.uploaderName].join(" ").toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.status === "pending" && b.status !== "pending") return -1;
        if (b.status === "pending" && a.status !== "pending") return 1;
        return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
      });
  }, [resources, filter, query]);

  const handleSave = async () => {
    if (!draft?.title?.trim()) { setToast("Title is required"); return; }
    if (!normalizeResourceUrl(draft.fileUrl).valid) {
      setToast("Enter a valid PDF, Google Drive, or Dropbox URL");
      return;
    }
    setSaving(true);
    try {
      if (draft.id) {
        const patch = {
          title: draft.title.trim(),
          description: (draft.description || "").trim(),
          subject: draft.subject,
          category: draft.category,
          chapter: (draft.chapter || "").trim(),
          pages: Number(draft.pages) || 0,
          fileUrl: draft.fileUrl.trim(),
          featured: Boolean(draft.featured),
          status: draft.status || "approved",
          isOfficial: Boolean(draft.isOfficial),
        };
        await updateResource(draft.id, patch);
        onChange(resources.map((r) => (r.id === draft.id ? { ...r, ...patch } : r)));
        setToast("Resource updated");
      } else {
        const created = await createResource({ ...draft, status: "approved", isOfficial: true }, { isAdmin: true, user: currentUser });
        onChange([created, ...resources]);
        setToast("Official PDF published!");
      }
      setDraft(null);
    } catch (e) {
      setToast("Could not save resource — check Firestore rules");
    } finally {
      setSaving(false);
    }
  };

  const approve = async (r) => {
    try {
      const patch = { status: "approved", approvedAt: Date.now(), rejectReason: "" };
      await updateResource(r.id, patch);
      onChange(resources.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
      setToast(`Approved "${r.title}" — now live publicly!`);
    } catch (e) {
      setToast("Could not approve resource");
    }
  };

  const confirmReject = async () => {
    if (!rejectDraft?.id) return;
    try {
      const patch = { status: "rejected", rejectReason: rejectDraft.reason.trim() || "Please share a clearer or accessible PDF link." };
      await updateResource(rejectDraft.id, patch);
      onChange(resources.map((x) => (x.id === rejectDraft.id ? { ...x, ...patch } : x)));
      setRejectDraft(null);
      setToast("Submission marked as rejected with note");
    } catch (e) {
      setToast("Could not reject resource");
    }
  };

  const toggleFeatured = async (r) => {
    const patch = { featured: !r.featured };
    try {
      await updateResource(r.id, patch);
      onChange(resources.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
      setToast(patch.featured ? "Featured on library spotlight" : "Removed from featured");
    } catch (e) {
      setToast("Could not update resource");
    }
  };

  const deleteRes = async (r) => {
    if (!window.confirm(`Delete "${r.title}" permanently?`)) return;
    try {
      await removeResource(r.id);
      onChange(resources.filter((x) => x.id !== r.id));
      setToast("Resource deleted");
    } catch (e) {
      setToast("Could not delete resource");
    }
  };

  const publishStarterPdfs = async () => {
    setSaving(true);
    try {
      const created = [];
      for (const seed of SEED_RESOURCES) {
        const res = await createResource({ ...seed, status: "approved", isOfficial: true }, { isAdmin: true, user: currentUser });
        created.push(res);
      }
      onChange([...created, ...resources.filter((r) => !created.some((c) => c.id === r.id))]);
      setToast("Published 4 real starter PDFs to Firestore!");
    } catch (e) {
      setToast("Could not publish starter PDFs — check Firestore rules");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Live KPI strip */}
      <div className="adm-grid">
        <div className="adm-stat" style={{ borderColor: "rgba(74,222,128,0.28)" }}>
          <div className="adm-stat-value" style={{ color: "#4ade80" }}>{presence?.totalOnline ?? 0}</div>
          <div className="adm-stat-label">Students Reading Now</div>
        </div>
        <div className="adm-stat" style={{ borderColor: "rgba(251,191,36,0.32)" }}>
          <div className="adm-stat-value" style={{ color: "#fbbf24" }}>{pendingCount}</div>
          <div className="adm-stat-label">Pending Approvals</div>
        </div>
        <div className="adm-stat" style={{ borderColor: "rgba(200,247,81,0.28)" }}>
          <div className="adm-stat-value" style={{ color: "#c8f751" }}>{approvedCount}</div>
          <div className="adm-stat-label">Live Public PDFs</div>
        </div>
        <div className="adm-stat" style={{ borderColor: "rgba(125,211,252,0.28)" }}>
          <div className="adm-stat-value" style={{ color: "#7dd3fc" }}>{totalReads} / {totalDownloads}</div>
          <div className="adm-stat-label">Reads / Downloads</div>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            { id: "All", label: "All" },
            { id: "Pending", label: `Pending (${pendingCount})` },
            { id: "Approved", label: "Approved" },
            { id: "Rejected", label: "Rejected" },
            { id: "Official", label: "Official" },
            { id: "Community", label: "Community" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              style={{
                padding: "7px 13px", borderRadius: 99, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                border: filter === f.id ? "1px solid #c8f751" : "1px solid #2b2b2b",
                background: filter === f.id ? "#c8f751" : "#161616",
                color: filter === f.id ? "#0b0b0b" : "#a3a3a3",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div className="adm-search"><Search size={14} color="#6f6f6f" /><input placeholder="Search PDFs…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          <button
            type="button"
            className="adm-primary"
            onClick={() => setDraft({ title: "", description: "", subject: "Physics", category: "Formula Sheet", chapter: "", pages: 0, fileUrl: "", featured: false, isOfficial: true, status: "approved" })}
          >
            <Plus size={15} /> Add Official PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="adm-card adm-card-scroll">
        {filtered.length === 0 ? (
          <div className="adm-empty">
            <div>No Firestore resource documents match this filter.</div>
            {resources.length === 0 && (
              <button
                type="button"
                disabled={saving}
                className="adm-ghost"
                style={{ marginTop: 12 }}
                onClick={publishStarterPdfs}
              >
                Publish 4 Bundled Starter PDFs to Firestore
              </button>
            )}
          </div>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Subject</th>
                <th>Uploader</th>
                <th>Status</th>
                <th>Live / Stats</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const sc = SUBJECT_COLORS[r.subject] || "#c8f751";
                const live = presence?.byResource?.[r.id] || 0;
                const { downloadUrl } = normalizeResourceUrl(r.fileUrl);
                return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText size={16} color={sc} style={{ flexShrink: 0 }} />
                        <div>
                          <b style={{ color: "#f4f4f4", display: "block" }}>{r.title}</b>
                          <span style={{ fontSize: 11, color: "#8c8c8c" }}>{r.category}{r.chapter ? ` · ${r.chapter}` : ""}</span>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: sc, fontWeight: 700, fontSize: 12 }}>{r.subject}</td>
                    <td>
                      <div style={{ fontSize: 12, color: "#d4d4d4", display: "flex", alignItems: "center", gap: 4 }}>
                        {r.isOfficial && <ShieldCheck size={13} color="#4ade80" />} {r.uploaderName}
                      </div>
                    </td>
                    <td>
                      <span style={{
                        fontSize: 10, fontWeight: 800, textTransform: "uppercase", padding: "3px 9px", borderRadius: 99,
                        color: r.status === "approved" ? "#4ade80" : r.status === "pending" ? "#fbbf24" : "#f87171",
                        background: r.status === "approved" ? "rgba(74,222,128,0.12)" : r.status === "pending" ? "rgba(251,191,36,0.14)" : "rgba(248,113,113,0.12)",
                      }}>
                        {r.status}
                      </span>
                    </td>
                    <td className="adm-num" style={{ fontSize: 11.5, color: "#9a9a9a", whiteSpace: "nowrap" }}>
                      {live > 0 && <span style={{ color: "#4ade80", fontWeight: 800, marginRight: 8 }}>● {live}</span>}
                      <Eye size={11} style={{ verticalAlign: -1 }} /> {r.views || 0} · <Download size={11} style={{ verticalAlign: -1 }} /> {r.downloads || 0}
                    </td>
                    <td>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 3, alignItems: "center" }}>
                        {r.status === "pending" && (
                          <>
                            <button type="button" className="adm-ghost" style={{ padding: "4px 9px", fontSize: 11, color: "#4ade80", borderColor: "rgba(74,222,128,0.35)" }} onClick={() => approve(r)}>
                              <Check size={12} /> Approve
                            </button>
                            <button type="button" className="adm-ghost" style={{ padding: "4px 9px", fontSize: 11, color: "#f87171", borderColor: "rgba(248,113,113,0.35)" }} onClick={() => setRejectDraft({ id: r.id, title: r.title, reason: "" })}>
                              <X size={12} /> Reject
                            </button>
                          </>
                        )}
                        <button type="button" className="adm-icon-btn" title="Toggle featured" onClick={() => toggleFeatured(r)}>
                          <Star size={14} fill={r.featured ? "#fbbf24" : "none"} color={r.featured ? "#fbbf24" : "#8c8c8c"} />
                        </button>
                        {downloadUrl && (
                          <a className="adm-icon-btn" href={downloadUrl} target="_blank" rel="noreferrer" title="Open PDF"><ExternalLink size={14} /></a>
                        )}
                        <button type="button" className="adm-icon-btn" title="Edit" onClick={() => setDraft({ ...r })}><Pencil size={14} /></button>
                        <button type="button" className="adm-icon-btn danger" title="Delete" onClick={() => deleteRes(r)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Modal */}
      {draft && (
        <div className="adm-overlay" onClick={() => setDraft(null)}>
          <div className="adm-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: "#fff" }}>{draft.id ? "Edit Resource PDF" : "Add Official Resource PDF"}</h3>
              <button className="adm-icon-btn" onClick={() => setDraft(null)}><X size={17} /></button>
            </div>
            <div className="adm-modal-body">
              <div className="full">
                <span style={labelStyle}>Title *</span>
                <input style={inputStyle} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Thermodynamics Formula Sheet PDF" />
              </div>
              <div className="full">
                <span style={labelStyle}>PDF / Google Drive / Dropbox URL *</span>
                <input style={inputStyle} value={draft.fileUrl} onChange={(e) => setDraft({ ...draft, fileUrl: e.target.value })} placeholder="https://drive.google.com/file/d/.../view or /resources/file.pdf" />
                {draft.fileUrl && (
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: normalizeResourceUrl(draft.fileUrl).valid ? "#4ade80" : "#f87171" }}>
                    {normalizeResourceUrl(draft.fileUrl).valid ? "✓ Valid embeddable PDF link" : "✕ Invalid URL"}
                  </div>
                )}
              </div>
              <label><span style={labelStyle}>Subject</span><select style={inputStyle} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })}>{RESOURCE_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
              <label><span style={labelStyle}>Category</span><select style={inputStyle} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>{RESOURCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
              <label><span style={labelStyle}>Chapter</span><input style={inputStyle} value={draft.chapter || ""} onChange={(e) => setDraft({ ...draft, chapter: e.target.value })} /></label>
              <label><span style={labelStyle}>Pages</span><input type="number" style={inputStyle} value={draft.pages || ""} onChange={(e) => setDraft({ ...draft, pages: Number(e.target.value) })} /></label>
              <div className="full">
                <span style={labelStyle}>Description</span>
                <textarea rows={2} style={{ ...inputStyle, resize: "vertical" }} value={draft.description || ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
              <div className="full" style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
                  <input type="checkbox" checked={!!draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} />
                  Feature on spotlight shelf
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
                  <input type="checkbox" checked={draft.status === "approved"} onChange={(e) => setDraft({ ...draft, status: e.target.checked ? "approved" : "pending" })} />
                  Approved &amp; visible publicly
                </label>
              </div>
            </div>
            <div className="adm-modal-foot">
              <button className="adm-ghost" onClick={() => setDraft(null)}>Cancel</button>
              <button className="adm-primary" disabled={saving} onClick={handleSave}>{saving ? "Saving…" : "Save Resource"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectDraft && (
        <div className="adm-overlay" onClick={() => setRejectDraft(null)}>
          <div className="adm-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#fff" }}>Reject Submission</h3>
              <button className="adm-icon-btn" onClick={() => setRejectDraft(null)}><X size={17} /></button>
            </div>
            <div className="adm-modal-body" style={{ gridTemplateColumns: "1fr" }}>
              <div style={{ fontSize: 12.5, color: "#9a9a9a" }}>Feedback shown to the student for <strong style={{ color: "#fff" }}>{rejectDraft.title}</strong>:</div>
              <textarea rows={3} style={inputStyle} placeholder="e.g. Google Drive link is private — please enable Anyone with link can view." value={rejectDraft.reason} onChange={(e) => setRejectDraft({ ...rejectDraft, reason: e.target.value })} />
            </div>
            <div className="adm-modal-foot">
              <button className="adm-ghost" onClick={() => setRejectDraft(null)}>Cancel</button>
              <button className="adm-primary" style={{ background: "#f87171", color: "#0b0b0b" }} onClick={confirmReject}>Reject with Note</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
