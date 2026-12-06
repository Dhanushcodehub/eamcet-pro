import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, Target, FileText, Plus, Search, Pencil, Trash2,
  Download, RefreshCw, X, Check, ArrowLeft, Crown, Ban, Phone, Mail,
  Settings, Lock, Database, LogOut, UserPlus, TrendingUp, AlertTriangle,
  Bell, Send,
} from "lucide-react";
import { PAPER_SETS } from "../data/index.js";
import {
  fetchUsers, fetchLeads, saveUserRecord, deleteUserRecord,
  createLead, saveLeadRecord, deleteLeadRecord,
  fetchPaperOverrides, savePaperOverrides, isPaperAvailable,
  verifyAdminCode, setAdminCode, isAdminEmail, exportCsv, isFirebaseConnected,
  LEAD_STATUSES, LEAD_SOURCES, PLANS, ROLES, USER_STATUSES,
  PRO_PRICE, ANNUAL_PRICE, ADMIN_SESSION_KEY,
} from "../lib/adminStore.js";
import {
  fetchNotifications, saveNotifications, newNotification,
  NOTIF_TYPES, NOTIF_AUDIENCES, notifType, notifAudience,
} from "../lib/notificationsStore.js";

// ─── Small UI primitives ───────────────────────────────────────────────────────
const inputStyle = {
  width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #e2e8f0",
  fontSize: 13, fontFamily: "'Plus Jakarta Sans',sans-serif", color: "#0f172a", outline: "none", background: "#fff",
};
const labelStyle = { display: "block", fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.04em" };

function Field({ label, children }) {
  return <label style={{ display: "block" }}><span style={labelStyle}>{label}</span>{children}</label>;
}

function Badge({ children, color = "#2563eb", bg }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 9px", borderRadius: 99,
      fontSize: 10, fontWeight: 800, color, background: bg || `${color}14`, border: `1px solid ${color}33`,
      letterSpacing: "0.03em", textTransform: "uppercase", whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

const statusColor = { New: "#2563eb", Contacted: "#7c3aed", Interested: "#f59e0b", Converted: "#10b981", Lost: "#ef4444" };
const planColor = { free: "#64748b", pro: "#2563eb", annual: "#7c3aed" };

function Modal({ title, onClose, children, footer }) {
  return (
    <div className="adm-overlay" onClick={onClose}>
      <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal-head">
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>{title}</h3>
          <button className="adm-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

function Stat({ icon, label, value, note, accent = "#2563eb" }) {
  return (
    <div className="adm-stat" style={{ borderColor: `${accent}22` }}>
      <div className="adm-stat-icon" style={{ background: `${accent}14`, color: accent }}>{icon}</div>
      <div className="adm-stat-value" style={{ color: accent }}>{value}</div>
      <div className="adm-stat-label">{label}</div>
      {note && <div className="adm-stat-note" style={{ color: accent }}>{note}</div>}
    </div>
  );
}

// ─── Lock screen ───────────────────────────────────────────────────────────────
function AdminGate({ onUnlock }) {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (verifyAdminCode(code)) {
      try { localStorage.setItem(ADMIN_SESSION_KEY, "1"); } catch (_) {}
      onUnlock();
    } else {
      setErr("Incorrect access code.");
    }
  };

  return (
    <div className="adm-page adm-gate-wrap">
      <form className="adm-gate" onSubmit={submit}>
        <div className="adm-gate-icon"><Lock size={24} /></div>
        <h1 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 700, color: "#0f172a" }}>Admin Access</h1>
        <p style={{ margin: "0 0 20px", fontSize: 13, color: "#64748b" }}>Enter the admin access code to manage users, leads and papers.</p>
        <input
          type="password" value={code} autoFocus autoComplete="off"
          onChange={(e) => { setCode(e.target.value); setErr(""); }}
          placeholder="Access code" style={{ ...inputStyle, textAlign: "center", letterSpacing: "0.2em", marginBottom: 10 }}
        />
        {err && <p style={{ color: "#ef4444", fontSize: 12, margin: "0 0 12px", fontWeight: 600 }}>{err}</p>}
        <button type="submit" className="adm-primary" style={{ width: "100%" }}>Unlock</button>
        <button type="button" className="adm-link" onClick={() => navigate("/")}>Back to site</button>
      </form>
    </div>
  );
}

// ─── Admin page ────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(() => {
    try { return localStorage.getItem(ADMIN_SESSION_KEY) === "1"; } catch (_) { return false; }
  });
  const [tab, setTab] = useState("overview");
  const [toast, setToast] = useState("");
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [paperOverrides, setPaperOverrides] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [leadDraft, setLeadDraft] = useState(null);
  const [userDraft, setUserDraft] = useState(null);
  const [leadQuery, setLeadQuery] = useState("");
  const [leadFilter, setLeadFilter] = useState("All");
  const [userQuery, setUserQuery] = useState("");
  const [userFilter, setUserFilter] = useState("All");
  const [settingsCode, setSettingsCode] = useState("");
  const [notifs, setNotifs] = useState([]);
  const [notifDraft, setNotifDraft] = useState(null);

  const connected = isFirebaseConnected();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Signed-in admins (VITE_ADMIN_EMAILS) skip the code screen.
  useEffect(() => {
    const email = window._firebaseAuth?.currentUser?.email;
    if (isAdminEmail(email)) setUnlocked(true);
  }, []);

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setRefreshing(true);
    setLoadError("");
    try {
      const [u, l, o, n] = await Promise.all([fetchUsers(), fetchLeads(), fetchPaperOverrides(), fetchNotifications()]);
      setUsers(u);
      setLeads(l);
      setPaperOverrides(o || {});
      setNotifs(Array.isArray(n) ? n : []);
    } catch (e) {
      console.error("[Admin] Failed to load data:", e);
      setLoadError(e?.message || "Could not load data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (unlocked) loadAll();
  }, [unlocked, loadAll]);

  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const newLeads = leads.filter((l) => l.status === "New").length;
    const converted = leads.filter((l) => l.status === "Converted").length;
    const proUsers = users.filter((u) => u.plan !== "free").length;
    const revenue = users.reduce((sum, u) => {
      if (u.plan === "pro") return sum + PRO_PRICE;
      if (u.plan === "annual") return sum + ANNUAL_PRICE;
      return sum;
    }, 0);
    return {
      users: users.length,
      proUsers,
      leads: leads.length,
      newLeads,
      converted,
      conversion: leads.length ? Math.round((converted / leads.length) * 100) : 0,
      revenue,
      papersLive: PAPER_SETS.filter((p) => isPaperAvailable(p, paperOverrides)).length,
    };
  }, [users, leads, paperOverrides]);

  // ── Leads ────────────────────────────────────────────────────────────────────
  const filteredLeads = useMemo(() => {
    const q = leadQuery.trim().toLowerCase();
    return leads
      .filter((l) => (leadFilter === "All" ? true : l.status === leadFilter))
      .filter((l) => !q || [l.name, l.email, l.phone, l.city, l.notes].join(" ").toLowerCase().includes(q))
      .sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0));
  }, [leads, leadQuery, leadFilter]);

  const saveLead = async () => {
    const d = leadDraft;
    if (!d.name?.trim()) { setToast("Lead name is required"); return; }
    try {
      if (d.id) {
        const patch = {
          name: d.name, email: d.email, phone: d.phone, city: d.city, examYear: d.examYear,
          source: d.source, status: d.status, notes: d.notes, followUp: d.followUp || "",
        };
        await saveLeadRecord(d.id, patch);
        setLeads((prev) => prev.map((l) => (l.id === d.id ? { ...l, ...patch } : l)));
        setToast("Lead updated");
      } else {
        const created = await createLead(d);
        setLeads((prev) => [created, ...prev]);
        setToast("Lead added");
      }
      setLeadDraft(null);
    } catch (e) {
      console.error("[Admin] Save lead failed:", e);
      setToast("Could not save lead");
    }
  };

  const removeLead = async (lead) => {
    if (!window.confirm(`Delete lead "${lead.name}"?`)) return;
    try {
      await deleteLeadRecord(lead.id);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setToast("Lead deleted");
    } catch (e) {
      setToast("Could not delete lead");
    }
  };

  const setLeadStatus = async (lead, status) => {
    try {
      await saveLeadRecord(lead.id, { status });
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status } : l)));
      setToast(`Marked ${status.toLowerCase()}`);
    } catch (e) {
      setToast("Could not update lead");
    }
  };

  // ── Users ────────────────────────────────────────────────────────────────────
  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users
      .filter((u) => (userFilter === "All" ? true : u.plan === userFilter))
      .filter((u) => !q || [u.name, u.email, u.referredBy].join(" ").toLowerCase().includes(q));
  }, [users, userQuery, userFilter]);

  const saveUser = async () => {
    const d = userDraft;
    if (!d.name?.trim() || !d.email?.trim()) { setToast("Name and email are required"); return; }
    const patch = { name: d.name, email: d.email, plan: d.plan, role: d.role, status: d.status };
    try {
      await saveUserRecord(d.id, patch);
      setUsers((prev) => prev.map((u) => (u.id === d.id ? { ...u, ...patch } : u)));
      setUserDraft(null);
      setToast("User updated");
    } catch (e) {
      console.error("[Admin] Save user failed:", e);
      setToast("Could not save user");
    }
  };

  const removeUser = async (user) => {
    if (!window.confirm(`Delete user "${user.name}"? This removes their profile and leaderboard entry.`)) return;
    try {
      await deleteUserRecord(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setToast("User deleted");
    } catch (e) {
      setToast("Could not delete user");
    }
  };

  const toggleSuspend = async (user) => {
    const status = user.status === "suspended" ? "active" : "suspended";
    try {
      await saveUserRecord(user.id, { status });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, status } : u)));
      setToast(status === "suspended" ? "User suspended" : "User reactivated");
    } catch (e) {
      setToast("Could not update user");
    }
  };

  const exportLeads = () => exportCsv(
    "eamcet-leads.csv",
    ["Name", "Email", "Phone", "City", "Exam Year", "Source", "Status", "Follow Up", "Notes", "Created"],
    filteredLeads.map((l) => [l.name, l.email, l.phone, l.city, l.examYear, l.source, l.status, l.followUp, l.notes, l.createdAt]),
  );

  const exportUsers = () => exportCsv(
    "eamcet-users.csv",
    ["Name", "Email", "Plan", "Role", "Status", "Papers", "Referred By", "Joined"],
    filteredUsers.map((u) => [u.name, u.email, u.plan, u.role, u.status, u.papers, u.referredBy, u.joinedAt]),
  );

  const referrals = useMemo(() => {
    const counts = {};
    users.forEach((u) => {
      const code = (u.referredBy || "").trim().toUpperCase();
      if (!code) return;
      counts[code] = (counts[code] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [users]);

  const togglePaper = async (paper) => {
    const live = isPaperAvailable(paper, paperOverrides);
    const next = { ...paperOverrides, [paper.id]: !live };
    setPaperOverrides(next);
    try {
      await savePaperOverrides(next);
      setToast(live ? "Paper hidden" : "Paper is live");
    } catch (e) {
      setToast("Could not save paper setting");
    }
  };

  // ── Notifications ───────────────────────────────────────────────────────────
  const saveNotif = async () => {
    const d = notifDraft;
    if (!d.title?.trim()) { setToast("Title is required"); return; }
    const expiresAt = d.expiresAt
      ? new Date(`${String(d.expiresAt).slice(0, 10)}T23:59:59`).getTime()
      : null;
    const payload = { ...d, title: d.title.trim(), expiresAt };
    let next;
    if (d.id) {
      next = notifs.map((x) => (x.id === d.id ? { ...x, ...payload } : x));
    } else {
      next = [newNotification(payload), ...notifs];
    }
    try {
      const saved = await saveNotifications(next);
      setNotifs(saved);
      setNotifDraft(null);
      setToast(d.id ? "Notification updated" : "Notification saved");
    } catch (e) {
      console.error("[Admin] Save notification failed:", e);
      setToast("Could not save notification");
    }
  };

  const togglePublish = async (n) => {
    const patch = n.published ? { published: false } : { published: true, sentAt: Date.now() };
    const next = notifs.map((x) => (x.id === n.id ? { ...x, ...patch } : x));
    try {
      const saved = await saveNotifications(next);
      setNotifs(saved);
      setToast(patch.published ? "Notification sent to students" : "Moved back to draft");
    } catch (e) {
      setToast("Could not update notification");
    }
  };

  const removeNotif = async (n) => {
    if (!window.confirm(`Delete notification "${n.title}"?`)) return;
    const next = notifs.filter((x) => x.id !== n.id);
    try {
      const saved = await saveNotifications(next);
      setNotifs(saved);
      setToast("Notification deleted");
    } catch (e) {
      setToast("Could not delete notification");
    }
  };

  const sentCount = notifs.filter((n) => n.published).length;

  if (!unlocked) return <AdminGate onUnlock={() => setUnlocked(true)} />;

  const tabs = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={18} /> },
    { id: "leads", label: "Leads", icon: <Target size={18} />, count: leads.length },
    { id: "users", label: "Users", icon: <Users size={18} />, count: users.length },
    { id: "referrals", label: "Referrals", icon: <UserPlus size={18} />, count: referrals.length },
    { id: "papers", label: "Papers", icon: <FileText size={18} />, count: stats.papersLive },
    { id: "notifications", label: "Notifications", icon: <Bell size={18} />, count: sentCount },
    { id: "settings", label: "Settings", icon: <Settings size={18} /> },
  ];

  return (
    <div className="adm-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        .adm-page { min-height: 100vh; background: #f8faff; font-family: 'Plus Jakarta Sans',sans-serif; display: flex; }
        * { box-sizing: border-box; }
        .adm-side { width: 236px; flex-shrink: 0; background: #fff; border-right: 1px solid #e2e8f0; padding: 22px 14px; display: flex; flex-direction: column; gap: 4px; position: sticky; top: 0; height: 100vh; }
        .adm-brand { display: flex; align-items: center; gap: 10px; padding: 0 8px 20px; }
        .adm-brand img { width: 34px; height: 34px; object-fit: contain; }
        .adm-brand b { font-size: 17px; color: #0f172a; letter-spacing: -0.4px; }
        .adm-brand small { display: block; font-size: 9px; font-weight: 700; color: #7c3aed; letter-spacing: 0.12em; text-transform: uppercase; }
        .adm-nav { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px; border: none; background: transparent; color: #64748b; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13px; font-weight: 600; cursor: pointer; text-align: left; transition: all .15s; }
        .adm-nav:hover { background: #f1f5f9; color: #0f172a; }
        .adm-nav.active { background: #2563eb; color: #fff; box-shadow: 0 4px 12px rgba(37,99,235,.22); }
        .adm-nav-count { margin-left: auto; font-size: 10px; background: #eef2f7; color: #64748b; border-radius: 99px; padding: 1px 7px; font-family: 'Space Grotesk',sans-serif; }
        .adm-nav.active .adm-nav-count { background: rgba(255,255,255,.22); color: #fff; }
        .adm-main { flex: 1; min-width: 0; padding: 26px 30px 60px; }
        .adm-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
        .adm-title { margin: 0; font-size: 21px; font-weight: 700; color: #0f172a; letter-spacing: -0.4px; }
        .adm-sub { margin: 4px 0 0; font-size: 12px; color: #64748b; }
        .adm-banner { display: flex; align-items: center; gap: 10px; padding: 11px 14px; border-radius: 11px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; font-size: 12px; font-weight: 600; margin-bottom: 16px; }
        .adm-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
        .adm-stat { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; }
        .adm-stat-icon { width: 32px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; }
        .adm-stat-value { font-family: 'Space Grotesk',sans-serif; font-size: 22px; font-weight: 700; line-height: 1; }
        .adm-stat-label { font-size: 11px; color: #64748b; margin-top: 6px; font-weight: 600; }
        .adm-stat-note { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; margin-top: 4px; opacity: .8; }
        .adm-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; }
        .adm-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px 18px; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; }
        .adm-card-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: #0f172a; }
        .adm-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .adm-primary { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 15px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 12px; font-weight: 700; cursor: pointer; transition: background .15s; }
        .adm-primary:hover { background: #1d4ed8; }
        .adm-primary:disabled { opacity: .6; cursor: not-allowed; }
        .adm-ghost { display: inline-flex; align-items: center; gap: 7px; padding: 8px 13px; border-radius: 10px; border: 1px solid #e2e8f0; background: #fff; color: #475569; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 12px; font-weight: 600; cursor: pointer; }
        .adm-ghost:hover { border-color: #cbd5e1; background: #f8faff; }
        .adm-ghost:disabled { opacity: .6; cursor: not-allowed; }
        .adm-danger { border-color: #fecaca; color: #ef4444; }
        .adm-danger:hover { background: #fef2f2; border-color: #fca5a5; }
        .adm-link { margin-top: 14px; background: none; border: none; color: #64748b; font-size: 12px; font-family: 'Plus Jakarta Sans',sans-serif; cursor: pointer; text-decoration: underline; }
        .adm-icon-btn { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 4px; border-radius: 6px; display: inline-flex; }
        .adm-icon-btn:hover { background: #f1f5f9; color: #0f172a; }
        .adm-icon-btn.danger:hover { background: #fef2f2; color: #ef4444; }
        .adm-search { display: flex; align-items: center; gap: 7px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 11px; background: #fff; }
        .adm-search input { border: none; outline: none; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 12px; color: #0f172a; width: 170px; background: transparent; }
        .adm-select { padding: 8px 10px; border-radius: 10px; border: 1px solid #e2e8f0; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 12px; color: #475569; background: #fff; outline: none; }
        .adm-table { width: 100%; border-collapse: collapse; }
        .adm-table th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #94a3b8; font-weight: 700; padding: 10px 16px; background: #fbfdff; border-bottom: 1px solid #f1f5f9; white-space: nowrap; }
        .adm-table td { padding: 12px 16px; font-size: 12.5px; color: #334155; border-bottom: 1px solid #f6f8fb; vertical-align: middle; }
        .adm-table tr:last-child td { border-bottom: none; }
        .adm-table tbody tr:hover { background: #fbfdff; }
        .adm-avatar { width: 30px; height: 30px; border-radius: 50%; background: #eef2ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; }
        .adm-person { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .adm-person b { display: block; color: #0f172a; font-size: 12.5px; font-weight: 600; }
        .adm-person span { display: block; color: #94a3b8; font-size: 11px; }
        .adm-empty { padding: 34px; text-align: center; color: #94a3b8; font-size: 12.5px; }
        .adm-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: flex; align-items: center; justify-content: center; padding: 18px; z-index: 999; }
        .adm-modal { background: #fff; border-radius: 16px; width: 100%; max-width: 520px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 30px 60px rgba(15,23,42,.25); }
        .adm-modal-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; }
        .adm-modal-body { padding: 18px 20px; overflow-y: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
        .adm-modal-body .full { grid-column: 1 / -1; }
        .adm-modal-foot { display: flex; justify-content: flex-end; gap: 9px; padding: 14px 20px; border-top: 1px solid #f1f5f9; }
        .adm-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #0f172a; color: #fff; padding: 11px 20px; border-radius: 10px; font-size: 12.5px; font-weight: 600; z-index: 1000; box-shadow: 0 12px 30px rgba(15,23,42,.3); }
        .adm-gate-wrap { align-items: center; justify-content: center; }
        .adm-gate { background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 34px 30px; width: 100%; max-width: 380px; text-align: center; box-shadow: 0 20px 50px rgba(15,23,42,.08); }
        .adm-gate-icon { width: 52px; height: 52px; border-radius: 14px; background: #eef2ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; }
        .adm-bars { display: flex; flex-direction: column; gap: 11px; padding: 18px; }
        .adm-bar-row { display: flex; align-items: center; gap: 12px; font-size: 12px; color: #475569; }
        .adm-bar-label { width: 88px; flex-shrink: 0; font-weight: 600; }
        .adm-bar-track { flex: 1; height: 8px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
        .adm-bar-fill { height: 100%; border-radius: 99px; }
        .adm-bar-count { width: 32px; text-align: right; font-family: 'Space Grotesk',sans-serif; font-weight: 700; color: #0f172a; }
        .adm-spinner { width: 30px; height: 30px; border: 3px solid rgba(37,99,235,.15); border-top-color: #2563eb; border-radius: 50%; animation: spin .9s linear infinite; margin: 40px auto; }
        @media (max-width: 900px) {
          .adm-page { flex-direction: column; }
          .adm-side { width: 100%; height: auto; position: relative; flex-direction: row; overflow-x: auto; align-items: center; padding: 12px; }
          .adm-brand { padding: 0 12px 0 0; }
          .adm-brand div { display: none; }
          .adm-nav span.adm-nav-text { display: none; }
          .adm-nav-count { display: none; }
          .adm-main { padding: 18px 14px 50px; }
          .adm-grid { grid-template-columns: repeat(2, 1fr); }
          .adm-table .adm-col-opt { display: none; }
          .adm-modal-body { grid-template-columns: 1fr; }
          .adm-overview-cols { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Sidebar */}
      <aside className="adm-side">
        <div className="adm-brand">
          <img src="/favicon.png" alt="" />
          <div>
            <b>EAMCET Pro</b>
            <small>Admin Console</small>
          </div>
        </div>
        {tabs.map((t) => (
          <button key={t.id} className={`adm-nav ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            {t.icon}
            <span className="adm-nav-text">{t.label}</span>
            {t.count !== undefined && <span className="adm-nav-count">{t.count}</span>}
          </button>
        ))}
        <div style={{ height: 1, background: "#f1f5f9", margin: "10px 4px" }} />
        <button className="adm-nav" onClick={() => navigate("/dashboard")}><ArrowLeft size={18} /><span className="adm-nav-text">Back to app</span></button>
        <button className="adm-nav" onClick={() => { try { localStorage.removeItem(ADMIN_SESSION_KEY); } catch (_) {} setUnlocked(false); }}>
          <LogOut size={18} /><span className="adm-nav-text">Lock console</span>
        </button>
      </aside>

      {/* Main */}
      <main className="adm-main">
        {!connected && (
          <div className="adm-banner">
            <AlertTriangle size={15} />
            <span>Local mode: Firestore is not connected, so this console shows data stored in this browser. Add the <code>VITE_FIREBASE_*</code> keys to <code>.env</code> to see live accounts across devices.</span>
          </div>
        )}
        {loadError && (
          <div className="adm-banner" style={{ background: "#fef2f2", borderColor: "#fecaca", color: "#b91c1c" }}>
            <AlertTriangle size={15} /><span>Could not load data: {loadError}</span>
          </div>
        )}

        {loading ? (
          <div className="adm-spinner" />
        ) : (
          <>
            {tab === "overview" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Overview</h1>
                    <p className="adm-sub">Live figures from your users and leads.</p>
                  </div>
                  <div className="adm-toolbar">
                    <button className="adm-ghost" onClick={() => loadAll({ silent: true })} disabled={refreshing}>
                      <RefreshCw size={14} style={refreshing ? { animation: "spin 1s linear infinite" } : undefined} /> Refresh
                    </button>
                    <button className="adm-primary" onClick={() => setLeadDraft({ name: "", email: "", phone: "", city: "", examYear: "2026", source: "Website", status: "New", notes: "", followUp: "" })}>
                      <Plus size={15} /> Add lead
                    </button>
                  </div>
                </div>

                <div className="adm-grid" style={{ marginBottom: 16 }}>
                  <Stat icon={<Users size={16} />} label="Registered users" value={stats.users} accent="#2563eb" note={`${stats.proUsers} paid`} />
                  <Stat icon={<Target size={16} />} label="Total leads" value={stats.leads} accent="#7c3aed" note={`${stats.newLeads} new`} />
                  <Stat icon={<TrendingUp size={16} />} label="Lead conversion" value={`${stats.conversion}%`} accent="#10b981" note={`${stats.converted} converted`} />
                  <Stat icon={<Crown size={16} />} label="Est. revenue" value={`₹${stats.revenue.toLocaleString("en-IN")}`} accent="#f59e0b" note="active plans" />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, alignItems: "start" }} className="adm-overview-cols">
                  <div className="adm-card">
                    <div className="adm-card-head">
                      <h3>Latest leads</h3>
                      <button className="adm-ghost" onClick={() => setTab("leads")}>View all <ArrowLeft size={13} style={{ transform: "rotate(180deg)" }} /></button>
                    </div>
                    {leads.length === 0 ? (
                      <div className="adm-empty">No leads yet. Leads submitted from the website appear here.</div>
                    ) : (
                      <table className="adm-table">
                        <tbody>
                          {leads.slice(0, 6).map((l) => (
                            <tr key={l.id}>
                              <td>
                                <div className="adm-person">
                                  <div className="adm-avatar">{l.name?.[0]?.toUpperCase() || "?"}</div>
                                  <div><b>{l.name}</b><span>{l.email || l.phone || "—"}</span></div>
                                </div>
                              </td>
                              <td><Badge color={statusColor[l.status] || "#64748b"}>{l.status}</Badge></td>
                              <td className="adm-col-opt" style={{ color: "#94a3b8", fontSize: 11 }}>{l.source}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  <div className="adm-card">
                    <div className="adm-card-head"><h3>Lead pipeline</h3></div>
                    <div className="adm-bars">
                      {LEAD_STATUSES.map((s) => {
                        const n = leads.filter((l) => l.status === s).length;
                        const pct = leads.length ? Math.round((n / leads.length) * 100) : 0;
                        return (
                          <div className="adm-bar-row" key={s}>
                            <span className="adm-bar-label">{s}</span>
                            <span className="adm-bar-track"><span className="adm-bar-fill" style={{ width: `${pct}%`, background: statusColor[s] }} /></span>
                            <span className="adm-bar-count">{n}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ borderTop: "1px solid #f1f5f9", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Papers live</span>
                      <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{stats.papersLive} / {PAPER_SETS.length}</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "leads" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Leads</h1>
                    <p className="adm-sub">{leads.length} total · {stats.newLeads} waiting for first contact</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#94a3b8" /><input placeholder="Search leads…" value={leadQuery} onChange={(e) => setLeadQuery(e.target.value)} /></div>
                    <select className="adm-select" value={leadFilter} onChange={(e) => setLeadFilter(e.target.value)}>
                      <option value="All">All statuses</option>
                      {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button className="adm-ghost" onClick={exportLeads}><Download size={14} /> CSV</button>
                    <button className="adm-primary" onClick={() => setLeadDraft({ name: "", email: "", phone: "", city: "", examYear: "2026", source: "Website", status: "New", notes: "", followUp: "" })}>
                      <Plus size={15} /> Add lead
                    </button>
                  </div>
                </div>

                <div className="adm-card">
                  {filteredLeads.length === 0 ? (
                    <div className="adm-empty">
                      {leads.length === 0
                        ? "No leads yet. When a visitor submits the guidance form on the website, the lead shows up here."
                        : "No leads match this filter."}
                    </div>
                  ) : (
                    <table className="adm-table">
                      <thead>
                        <tr><th>Lead</th><th>Contact</th><th className="adm-col-opt">Source</th><th>Status</th><th className="adm-col-opt">Follow up</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                      </thead>
                      <tbody>
                        {filteredLeads.map((l) => (
                          <tr key={l.id}>
                            <td>
                              <div className="adm-person">
                                <div className="adm-avatar">{l.name?.[0]?.toUpperCase() || "?"}</div>
                                <div><b>{l.name}</b><span>{l.city || "—"} · {l.examYear || "—"}</span></div>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11.5 }}>
                                {l.email && <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Mail size={11} color="#94a3b8" />{l.email}</span>}
                                {l.phone && <span style={{ display: "flex", alignItems: "center", gap: 5, color: "#64748b" }}><Phone size={11} color="#94a3b8" />{l.phone}</span>}
                              </div>
                            </td>
                            <td className="adm-col-opt">{l.source ? <Badge color="#64748b">{l.source}</Badge> : "—"}</td>
                            <td><Badge color={statusColor[l.status] || "#64748b"}>{l.status}</Badge></td>
                            <td className="adm-col-opt" style={{ fontSize: 11.5, color: l.followUp && l.followUp <= todayStr ? "#ef4444" : "#64748b", fontWeight: l.followUp && l.followUp <= todayStr ? 700 : 400 }}>
                              {l.followUp || "—"}
                            </td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
                                {l.status !== "Converted" && (
                                  <button className="adm-icon-btn" title="Mark converted" onClick={() => setLeadStatus(l, "Converted")}><Check size={15} /></button>
                                )}
                                <button className="adm-icon-btn" title="Edit lead" onClick={() => setLeadDraft({ ...l })}><Pencil size={15} /></button>
                                <button className="adm-icon-btn danger" title="Delete lead" onClick={() => removeLead(l)}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            {tab === "users" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Users</h1>
                    <p className="adm-sub">{users.length} accounts · {stats.proUsers} on a paid plan</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#94a3b8" /><input placeholder="Search users…" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} /></div>
                    <select className="adm-select" value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
                      <option value="All">All plans</option>
                      {PLANS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                    </select>
                    <button className="adm-ghost" onClick={() => loadAll({ silent: true })} disabled={refreshing}>
                      <RefreshCw size={14} style={refreshing ? { animation: "spin 1s linear infinite" } : undefined} /> Refresh
                    </button>
                    <button className="adm-ghost" onClick={exportUsers}><Download size={14} /> CSV</button>
                  </div>
                </div>

                <div className="adm-card">
                  {filteredUsers.length === 0 ? (
                    <div className="adm-empty">
                      {users.length === 0
                        ? "No accounts yet. Users appear here as soon as they sign up."
                        : "No users match this filter."}
                    </div>
                  ) : (
                    <table className="adm-table">
                      <thead>
                        <tr><th>User</th><th>Plan</th><th className="adm-col-opt">Role</th><th>Status</th><th className="adm-col-opt">Papers</th><th className="adm-col-opt">Joined</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u) => (
                          <tr key={u.id}>
                            <td>
                              <div className="adm-person">
                                <div className="adm-avatar">{u.name?.[0]?.toUpperCase() || "?"}</div>
                                <div><b>{u.name}</b><span>{u.email || u.id}</span></div>
                              </div>
                            </td>
                            <td><Badge color={planColor[u.plan] || "#64748b"}>{u.plan}</Badge></td>
                            <td className="adm-col-opt" style={{ fontSize: 11.5, color: "#64748b", textTransform: "capitalize" }}>{u.role}</td>
                            <td><Badge color={u.status === "active" ? "#10b981" : "#ef4444"}>{u.status}</Badge></td>
                            <td className="adm-col-opt" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 12 }}>{u.papers}</td>
                            <td className="adm-col-opt" style={{ fontSize: 11.5, color: "#64748b" }}>{u.joinedAt || "—"}</td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
                                <button className="adm-icon-btn" title={u.status === "suspended" ? "Reactivate" : "Suspend"} onClick={() => toggleSuspend(u)}><Ban size={15} /></button>
                                <button className="adm-icon-btn" title="Edit user" onClick={() => setUserDraft({ ...u })}><Pencil size={15} /></button>
                                <button className="adm-icon-btn danger" title="Delete user" onClick={() => removeUser(u)}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            {tab === "referrals" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Referrals</h1>
                    <p className="adm-sub">{referrals.reduce((n, r) => n + r[1], 0)} referred signups across {referrals.length} codes</p>
                  </div>
                  <button className="adm-ghost" onClick={() => loadAll({ silent: true })} disabled={refreshing}>
                    <RefreshCw size={14} style={refreshing ? { animation: "spin 1s linear infinite" } : undefined} /> Refresh
                  </button>
                </div>
                <div className="adm-card">
                  {referrals.length === 0 ? (
                    <div className="adm-empty">No referrals recorded yet.</div>
                  ) : (
                    <table className="adm-table">
                      <thead><tr><th>Referral code</th><th>Signups</th><th>Reward</th><th>Users</th></tr></thead>
                      <tbody>
                        {referrals.map(([code, count]) => (
                          <tr key={code}>
                            <td style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 12, color: "#0f172a" }}>{code}</td>
                            <td style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 12 }}>{count}</td>
                            <td><Badge color={count >= 5 ? "#10b981" : count >= 3 ? "#f59e0b" : "#2563eb"}>{count >= 5 ? "3 months" : count >= 3 ? "1 month" : "1 week"}</Badge></td>
                            <td style={{ fontSize: 11.5, color: "#64748b" }}>
                              {users.filter((u) => (u.referredBy || "").toUpperCase() === code).map((u) => u.name).join(", ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            {tab === "papers" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Papers</h1>
                    <p className="adm-sub">{stats.papersLive} of {PAPER_SETS.length} papers visible to students</p>
                  </div>
                  <button className="adm-ghost" onClick={() => loadAll({ silent: true })} disabled={refreshing}>
                    <RefreshCw size={14} style={refreshing ? { animation: "spin 1s linear infinite" } : undefined} /> Refresh
                  </button>
                </div>
                <div className="adm-card">
                  <table className="adm-table">
                    <thead><tr><th>Paper</th><th>Year</th><th className="adm-col-opt">Shift</th><th className="adm-col-opt">Questions</th><th style={{ textAlign: "right" }}>Live</th></tr></thead>
                    <tbody>
                      {PAPER_SETS.map((p) => {
                        const live = isPaperAvailable(p, paperOverrides);
                        return (
                          <tr key={p.id}>
                            <td style={{ color: "#0f172a", fontWeight: 600 }}>{p.label}</td>
                            <td>{p.year}</td>
                            <td className="adm-col-opt" style={{ color: "#64748b" }}>{p.shift}</td>
                            <td className="adm-col-opt" style={{ fontFamily: "'Space Grotesk',sans-serif" }}>{p.questions}</td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                                <button
                                  onClick={() => togglePaper(p)}
                                  className="adm-ghost"
                                  style={{ padding: "5px 11px", color: live ? "#10b981" : "#94a3b8", borderColor: live ? "#bbf7d0" : "#e2e8f0", background: live ? "#f0fdf4" : "#fff" }}
                                >
                                  {live ? <><Check size={13} /> Live</> : <><Ban size={13} /> Hidden</>}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {tab === "notifications" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Notifications</h1>
                    <p className="adm-sub">{sentCount} sent · {notifs.length} total · delivered in the student app</p>
                  </div>
                  <div className="adm-toolbar">
                    <button className="adm-ghost" onClick={() => loadAll({ silent: true })} disabled={refreshing}>
                      <RefreshCw size={14} style={refreshing ? { animation: "spin 1s linear infinite" } : undefined} /> Refresh
                    </button>
                    <button className="adm-primary" onClick={() => setNotifDraft({ title: "", body: "", type: "info", audience: "all", link: "", expiresAt: "", published: true })}>
                      <Plus size={15} /> New notification
                    </button>
                  </div>
                </div>

                <div className="adm-card">
                  {notifs.length === 0 ? (
                    <div className="adm-empty">No notifications yet. Create one to send an in-app update to students.</div>
                  ) : (
                    <table className="adm-table">
                      <thead>
                        <tr><th>Notification</th><th>Type</th><th className="adm-col-opt">Audience</th><th>Status</th><th className="adm-col-opt">Sent</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                      </thead>
                      <tbody>
                        {notifs.map((n) => (
                          <tr key={n.id}>
                            <td>
                              <div className="adm-person">
                                <div className="adm-avatar" style={{ background: `${notifType(n.type).color}18`, color: notifType(n.type).color }}><Bell size={14} /></div>
                                <div><b>{n.title}</b><span>{n.body ? n.body.slice(0, 54) : "—"}</span></div>
                              </div>
                            </td>
                            <td><Badge color={notifType(n.type).color}>{notifType(n.type).label}</Badge></td>
                            <td className="adm-col-opt" style={{ fontSize: 11.5, color: "#64748b" }}>{notifAudience(n.audience).label}</td>
                            <td>
                              {n.published && n.expiresAt && n.expiresAt <= Date.now()
                                ? <Badge color="#f59e0b">Expired</Badge>
                                : <Badge color={n.published ? "#10b981" : "#94a3b8"}>{n.published ? "Sent" : "Draft"}</Badge>}
                            </td>
                            <td className="adm-col-opt" style={{ fontSize: 11.5, color: "#64748b" }}>{n.sentAt ? new Date(n.sentAt).toLocaleDateString() : "—"}</td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
                                <button className="adm-icon-btn" title={n.published ? "Unpublish" : "Send to students"} onClick={() => togglePublish(n)}>
                                  {n.published ? <Ban size={15} /> : <Send size={15} />}
                                </button>
                                <button className="adm-icon-btn" title="Edit" onClick={() => setNotifDraft({ ...n, expiresAt: n.expiresAt ? new Date(n.expiresAt).toISOString().slice(0, 10) : "" })}><Pencil size={15} /></button>
                                <button className="adm-icon-btn danger" title="Delete" onClick={() => removeNotif(n)}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            {tab === "settings" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Settings</h1>
                    <p className="adm-sub">Console access and data export.</p>
                  </div>
                </div>
                <div style={{ display: "grid", gap: 16, maxWidth: 620 }}>
                  <div className="adm-card">
                    <div className="adm-card-head"><h3><Lock size={13} style={{ verticalAlign: -2 }} /> Admin access code</h3></div>
                    <div style={{ padding: 18, display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <Field label="New access code">
                          <input style={inputStyle} value={settingsCode} onChange={(e) => setSettingsCode(e.target.value)} placeholder="At least 6 characters" />
                        </Field>
                      </div>
                      <button
                        className="adm-primary"
                        onClick={() => {
                          if (settingsCode.trim().length < 6) { setToast("Use at least 6 characters"); return; }
                          setAdminCode(settingsCode.trim());
                          setSettingsCode("");
                          setToast("Access code updated");
                        }}
                      >
                        Update
                      </button>
                    </div>
                    <p style={{ margin: 0, padding: "0 18px 16px", fontSize: 11.5, color: "#94a3b8" }}>
                      This code is stored in this browser and only screens the console UI. For real protection, set{" "}
                      <code>VITE_ADMIN_EMAILS</code> and lock down Firestore rules.
                    </p>
                  </div>

                  <div className="adm-card">
                    <div className="adm-card-head"><h3><Database size={13} style={{ verticalAlign: -2 }} /> Data</h3></div>
                    <div style={{ padding: 18, display: "flex", gap: 9, flexWrap: "wrap" }}>
                      <button
                        className="adm-ghost"
                        onClick={() => {
                          const blob = new Blob([JSON.stringify({ users, leads, paperOverrides }, null, 2)], { type: "application/json" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url; a.download = "eamcet-admin-backup.json";
                          document.body.appendChild(a); a.click(); a.remove();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        <Download size={14} /> Download backup
                      </button>
                      <button className="adm-ghost" onClick={() => loadAll()} disabled={refreshing}>
                        <RefreshCw size={14} /> Reload from database
                      </button>
                    </div>
                    <p style={{ margin: 0, padding: "0 18px 16px", fontSize: 11.5, color: "#94a3b8" }}>
                      {connected
                        ? "Reading and writing live Firestore data (users, leaderboard, leads, config/papers)."
                        : "Firestore is not connected — reads and writes use this browser's local store."}
                    </p>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* Lead modal */}
      {leadDraft && (
        <Modal
          title={leadDraft.id ? "Edit lead" : "New lead"}
          onClose={() => setLeadDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => setLeadDraft(null)}>Cancel</button>
            <button className="adm-primary" onClick={saveLead}>{leadDraft.id ? "Save changes" : "Add lead"}</button>
          </>}
        >
          <Field label="Full name"><input style={inputStyle} autoFocus value={leadDraft.name} onChange={(e) => setLeadDraft({ ...leadDraft, name: e.target.value })} /></Field>
          <Field label="Phone"><input style={inputStyle} value={leadDraft.phone} onChange={(e) => setLeadDraft({ ...leadDraft, phone: e.target.value })} /></Field>
          <Field label="Email"><input style={inputStyle} value={leadDraft.email} onChange={(e) => setLeadDraft({ ...leadDraft, email: e.target.value })} /></Field>
          <Field label="City"><input style={inputStyle} value={leadDraft.city} onChange={(e) => setLeadDraft({ ...leadDraft, city: e.target.value })} /></Field>
          <Field label="Exam year"><input style={inputStyle} value={leadDraft.examYear} onChange={(e) => setLeadDraft({ ...leadDraft, examYear: e.target.value })} /></Field>
          <Field label="Source">
            <select style={inputStyle} value={leadDraft.source} onChange={(e) => setLeadDraft({ ...leadDraft, source: e.target.value })}>
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select style={inputStyle} value={leadDraft.status} onChange={(e) => setLeadDraft({ ...leadDraft, status: e.target.value })}>
              {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Follow up"><input type="date" style={inputStyle} value={leadDraft.followUp || ""} onChange={(e) => setLeadDraft({ ...leadDraft, followUp: e.target.value })} /></Field>
          <div className="full">
            <Field label="Notes">
              <textarea style={{ ...inputStyle, minHeight: 74, resize: "vertical" }} value={leadDraft.notes} onChange={(e) => setLeadDraft({ ...leadDraft, notes: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

      {/* User modal */}
      {userDraft && (
        <Modal
          title="Edit user"
          onClose={() => setUserDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => setUserDraft(null)}>Cancel</button>
            <button className="adm-primary" onClick={saveUser}>Save changes</button>
          </>}
        >
          <Field label="Full name"><input style={inputStyle} autoFocus value={userDraft.name} onChange={(e) => setUserDraft({ ...userDraft, name: e.target.value })} /></Field>
          <Field label="Email"><input style={inputStyle} value={userDraft.email} onChange={(e) => setUserDraft({ ...userDraft, email: e.target.value })} /></Field>
          <Field label="Plan">
            <select style={inputStyle} value={userDraft.plan} onChange={(e) => setUserDraft({ ...userDraft, plan: e.target.value })}>
              {PLANS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
            </select>
          </Field>
          <Field label="Role">
            <select style={inputStyle} value={userDraft.role} onChange={(e) => setUserDraft({ ...userDraft, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select style={inputStyle} value={userDraft.status} onChange={(e) => setUserDraft({ ...userDraft, status: e.target.value })}>
              {USER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Referred by (code)"><input style={inputStyle} value={userDraft.referredBy || ""} onChange={(e) => setUserDraft({ ...userDraft, referredBy: e.target.value })} /></Field>
          <div className="full" style={{ fontSize: 11, color: "#94a3b8" }}>
            User ID: <code>{userDraft.id}</code>
          </div>
        </Modal>
      )}

      {/* Notification modal */}
      {notifDraft && (
        <Modal
          title={notifDraft.id ? "Edit notification" : "New notification"}
          onClose={() => setNotifDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => setNotifDraft(null)}>Cancel</button>
            <button className="adm-primary" onClick={saveNotif}>{notifDraft.id ? "Save changes" : (notifDraft.published ? "Send notification" : "Save draft")}</button>
          </>}
        >
          <div className="full">
            <Field label="Title">
              <input style={inputStyle} autoFocus value={notifDraft.title} onChange={(e) => setNotifDraft({ ...notifDraft, title: e.target.value })} placeholder="New papers are live" />
            </Field>
          </div>
          <div className="full">
            <Field label="Message">
              <textarea style={{ ...inputStyle, minHeight: 84, resize: "vertical" }} value={notifDraft.body} onChange={(e) => setNotifDraft({ ...notifDraft, body: e.target.value })} placeholder="Tell students what's new…" />
            </Field>
          </div>
          <Field label="Type">
            <select style={inputStyle} value={notifDraft.type} onChange={(e) => setNotifDraft({ ...notifDraft, type: e.target.value })}>
              {NOTIF_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Audience">
            <select style={inputStyle} value={notifDraft.audience} onChange={(e) => setNotifDraft({ ...notifDraft, audience: e.target.value })}>
              {NOTIF_AUDIENCES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </Field>
          <Field label="Link (optional)">
            <input style={inputStyle} value={notifDraft.link} onChange={(e) => setNotifDraft({ ...notifDraft, link: e.target.value })} placeholder="/papers" />
          </Field>
          <Field label="Expires (optional)">
            <input type="date" style={inputStyle} value={notifDraft.expiresAt || ""} onChange={(e) => setNotifDraft({ ...notifDraft, expiresAt: e.target.value })} />
          </Field>
          <div className="full" style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <input id="notif-published" type="checkbox" checked={!!notifDraft.published} onChange={(e) => setNotifDraft({ ...notifDraft, published: e.target.checked })} />
            <label htmlFor="notif-published" style={{ fontSize: 12, fontWeight: 600, color: "#475569" }}>
              Publish now (visible to students immediately)
            </label>
          </div>
        </Modal>
      )}

      {toast && <div className="adm-toast">{toast}</div>}
    </div>
  );
}
