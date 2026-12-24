import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  getIdTokenResult,
  onAuthStateChanged,
  signOut,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  LayoutDashboard, Users, Target, FileText, Plus, Search, Pencil, Trash2,
  Download, RefreshCw, X, Check, ArrowLeft, Crown, Ban, Phone, Mail,
  Settings, Lock, Database, LogOut, UserPlus, TrendingUp, AlertTriangle,
  Bell, Send, PlaySquare, ExternalLink, MessageSquare, Tag, CreditCard,
  Layers, Eye, EyeOff, FileJson, Zap, ShieldCheck, Megaphone, BookOpen, Star,
} from "lucide-react";
import { PAPER_SETS, QUESTION_BANK } from "../data/index.js";
import {
  fetchUsers, fetchLeads, saveUserRecord, deleteUserRecord,
  createLead, saveLeadRecord, deleteLeadRecord,
  fetchPaperOverrides, savePaperOverrides, isPaperAvailable,
  exportCsv, isFirebaseConnected,
  LEAD_STATUSES, LEAD_SOURCES, PLANS, ROLES, USER_STATUSES,
  PRO_PRICE, ANNUAL_PRICE,
} from "../lib/adminStore.js";
import {
  fetchNotifications, saveNotifications, newNotification,
  NOTIF_TYPES, NOTIF_AUDIENCES, notifType, notifAudience,
} from "../lib/notificationsStore.js";
import {
  fetchVideoCatalog, saveVideoCatalog, emptyVideoCatalog, buildDefaultCatalog,
  parseYouTubeUrl, VIDEO_TAGS, SUBJECT_META,
} from "../lib/videoStore.js";
import {
  fetchCustomPapers, saveCustomPaper, deleteCustomPaper,
  fetchPaperQuestions, mergePapers, exportPaperJson,
} from "../lib/papersStore.js";
import {
  fetchContacts, saveContactMessage, deleteContactMessage,
  fetchSiteSettings, saveSiteSettings, DEFAULT_SITE_SETTINGS,
  fetchPaymentLogs, fetchCustomFlashcards, CONTACT_STATUSES,
} from "../lib/siteStore.js";
import PaperEditorModal from "../components/admin/PaperEditorModal.jsx";
import FlashcardsManager from "../components/admin/FlashcardsManager.jsx";
import ResourcesManager from "../components/admin/ResourcesManager.jsx";
import FeedbackAdminTab from "../components/admin/FeedbackAdminTab.jsx";
import { fetchAllResources, subscribeActiveReaders } from "../lib/resourcesStore.js";
import { fetchFeedback } from "../lib/feedbackStore.js";

// ─── Small UI primitives ───────────────────────────────────────────────────────
const inputStyle = {
  width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #2b2b2b",
  fontSize: 13, fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#f4f4f4",
  outline: "none", background: "#0f0f0f", boxSizing: "border-box",
};
const labelStyle = {
  display: "block", fontSize: 10.5, fontWeight: 700, color: "#8c8c8c",
  marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em",
};

function Field({ label, children }) {
  return <label style={{ display: "block" }}><span style={labelStyle}>{label}</span>{children}</label>;
}

function Badge({ children, color = "#c8f751", bg }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 9px", borderRadius: 99,
      fontSize: 10, fontWeight: 800, color, background: bg || `${color}18`, border: `1px solid ${color}38`,
      letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

const statusColor = { New: "#7dd3fc", Contacted: "#a78bfa", Interested: "#fbbf24", Converted: "#4ade80", Lost: "#f87171" };
const contactColor = { Open: "#fbbf24", "In Progress": "#7dd3fc", Resolved: "#4ade80", Spam: "#f87171" };
const planColor = { free: "#8c8c8c", pro: "#c8f751", annual: "#7dd3fc" };

function Modal({ title, onClose, children, footer, maxWidth = 560 }) {
  return (
    <div className="adm-overlay" onClick={onClose}>
      <div className="adm-modal" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal-head">
          <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: "#fff" }}>{title}</h3>
          <button className="adm-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

function Stat({ icon, label, value, note, accent = "#c8f751" }) {
  return (
    <div className="adm-stat" style={{ borderColor: `${accent}28` }}>
      <div className="adm-stat-icon" style={{ background: `${accent}18`, color: accent }}>{icon}</div>
      <div className="adm-stat-value" style={{ color: accent }}>{value}</div>
      <div className="adm-stat-label">{label}</div>
      {note && <div className="adm-stat-note" style={{ color: "#8c8c8c" }}>{note}</div>}
    </div>
  );
}

// ─── Secure Firebase Admin Gate (No hardcoded passwords!) ────────────────────
function AdminGate({ message, checking, currentUser }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("dhanushmathe@gmail.com");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErr("");
    if (!email.trim() || !password) {
      setErr("Enter your admin email and password.");
      return;
    }
    const auth = window._firebaseAuth;
    if (!auth) {
      setErr("Firebase Authentication is not configured.");
      return;
    }
    setSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const token = await getIdTokenResult(cred.user, true);
      if (token.claims.admin !== true) {
        setErr("Signed in, but this account does not yet have the Firebase admin: true claim. Run scripts/set-admin-claim.mjs locally to grant access.");
      }
    } catch (error) {
      const code = error?.code || "";
      if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        setErr("Invalid email or password. Make sure this Firebase Auth account exists.");
      } else if (code === "auth/too-many-requests") {
        setErr("Too many attempts. Please wait a minute and try again.");
      } else {
        setErr(error?.message || "Could not sign in.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="adm-page adm-gate-wrap">
      <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
        .adm-gate-wrap { min-height: 100vh; width: 100%; background: #0a0a0a; color: #f4f4f4; font-family: 'Plus Jakarta Sans', sans-serif; display: flex; align-items: center; justify-content: center; padding: 20px; position: relative; overflow: hidden; }
        .adm-gate-card { background: #141414; border: 1px solid #262626; border-radius: 22px; padding: 34px 28px; width: 100%; max-width: 410px; box-shadow: 0 30px 70px rgba(0,0,0,0.6); position: relative; z-index: 2; }
        .adm-gate-input { width: 100%; padding: 11px 13px; border-radius: 11px; border: 1px solid #2b2b2b; background: #0c0c0c; color: #f4f4f4; font-size: 13.5px; font-family: inherit; outline: none; box-sizing: border-box; }
        .adm-gate-input:focus { border-color: #c8f751; }
      `}</style>
      <div style={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(200,247,81,0.12), transparent 70%)", top: -150, right: -120, pointerEvents: "none" }} />

      <div className="adm-gate-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 9, marginBottom: 18 }}>
          <img src="/logo-white.png" alt="EAMCET Pro" style={{ height: 26, width: "auto", display: "block" }} />
          <span style={{ fontFamily: "'Anton', sans-serif", fontSize: 26, fontWeight: 400, lineHeight: 1, letterSpacing: "0.03em", color: "#fff" }}>
            EAMCET<span style={{ color: "#c8f751" }}>PRO</span>
          </span>
        </div>

        <div style={{ width: 46, height: 46, borderRadius: 14, background: "rgba(200,247,81,0.1)", border: "1px solid rgba(200,247,81,0.28)", color: "#c8f751", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
          <ShieldCheck size={22} />
        </div>

        <h1 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 800, textAlign: "center", color: "#fff" }}>Admin Command Console</h1>
        <p style={{ margin: "0 0 20px", fontSize: 12.5, color: "#8c8c8c", textAlign: "center", lineHeight: 1.55 }}>
          {checking ? "Verifying administrator session…" : (message || "Protected by Firebase Authentication & admin custom claims.")}
        </p>

        {!checking && (
          <form onSubmit={handleLogin} style={{ display: "grid", gap: 12 }}>
            <label>
              <span style={labelStyle}>Admin Email</span>
              <input
                className="adm-gate-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="admin@eamcetpro.tech"
              />
            </label>
            <label>
              <span style={labelStyle}>Password</span>
              <div style={{ position: "relative" }}>
                <input
                  className="adm-gate-input"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#8c8c8c", cursor: "pointer", padding: 4, display: "flex" }}
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {err && (
              <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.35)", color: "#fca5a5", borderRadius: 10, padding: "9px 11px", fontSize: 12, lineHeight: 1.5 }}>
                {err}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                width: "100%", padding: "12px", borderRadius: 11, border: "none", background: "#c8f751",
                color: "#0b0b0b", fontFamily: "inherit", fontSize: 13.5, fontWeight: 800, cursor: submitting ? "wait" : "pointer",
                marginTop: 4, opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? "Signing in…" : "Sign in to Admin Portal"}
            </button>

            {currentUser && (
              <button
                type="button"
                onClick={() => signOut(window._firebaseAuth).catch(() => {})}
                style={{ background: "none", border: "1px solid #2b2b2b", borderRadius: 10, color: "#a3a3a3", fontSize: 12, fontWeight: 600, padding: "8px", cursor: "pointer", fontFamily: "inherit" }}
              >
                Sign out ({currentUser.email})
              </button>
            )}
          </form>
        )}

        <div style={{ textAlign: "center", marginTop: 16 }}>
          <button
            type="button"
            onClick={() => navigate("/")}
            style={{ background: "none", border: "none", color: "#6f6f6f", fontSize: 12, cursor: "pointer", textDecoration: "underline", fontFamily: "inherit" }}
          >
            ← Back to website
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Admin Page ──────────────────────────────────────────────────────────
export default function AdminPage() {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [tab, setTab] = useState("overview");
  const [toast, setToast] = useState("");

  // Live data collections
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [paperOverrides, setPaperOverrides] = useState({});
  const [customPapers, setCustomPapers] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [videoCatalog, setVideoCatalog] = useState(emptyVideoCatalog);
  const [customFlashcards, setCustomFlashcards] = useState({});
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [paymentLogs, setPaymentLogs] = useState({ payments: [], orders: [], redemptions: [], referralClaims: [] });
  const [resources, setResources] = useState([]);
  const [readerPresence, setReaderPresence] = useState({ totalOnline: 0, byResource: {} });
  const [collectionHealth, setCollectionHealth] = useState({});
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");

  // Draft modals
  const [leadDraft, setLeadDraft] = useState(null);
  const [userDraft, setUserDraft] = useState(null);
  const [contactDraft, setContactDraft] = useState(null);
  const [notifDraft, setNotifDraft] = useState(null);
  const [chapterDraft, setChapterDraft] = useState(null);
  const [paperEditor, setPaperEditor] = useState(null); // { meta, questions }
  const [couponDraft, setCouponDraft] = useState(null);

  // Filters
  const [leadQuery, setLeadQuery] = useState("");
  const [leadFilter, setLeadFilter] = useState("All");
  const [leadSourceFilter, setLeadSourceFilter] = useState("All");
  const [contactQuery, setContactQuery] = useState("");
  const [contactFilter, setContactFilter] = useState("All");
  const [userQuery, setUserQuery] = useState("");
  const [userFilter, setUserFilter] = useState("All");
  const [userStatusFilter, setUserStatusFilter] = useState("All");
  const [paperQuery, setPaperQuery] = useState("");
  const [paperYearFilter, setPaperYearFilter] = useState("All");
  const [videoSubject, setVideoSubject] = useState("Physics");
  const [videoQuery, setVideoQuery] = useState("");
  const [feedbackItems, setFeedbackItems] = useState([]);

  const connected = isFirebaseConnected();
  const todayStr = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Strict Firebase Auth + Custom Claim check
  useEffect(() => {
    const auth = window._firebaseAuth;
    if (!auth) {
      setAuthChecking(false);
      setAuthError("Firebase authentication is not configured for this deployment.");
      return undefined;
    }
    const checkAdmin = async (user) => {
      setAuthChecking(true);
      setCurrentUser(user || null);
      setUnlocked(false);
      setAuthError("");
      if (!user) {
        setAuthChecking(false);
        setAuthError("Sign in with your administrator account to continue.");
        return;
      }
      try {
        const token = await getIdTokenResult(user, true);
        if (token.claims.admin !== true) {
          setAuthError(`Signed in as ${user.email}, which does not have admin access yet.`);
        } else {
          setUnlocked(true);
        }
      } catch (error) {
        console.error("[Admin] Could not verify admin claim:", error);
        setAuthError("Could not verify administrator access. Please sign in again.");
      } finally {
        setAuthChecking(false);
      }
    };
    const unsubscribe = onAuthStateChanged(auth, checkAdmin);
    return () => unsubscribe();
  }, []);

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setRefreshing(true);
    setLoadError("");
    const health = {};
    const settled = await Promise.allSettled([
      fetchUsers({ throwOnError: true }),
      fetchLeads({ throwOnError: true }),
      fetchContacts({ throwOnError: true }),
      fetchPaperOverrides(),
      fetchCustomPapers(),
      fetchNotifications(),
      fetchVideoCatalog({ throwOnError: true }),
      fetchCustomFlashcards(),
      fetchSiteSettings(),
      fetchPaymentLogs({ throwOnError: true }),
      fetchAllResources({ includePending: true, realOnly: true, throwOnError: true }),
      fetchFeedback(),
    ]);

    const unpack = (idx, key, onOk) => {
      const r = settled[idx];
      if (r.status === "fulfilled") {
        health[key] = { ok: true };
        onOk(r.value);
      } else {
        health[key] = { ok: false, error: r.reason?.code || r.reason?.message || "Failed" };
      }
    };

    unpack(0, "users", (u) => setUsers(Array.isArray(u) ? u : []));
    unpack(1, "leads", (l) => setLeads(Array.isArray(l) ? l : []));
    unpack(2, "contacts", (c) => setContacts(Array.isArray(c) ? c : []));
    unpack(3, "papers", (o) => setPaperOverrides(o || {}));
    unpack(4, "customPapers", (cp) => setCustomPapers(Array.isArray(cp) ? cp : []));
    unpack(5, "notifications", (n) => setNotifs(Array.isArray(n) ? n : []));
    unpack(6, "videos", (v) => setVideoCatalog(v && typeof v === "object" ? v : emptyVideoCatalog()));
    unpack(7, "flashcards", (fc) => setCustomFlashcards(fc && typeof fc === "object" ? fc : {}));
    unpack(8, "siteSettings", (ss) => { if (ss) setSiteSettings(ss); });
    unpack(9, "payments", (pl) => {
      if (pl) {
        setPaymentLogs({
          payments: pl.payments || [],
          orders: pl.orders || [],
          redemptions: pl.redemptions || [],
          referralClaims: pl.referralClaims || [],
        });
      }
    });
    unpack(10, "resources", (resList) => setResources(Array.isArray(resList) ? resList : []));
    unpack(11, "feedback", (fbList) => setFeedbackItems(Array.isArray(fbList) ? fbList : []));

    setCollectionHealth(health);
    setLastSyncedAt(new Date());

    const failed = Object.entries(health).filter(([, h]) => !h.ok);
    if (failed.length > 0) {
      setLoadError(`Some Firestore collections need updated rules or permission: ${failed.map(([k, h]) => `${k} (${h.error})`).join(", ")}`);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (!unlocked) return undefined;
    loadAll();
    const unsub = subscribeActiveReaders(setReaderPresence, { exactCount: true });
    return () => unsub();
  }, [unlocked, loadAll]);

  const allPapers = useMemo(() => mergePapers(PAPER_SETS, customPapers), [customPapers]);
  const paperYears = useMemo(() => [...new Set(allPapers.map((p) => String(p.year)))].sort((a, b) => Number(b) - Number(a)), [allPapers]);

  const stats = useMemo(() => {
    const newLeads = leads.filter((l) => l.status === "New").length;
    const converted = leads.filter((l) => l.status === "Converted").length;
    const openContacts = contacts.filter((c) => c.status === "Open").length;
    const proUsers = users.filter((u) => u.plan !== "free").length;
    const expiredPaidUsers = users.filter((u) => u.isExpired).length;
    const verifiedPaidUsers = users.filter((u) => u.plan !== "free" && u.hasVerifiedPayment).length;
    const manualOrLegacyPaid = users.filter((u) => u.plan !== "free" && !u.hasVerifiedPayment).length;
    const totalAttempts = users.reduce((sum, u) => sum + (Number(u.papers) || 0), 0);
    const verifiedRevenue = paymentLogs.payments.reduce((s, p) => s + (Number(p.amount) ? Number(p.amount) / 100 : 0), 0);
    return {
      users: users.length,
      proUsers,
      expiredPaidUsers,
      verifiedPaidUsers,
      manualOrLegacyPaid,
      totalAttempts,
      leads: leads.length,
      newLeads,
      converted,
      openContacts,
      conversion: leads.length ? Math.round((converted / leads.length) * 100) : 0,
      verifiedRevenue,
      verifiedPaymentsCount: paymentLogs.payments.length,
      papersLive: allPapers.filter((p) => isPaperAvailable(p, paperOverrides)).length,
      customPapersCount: customPapers.length,
    };
  }, [users, leads, contacts, allPapers, customPapers, paperOverrides, paymentLogs]);

  const recentSignups = useMemo(
    () => [...users].sort((a, b) => (b.joinedMs || 0) - (a.joinedMs || 0)).slice(0, 6),
    [users]
  );

  const topActiveStudents = useMemo(
    () => [...users].filter((u) => (u.papers || 0) > 0).sort((a, b) => (b.papers || 0) - (a.papers || 0)).slice(0, 6),
    [users]
  );

  // ── Filtered Views ───────────────────────────────────────────────────────────
  const filteredLeads = useMemo(() => {
    const q = leadQuery.trim().toLowerCase();
    return leads
      .filter((l) => (leadFilter === "All" ? true : l.status === leadFilter))
      .filter((l) => (leadSourceFilter === "All" ? true : l.source === leadSourceFilter))
      .filter((l) => !q || [l.name, l.email, l.phone, l.city, l.notes].join(" ").toLowerCase().includes(q))
      .sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0));
  }, [leads, leadQuery, leadFilter, leadSourceFilter]);

  const filteredContacts = useMemo(() => {
    const q = contactQuery.trim().toLowerCase();
    return contacts
      .filter((c) => (contactFilter === "All" ? true : c.status === contactFilter))
      .filter((c) => !q || [c.name, c.email, c.phone, c.category, c.subject, c.message].join(" ").toLowerCase().includes(q))
      .sort((a, b) => (b.createdMs || 0) - (a.createdMs || 0));
  }, [contacts, contactQuery, contactFilter]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users
      .filter((u) => (userFilter === "All" ? true : u.plan === userFilter))
      .filter((u) => (userStatusFilter === "All" ? true : u.status === userStatusFilter))
      .filter((u) => !q || [u.name, u.email, u.referredBy, u.id].join(" ").toLowerCase().includes(q));
  }, [users, userQuery, userFilter, userStatusFilter]);

  const filteredPapers = useMemo(() => {
    const q = paperQuery.trim().toLowerCase();
    return allPapers
      .filter((p) => (paperYearFilter === "All" ? true : String(p.year) === paperYearFilter))
      .filter((p) => !q || [p.label, p.id, p.shift, p.year].join(" ").toLowerCase().includes(q));
  }, [allPapers, paperQuery, paperYearFilter]);

  const referrals = useMemo(() => {
    const counts = {};
    users.forEach((u) => {
      const code = (u.referredBy || "").trim().toUpperCase();
      if (!code) return;
      counts[code] = (counts[code] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [users]);

  const paidUsers = useMemo(() => users.filter((u) => u.plan !== "free"), [users]);

  // ── Leads Actions ────────────────────────────────────────────────────────────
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
      setToast(`Marked ${status}`);
    } catch (e) {
      setToast("Could not update lead");
    }
  };

  // ── Contact Inbox Actions ────────────────────────────────────────────────────
  const saveContact = async () => {
    if (!contactDraft?.id) return;
    const patch = { status: contactDraft.status, replyNote: contactDraft.replyNote || "" };
    try {
      await saveContactMessage(contactDraft.id, patch);
      setContacts((prev) => prev.map((c) => (c.id === contactDraft.id ? { ...c, ...patch } : c)));
      setContactDraft(null);
      setToast("Ticket updated");
    } catch (e) {
      setToast("Could not update ticket");
    }
  };

  const removeContact = async (c) => {
    if (!window.confirm(`Delete message from "${c.name}"?`)) return;
    try {
      await deleteContactMessage(c.id);
      setContacts((prev) => prev.filter((x) => x.id !== c.id));
      setToast("Message deleted");
    } catch (e) {
      setToast("Could not delete message");
    }
  };

  const convertContactToLead = async (c) => {
    try {
      const created = await createLead({
        name: c.name,
        email: c.email,
        phone: c.phone,
        source: "Website",
        status: "New",
        notes: `[From Contact · ${c.category}] ${c.subject ? c.subject + ": " : ""}${c.message}`.slice(0, 950),
      });
      setLeads((prev) => [created, ...prev]);
      setToast("Converted to lead!");
    } catch (e) {
      setToast("Could not convert to lead");
    }
  };

  // ── User Actions ─────────────────────────────────────────────────────────────
  const saveUser = async () => {
    const d = userDraft;
    if (!d.name?.trim() || !d.email?.trim()) { setToast("Name and email are required"); return; }
    const patch = { name: d.name, email: d.email, plan: d.plan, role: d.role, status: d.status, referredBy: d.referredBy || "" };
    try {
      await saveUserRecord(d.id, patch);
      setUsers((prev) => prev.map((u) => (u.id === d.id ? { ...u, ...patch } : u)));
      setUserDraft(null);
      setToast("User updated");
    } catch (e) {
      setToast("Could not save user");
    }
  };

  const grantPlan = async (u, plan, days) => {
    const now = Date.now();
    const baseMs = u.plan !== "free" && u.planExpiresAt && u.planExpiresAt > now ? u.planExpiresAt : now;
    const planExpiresAt = baseMs + days * 24 * 60 * 60 * 1000;
    const patch = { plan, planExpiresAt, planUpdatedAt: now, entitlementStatus: "active" };
    try {
      await saveUserRecord(u.id, patch);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...patch, isExpired: false, rawPlan: plan } : x)));
      setToast(`Granted ${plan.toUpperCase()} (+${days}d) to ${u.name}`);
    } catch (e) {
      setToast("Could not grant plan");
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

  // ── PYQ Papers Actions ───────────────────────────────────────────────────────
  const togglePaper = async (paper) => {
    const live = isPaperAvailable(paper, paperOverrides);
    const next = { ...paperOverrides, [paper.id]: !live };
    setPaperOverrides(next);
    try {
      await savePaperOverrides(next);
      setToast(live ? "Paper hidden from students" : "Paper is now live!");
    } catch (e) {
      setToast("Could not save paper setting");
    }
  };

  const openEditPaper = async (paper) => {
    const questions = await fetchPaperQuestions(paper.id, QUESTION_BANK);
    setPaperEditor({ meta: paper, questions: questions || {} });
  };

  const handleSavePaper = async (meta, questions) => {
    const { meta: savedMeta, list } = await saveCustomPaper(meta, questions);
    setCustomPapers(list);
    // Sync availability override so newly saved state matches immediately
    const nextOverrides = { ...paperOverrides, [savedMeta.id]: savedMeta.available !== false };
    setPaperOverrides(nextOverrides);
    await savePaperOverrides(nextOverrides).catch(() => {});
    setPaperEditor(null);
    setToast(`Saved "${savedMeta.label}"`);
  };

  const handleRemoveCustomPaper = async (paper) => {
    if (!window.confirm(`Permanently delete custom paper "${paper.label}"?`)) return;
    try {
      const nextList = await deleteCustomPaper(paper.id);
      setCustomPapers(nextList);
      setToast("Paper deleted");
    } catch (e) {
      setToast("Could not delete paper");
    }
  };

  const handleExportPaper = async (paper) => {
    const q = await fetchPaperQuestions(paper.id, QUESTION_BANK);
    exportPaperJson(paper, q || {});
    setToast(`Exported ${paper.id}.json`);
  };

  // ── Video Lectures Actions ───────────────────────────────────────────────────
  const saveChapterVideos = async () => {
    if (!chapterDraft?.title?.trim()) { setToast("Chapter title is required"); return; }
    const subjectList = Array.isArray(videoCatalog[videoSubject]) ? [...videoCatalog[videoSubject]] : [];
    const idx = subjectList.findIndex((c) => c.id === chapterDraft.id);
    const cleaned = {
      ...chapterDraft,
      title: chapterDraft.title.trim(),
      playlistTitle: (chapterDraft.playlistTitle || "").trim(),
      playlistUrl: (chapterDraft.playlistUrl || "").trim(),
      estimatedTime: (chapterDraft.estimatedTime || "").trim(),
      videos: (chapterDraft.videos || []).filter((v) => v.title?.trim() && v.url?.trim()),
    };
    if (idx >= 0) subjectList[idx] = cleaned;
    else subjectList.push({ ...cleaned, order: subjectList.length + 1 });
    const nextCatalog = { ...videoCatalog, [videoSubject]: subjectList };
    try {
      await saveVideoCatalog(nextCatalog);
      setVideoCatalog(nextCatalog);
      setChapterDraft(null);
      setToast("Video timeline saved & synced to students");
    } catch (e) {
      setToast("Could not save videos — check Firestore permissions");
    }
  };

  const deleteChapter = async (ch) => {
    if (!window.confirm(`Delete chapter "${ch.title}" from ${videoSubject}?`)) return;
    const subjectList = (videoCatalog[videoSubject] || []).filter((x) => x.id !== ch.id)
      .map((x, i) => ({ ...x, order: i + 1 }));
    const nextCatalog = { ...videoCatalog, [videoSubject]: subjectList };
    try {
      await saveVideoCatalog(nextCatalog);
      setVideoCatalog(nextCatalog);
      setToast("Chapter deleted");
    } catch (e) {
      setToast("Could not delete chapter");
    }
  };

  // ── Notifications Actions ────────────────────────────────────────────────────
  const saveNotif = async () => {
    const d = notifDraft;
    if (!d.title?.trim()) { setToast("Title is required"); return; }
    const expiresAt = d.expiresAt
      ? new Date(`${String(d.expiresAt).slice(0, 10)}T23:59:59`).getTime()
      : null;
    const payload = { ...d, title: d.title.trim(), expiresAt };
    const next = d.id ? notifs.map((x) => (x.id === d.id ? { ...x, ...payload } : x)) : [newNotification(payload), ...notifs];
    try {
      const saved = await saveNotifications(next);
      setNotifs(saved);
      setNotifDraft(null);
      setToast(d.id ? "Notification updated" : "Notification saved");
    } catch (e) {
      setToast("Could not save notification");
    }
  };

  const togglePublish = async (n) => {
    const patch = n.published ? { published: false } : { published: true, sentAt: Date.now() };
    const next = notifs.map((x) => (x.id === n.id ? { ...x, ...patch } : x));
    try {
      const saved = await saveNotifications(next);
      setNotifs(saved);
      setToast(patch.published ? "Sent to students" : "Moved to draft");
    } catch (e) {
      setToast("Could not update notification");
    }
  };

  const removeNotif = async (n) => {
    if (!window.confirm(`Delete notification "${n.title}"?`)) return;
    try {
      const saved = await saveNotifications(notifs.filter((x) => x.id !== n.id));
      setNotifs(saved);
      setToast("Notification deleted");
    } catch (e) {
      setToast("Could not delete notification");
    }
  };

  // ── Site Settings & Coupons Actions ──────────────────────────────────────────
  const persistSiteSettings = async (next, msg = "Settings saved") => {
    try {
      const saved = await saveSiteSettings(next);
      setSiteSettings(saved);
      setToast(msg);
    } catch (e) {
      setToast("Could not save settings — check Firestore rules");
    }
  };

  const saveCoupon = async () => {
    const d = couponDraft;
    if (!d.code?.trim()) { setToast("Coupon code is required"); return; }
    const cleanCode = d.code.trim().toUpperCase();
    const list = [...(siteSettings.coupons || [])];
    const obj = {
      code: cleanCode,
      type: d.type || "percent",
      value: Math.max(0, Number(d.value) || 0),
      label: d.label?.trim() || (d.type === "flat" ? `₹${d.value} off` : `${d.value}% off`),
      expiresAt: d.expiresAt || "",
      active: d.active !== false,
    };
    const idx = list.findIndex((c) => c.code === (d.origCode || cleanCode));
    if (idx >= 0) list[idx] = obj;
    else list.push(obj);
    await persistSiteSettings({ ...siteSettings, coupons: list }, `Coupon ${cleanCode} saved`);
    setCouponDraft(null);
  };

  const deleteCoupon = async (code) => {
    if (!window.confirm(`Delete coupon "${code}"?`)) return;
    const list = (siteSettings.coupons || []).filter((c) => c.code !== code);
    await persistSiteSettings({ ...siteSettings, coupons: list }, `Coupon ${code} removed`);
  };

  const downloadFullBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      users,
      leads,
      contacts,
      paperOverrides,
      customPapers,
      notifications: notifs,
      videoCatalog,
      customFlashcards,
      siteSettings,
      paymentLogs,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eamcetpro-backup-${todayStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setToast("Full backup downloaded");
  };

  if (authChecking) return <AdminGate checking />;
  if (!unlocked) return <AdminGate message={authError} currentUser={currentUser} />;

  const sentCount = notifs.filter((n) => n.published).length;
  const totalVideosCount = Object.values(videoCatalog).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.reduce((cs, ch) => cs + (ch.videos?.length || 0) + (ch.playlistUrl ? 1 : 0), 0) : 0),
    0
  );

  const tabs = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={17} /> },
    { id: "leads", label: "Leads", icon: <Target size={17} />, count: leads.length },
    { id: "inbox", label: "Contact Inbox", icon: <MessageSquare size={17} />, count: stats.openContacts || undefined },
    { id: "feedback", label: "Feedback", icon: <Star size={17} />, count: feedbackItems.filter((f) => f.status === "New").length || undefined },
    { id: "users", label: "Users", icon: <Users size={17} />, count: users.length },
    { id: "payments", label: "Payments", icon: <CreditCard size={17} />, count: paymentLogs.payments.length || paidUsers.length },
    { id: "coupons", label: "Coupons & Pricing", icon: <Tag size={17} />, count: siteSettings.coupons?.length || 0 },
    { id: "referrals", label: "Referrals", icon: <UserPlus size={17} />, count: referrals.length },
    { id: "papers", label: "PYQ Papers", icon: <FileText size={17} />, count: stats.papersLive },
    { id: "videos", label: "Video Lectures", icon: <PlaySquare size={17} />, count: totalVideosCount },
    { id: "resources", label: "Resources / PDFs", icon: <BookOpen size={17} />, count: resources.filter((r) => r.status === "pending").length || undefined },
    { id: "flashcards", label: "Flashcards", icon: <Layers size={17} /> },
    { id: "notifications", label: "Notifications", icon: <Bell size={17} />, count: sentCount },
    { id: "settings", label: "Settings", icon: <Settings size={17} /> },
  ];

  return (
    <div className="adm-page">
      <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
        .adm-page { min-height: 100vh; background: #0b0b0b; color: #f4f4f4; font-family: 'Plus Jakarta Sans', sans-serif; display: flex; }
        .adm-page * { box-sizing: border-box; }
        .adm-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
        .adm-side { width: 248px; flex-shrink: 0; background: #101010; border-right: 1px solid #1f1f1f; padding: 18px 12px; display: flex; flex-direction: column; gap: 3px; position: sticky; top: 0; height: 100vh; overflow-y: auto; }
        .adm-brand { display: flex; align-items: center; gap: 9px; padding: 2px 8px 18px; }
        .adm-brand img { height: 22px; width: auto; object-fit: contain; display: block; }
        .adm-brand b { font-family: 'Anton', sans-serif; font-size: 22px; font-weight: 400; line-height: 1; letter-spacing: 0.03em; color: #fff; text-transform: uppercase; display: block; }
        .adm-brand b span { color: #c8f751; }
        .adm-brand small { display: block; font-size: 9px; font-weight: 800; color: #c8f751; letter-spacing: 0.14em; text-transform: uppercase; }
        .adm-nav { display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: 10px; border: none; background: transparent; color: #9a9a9a; font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; text-align: left; transition: all .15s; white-space: nowrap; }
        .adm-nav:hover { background: #191919; color: #fff; }
        .adm-nav.active { background: #c8f751; color: #0b0b0b; font-weight: 800; }
        .adm-nav-count { margin-left: auto; font-size: 10px; font-weight: 700; background: #1f1f1f; color: #a3a3a3; border-radius: 99px; padding: 1px 7px; font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums; }
        .adm-nav.active .adm-nav-count { background: rgba(0,0,0,0.16); color: #0b0b0b; }
        .adm-main { flex: 1; min-width: 0; padding: 26px 28px 64px; }
        .adm-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
        .adm-title { margin: 0; font-size: 22px; font-weight: 800; color: #fff; letter-spacing: -0.02em; }
        .adm-sub { margin: 4px 0 0; font-size: 12.5px; color: #8c8c8c; }
        .adm-banner { display: flex; align-items: center; gap: 10px; padding: 11px 14px; border-radius: 12px; background: rgba(251,191,36,0.08); border: 1px solid rgba(251,191,36,0.3); color: #fde68a; font-size: 12px; font-weight: 600; margin-bottom: 16px; }
        .adm-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 13px; }
        .adm-stat { background: #141414; border: 1px solid #242424; border-radius: 16px; padding: 16px; }
        .adm-stat-icon { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-bottom: 11px; }
        .adm-stat-value { font-family: 'Outfit', sans-serif; font-variant-numeric: tabular-nums; font-size: 25px; font-weight: 800; line-height: 1; }
        .adm-stat-label { font-size: 11.5px; color: #cfcfcf; margin-top: 7px; font-weight: 600; }
        .adm-stat-note { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; margin-top: 3px; }
        .adm-card { background: #141414; border: 1px solid #242424; border-radius: 16px; overflow: hidden; }
        .adm-card-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .adm-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px 18px; border-bottom: 1px solid #202020; flex-wrap: wrap; }
        .adm-card-head h3 { margin: 0; font-size: 14px; font-weight: 800; color: #fff; }
        .adm-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .adm-primary { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 15px; border-radius: 10px; border: none; background: #c8f751; color: #0b0b0b; font-family: inherit; font-size: 12px; font-weight: 800; cursor: pointer; transition: background .15s; }
        .adm-primary:hover { background: #d9ff6f; }
        .adm-ghost { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 10px; border: 1px solid #2a2a2a; background: #181818; color: #d4d4d4; font-family: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
        .adm-ghost:hover { border-color: #c8f751; color: #fff; }
        .adm-ghost:disabled { opacity: .55; cursor: not-allowed; }
        .adm-icon-btn { background: none; border: none; color: #8c8c8c; cursor: pointer; padding: 5px; border-radius: 7px; display: inline-flex; }
        .adm-icon-btn:hover { background: #222; color: #fff; }
        .adm-icon-btn.danger:hover { background: rgba(248,113,113,0.14); color: #f87171; }
        .adm-search { display: flex; align-items: center; gap: 7px; border: 1px solid #2a2a2a; border-radius: 10px; padding: 8px 11px; background: #111; }
        .adm-search input { border: none; outline: none; font-family: inherit; font-size: 12px; color: #f4f4f4; width: 170px; background: transparent; }
        .adm-select { padding: 8px 10px; border-radius: 10px; border: 1px solid #2a2a2a; font-family: inherit; font-size: 12px; color: #d4d4d4; background: #111; outline: none; }
        .adm-table { width: 100%; border-collapse: collapse; min-width: 560px; }
        .adm-table th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: .07em; color: #6f6f6f; font-weight: 700; padding: 11px 16px; background: #111; border-bottom: 1px solid #202020; white-space: nowrap; }
        .adm-table td { padding: 12px 16px; font-size: 12.5px; color: #d4d4d4; border-bottom: 1px solid #1d1d1d; vertical-align: middle; }
        .adm-table tr:last-child td { border-bottom: none; }
        .adm-table tbody tr:hover { background: #181818; }
        .adm-avatar { width: 30px; height: 30px; border-radius: 50%; background: rgba(200,247,81,0.14); color: #c8f751; display: flex; align-items: center; justify-content: center; font-size: 11.5px; font-weight: 800; flex-shrink: 0; }
        .adm-person { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .adm-person b { display: block; color: #f4f4f4; font-size: 12.5px; font-weight: 700; }
        .adm-person span { display: block; color: #8c8c8c; font-size: 11px; }
        .adm-empty { padding: 36px 20px; text-align: center; color: #8c8c8c; font-size: 13px; }
        .adm-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.72); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 999; }
        .adm-modal { background: #141414; border: 1px solid #2a2a2a; border-radius: 18px; width: 100%; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 30px 60px rgba(0,0,0,.6); }
        .adm-modal-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #222; }
        .adm-modal-body { padding: 18px 20px; overflow-y: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
        .adm-modal-body .full { grid-column: 1 / -1; }
        .adm-modal-foot { display: flex; justify-content: flex-end; gap: 9px; padding: 14px 20px; border-top: 1px solid #222; }
        .adm-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #c8f751; color: #0b0b0b; padding: 10px 20px; border-radius: 99px; font-size: 12.5px; font-weight: 800; z-index: 1200; box-shadow: 0 12px 30px rgba(0,0,0,.5); }
        .adm-bars { display: flex; flex-direction: column; gap: 11px; padding: 18px; }
        .adm-bar-row { display: flex; align-items: center; gap: 12px; font-size: 12px; color: #a3a3a3; }
        .adm-bar-label { width: 88px; flex-shrink: 0; font-weight: 600; }
        .adm-bar-track { flex: 1; height: 8px; background: #1f1f1f; border-radius: 99px; overflow: hidden; }
        .adm-bar-fill { height: 100%; border-radius: 99px; }
        .adm-bar-count { width: 32px; text-align: right; font-family: 'Outfit', sans-serif; font-weight: 700; color: #fff; }
        .adm-spinner { width: 30px; height: 30px; border: 3px solid #242424; border-top-color: #c8f751; border-radius: 50%; animation: spin .9s linear infinite; margin: 50px auto; }
        .adm-code { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; color: #c8f751; background: #0c0c0c; border: 1px solid #262626; padding: 10px 12px; border-radius: 10px; overflow-x: auto; display: block; }
        @media (max-width: 960px) {
          .adm-page { flex-direction: column; }
          .adm-side { width: 100%; height: auto; position: sticky; top: 0; z-index: 30; flex-direction: row; overflow-x: auto; align-items: center; padding: 10px 12px; border-right: none; border-bottom: 1px solid #1f1f1f; }
          .adm-brand { padding: 0 10px 0 0; }
          .adm-brand div { display: none; }
          .adm-nav { padding: 7px 10px; }
          .adm-nav-count { display: none; }
          .adm-main { padding: 18px 14px 56px; }
          .adm-grid { grid-template-columns: repeat(2, 1fr); }
          .adm-modal-body { grid-template-columns: 1fr; }
          .adm-overview-cols, .adm-fc-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 480px) {
          .adm-grid { grid-template-columns: 1fr 1fr; gap: 9px; }
          .adm-stat-value { font-size: 20px; }
        }
      `}</style>

      {/* Sidebar */}
      <aside className="adm-side">
        <div className="adm-brand">
          <img src="/logo-white.png" alt="EAMCET Pro" />
          <div>
            <b>EAMCET<span>PRO</span></b>
            <small>Admin Console</small>
          </div>
        </div>
        {tabs.map((t) => (
          <button key={t.id} className={`adm-nav ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            {t.icon}
            <span>{t.label}</span>
            {t.count !== undefined && t.count > 0 && <span className="adm-nav-count">{t.count}</span>}
          </button>
        ))}
        <div style={{ height: 1, background: "#1f1f1f", margin: "10px 4px", flexShrink: 0 }} />
        <button className="adm-nav" onClick={() => navigate("/dashboard")}><ArrowLeft size={16} /><span>Back to app</span></button>
        <button className="adm-nav" onClick={() => { signOut(window._firebaseAuth).catch(() => {}); setUnlocked(false); }}>
          <LogOut size={16} /><span>Sign out</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="adm-main">
        {!connected && (
          <div className="adm-banner">
            <AlertTriangle size={15} />
            <span>Local mode: Firestore is not connected. Add <code>VITE_FIREBASE_*</code> keys to sync live across devices.</span>
          </div>
        )}
        {loadError && (
          <div className="adm-banner" style={{ background: "rgba(248,113,113,0.1)", borderColor: "rgba(248,113,113,0.35)", color: "#fca5a5" }}>
            <AlertTriangle size={15} /><span>Could not load data: {loadError}</span>
          </div>
        )}

        {loading ? (
          <div className="adm-spinner" />
        ) : (
          <>
            {/* ── OVERVIEW ───────────────────────────────────────────────── */}
            {tab === "overview" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Command Overview</h1>
                    <p className="adm-sub">
                      Signed in as <strong style={{ color: "#c8f751" }}>{currentUser?.email}</strong> · live Firestore data only
                      {lastSyncedAt && <> · synced <span className="adm-num">{lastSyncedAt.toLocaleTimeString()}</span></>}
                    </p>
                  </div>
                  <div className="adm-toolbar">
                    <button className="adm-ghost" onClick={() => loadAll({ silent: true })} disabled={refreshing}>
                      <RefreshCw size={14} style={refreshing ? { animation: "spin 1s linear infinite" } : undefined} /> Refresh
                    </button>
                    <button className="adm-ghost" onClick={() => setPaperEditor({ meta: null, questions: {} })}>
                      <FileJson size={14} /> Import PYQ JSON
                    </button>
                    <button className="adm-primary" onClick={() => setLeadDraft({ name: "", email: "", phone: "", city: "", examYear: "2026", source: "Website", status: "New", notes: "", followUp: "" })}>
                      <Plus size={15} /> Add lead
                    </button>
                  </div>
                </div>

                {/* Live Firestore Collection Health Bar */}
                {Object.keys(collectionHealth).length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: "#6f6f6f", textTransform: "uppercase", letterSpacing: "0.06em", marginRight: 4 }}>DB Live Status:</span>
                    {Object.entries(collectionHealth).map(([key, st]) => (
                      <span
                        key={key}
                        title={st.ok ? "Connected to Firestore" : st.error}
                        style={{
                          fontSize: 10.5, fontWeight: 700, padding: "2px 9px", borderRadius: 99,
                          color: st.ok ? "#4ade80" : "#f87171",
                          background: st.ok ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.12)",
                          border: `1px solid ${st.ok ? "rgba(74,222,128,0.28)" : "rgba(248,113,113,0.35)"}`,
                        }}
                      >
                        {st.ok ? "●" : "✕"} {key}
                      </span>
                    ))}
                  </div>
                )}

                <div className="adm-grid" style={{ marginBottom: 16 }}>
                  <Stat icon={<Users size={16} />} label="Registered users" value={stats.users} accent="#7dd3fc" note={`${stats.totalAttempts} real attempts`} />
                  <Stat icon={<CreditCard size={16} />} label="Verified revenue" value={`₹${Math.round(stats.verifiedRevenue).toLocaleString("en-IN")}`} accent="#c8f751" note={`${stats.verifiedPaymentsCount} Razorpay txns`} />
                  <Stat icon={<Crown size={16} />} label="Active paid plans" value={stats.proUsers} accent="#fbbf24" note={`${stats.manualOrLegacyPaid} manual/legacy · ${stats.expiredPaidUsers} expired`} />
                  <Stat icon={<BookOpen size={16} />} label="Reading resources now" value={readerPresence.totalOnline} accent="#4ade80" note={`${resources.length} DB PDFs`} />
                  <Stat icon={<Target size={16} />} label="Total leads" value={stats.leads} accent="#a78bfa" note={`${stats.newLeads} new · ${stats.conversion}% conv.`} />
                  <Stat icon={<MessageSquare size={16} />} label="Open inbox tickets" value={stats.openContacts} accent="#fbbf24" note={`${contacts.length} total`} />
                  <Stat icon={<FileText size={16} />} label="PYQ papers live" value={`${stats.papersLive}/${allPapers.length}`} accent="#c8f751" note={`${stats.customPapersCount} custom DB`} />
                  <Stat icon={<PlaySquare size={16} />} label="Saved video links" value={totalVideosCount} accent="#7dd3fc" note={totalVideosCount === 0 ? "none saved in DB" : "live in config/videos"} />
                </div>

                {/* Real User Signups + Top Active Students */}
                <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 15, marginBottom: 15 }} className="adm-overview-cols">
                  <div className="adm-card">
                    <div className="adm-card-head">
                      <h3>Recent Registered Users</h3>
                      <button className="adm-ghost" onClick={() => setTab("users")}>All {users.length} users</button>
                    </div>
                    {recentSignups.length === 0 ? (
                      <div className="adm-empty">No registered users found in Firestore.</div>
                    ) : (
                      <div className="adm-card-scroll">
                        <table className="adm-table" style={{ minWidth: 440 }}>
                          <tbody>
                            {recentSignups.map((u) => (
                              <tr key={u.id}>
                                <td>
                                  <div className="adm-person">
                                    <div className="adm-avatar">{u.name?.[0]?.toUpperCase() || "?"}</div>
                                    <div><b>{u.name}</b><span>{u.email || u.id}</span></div>
                                  </div>
                                </td>
                                <td><Badge color={planColor[u.plan] || "#8c8c8c"}>{u.plan}</Badge></td>
                                <td className="adm-num" style={{ fontSize: 11.5, color: "#8c8c8c" }}>{u.joinedAt || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="adm-card">
                    <div className="adm-card-head"><h3>Top Active Students</h3></div>
                    {topActiveStudents.length === 0 ? (
                      <div className="adm-empty">No completed exam attempts recorded yet.</div>
                    ) : (
                      <div className="adm-card-scroll">
                        <table className="adm-table" style={{ minWidth: 320 }}>
                          <tbody>
                            {topActiveStudents.map((u) => (
                              <tr key={u.id}>
                                <td>
                                  <div className="adm-person">
                                    <div className="adm-avatar">{u.name?.[0]?.toUpperCase() || "?"}</div>
                                    <div><b>{u.name}</b><span>{u.plan.toUpperCase()}</span></div>
                                  </div>
                                </td>
                                <td className="adm-num" style={{ textAlign: "right", color: "#c8f751", fontWeight: 800 }}>
                                  {u.papers} paper{u.papers === 1 ? "" : "s"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 15, marginBottom: 15 }} className="adm-overview-cols">
                  <div className="adm-card">
                    <div className="adm-card-head">
                      <h3>Latest Contact Messages</h3>
                      <button className="adm-ghost" onClick={() => setTab("inbox")}>Open Inbox</button>
                    </div>
                    {contacts.length === 0 ? (
                      <div className="adm-empty">No contact messages yet. Submissions from <strong>/contact</strong> appear here.</div>
                    ) : (
                      <div className="adm-card-scroll">
                        <table className="adm-table" style={{ minWidth: 420 }}>
                          <tbody>
                            {contacts.slice(0, 5).map((c) => (
                              <tr key={c.id} style={{ cursor: "pointer" }} onClick={() => { setTab("inbox"); setContactDraft({ ...c }); }}>
                                <td>
                                  <div className="adm-person">
                                    <div className="adm-avatar">{c.name?.[0]?.toUpperCase() || "?"}</div>
                                    <div><b>{c.name}</b><span>{c.subject || c.message.slice(0, 42)}</span></div>
                                  </div>
                                </td>
                                <td><Badge color={contactColor[c.status] || "#8c8c8c"}>{c.status}</Badge></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="adm-card">
                    <div className="adm-card-head"><h3>Lead Pipeline</h3></div>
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
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 15 }} className="adm-overview-cols">
                  <div className="adm-card">
                    <div className="adm-card-head">
                      <h3>Latest Leads</h3>
                      <button className="adm-ghost" onClick={() => setTab("leads")}>View all</button>
                    </div>
                    {leads.length === 0 ? (
                      <div className="adm-empty">No leads yet. Leads submitted on the home page appear here.</div>
                    ) : (
                      <div className="adm-card-scroll">
                        <table className="adm-table" style={{ minWidth: 420 }}>
                          <tbody>
                            {leads.slice(0, 5).map((l) => (
                              <tr key={l.id}>
                                <td>
                                  <div className="adm-person">
                                    <div className="adm-avatar">{l.name?.[0]?.toUpperCase() || "?"}</div>
                                    <div><b>{l.name}</b><span>{l.email || l.phone || "—"}</span></div>
                                  </div>
                                </td>
                                <td><Badge color={statusColor[l.status] || "#8c8c8c"}>{l.status}</Badge></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="adm-card">
                    <div className="adm-card-head"><h3>Users by Plan</h3></div>
                    <div className="adm-bars">
                      {PLANS.map((p) => {
                        const n = users.filter((u) => u.plan === p).length;
                        const pct = users.length ? Math.round((n / users.length) * 100) : 0;
                        return (
                          <div className="adm-bar-row" key={p}>
                            <span className="adm-bar-label" style={{ textTransform: "uppercase" }}>{p}</span>
                            <span className="adm-bar-track"><span className="adm-bar-fill" style={{ width: `${pct}%`, background: planColor[p] }} /></span>
                            <span className="adm-bar-count">{n}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ borderTop: "1px solid #202020", padding: "12px 18px", display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="adm-ghost" onClick={() => setNotifDraft({ title: "", body: "", type: "info", audience: "all", link: "", expiresAt: "", published: true })}><Megaphone size={13} /> Send Alert</button>
                      <button className="adm-ghost" onClick={downloadFullBackup}><Download size={13} /> Backup JSON</button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ── LEADS CRM ──────────────────────────────────────────────── */}
            {tab === "leads" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Leads CRM</h1>
                    <p className="adm-sub">{leads.length} total · {stats.newLeads} waiting for contact</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#6f6f6f" /><input placeholder="Search leads…" value={leadQuery} onChange={(e) => setLeadQuery(e.target.value)} /></div>
                    <select className="adm-select" value={leadFilter} onChange={(e) => setLeadFilter(e.target.value)}>
                      <option value="All">All statuses</option>
                      {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select className="adm-select" value={leadSourceFilter} onChange={(e) => setLeadSourceFilter(e.target.value)}>
                      <option value="All">All sources</option>
                      {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button className="adm-ghost" onClick={() => exportCsv("eamcet-leads.csv", ["Name", "Email", "Phone", "City", "Exam Year", "Source", "Status", "Follow Up", "Notes", "Created"], filteredLeads.map((l) => [l.name, l.email, l.phone, l.city, l.examYear, l.source, l.status, l.followUp, l.notes, l.createdAt]))}>
                      <Download size={14} /> CSV
                    </button>
                    <button className="adm-primary" onClick={() => setLeadDraft({ name: "", email: "", phone: "", city: "", examYear: "2026", source: "Website", status: "New", notes: "", followUp: "" })}>
                      <Plus size={15} /> Add lead
                    </button>
                  </div>
                </div>
                <div className="adm-card adm-card-scroll">
                  {filteredLeads.length === 0 ? (
                    <div className="adm-empty">No leads match this filter.</div>
                  ) : (
                    <table className="adm-table">
                      <thead>
                        <tr><th>Lead</th><th>Contact</th><th>Source</th><th>Status</th><th>Follow up</th><th style={{ textAlign: "right" }}>Actions</th></tr>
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
                              <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11.5 }}>
                                {l.email && <a href={`mailto:${l.email}`} style={{ color: "#d4d4d4", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}><Mail size={11} color="#c8f751" />{l.email}</a>}
                                {l.phone && <a href={`tel:${l.phone}`} style={{ color: "#9a9a9a", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}><Phone size={11} color="#7dd3fc" />{l.phone}</a>}
                              </div>
                            </td>
                            <td><Badge color="#8c8c8c">{l.source}</Badge></td>
                            <td>
                              <select
                                className="adm-select"
                                style={{ padding: "4px 8px", fontSize: 11.5, color: statusColor[l.status] || "#fff", borderColor: `${statusColor[l.status] || "#333"}55` }}
                                value={l.status}
                                onChange={(e) => setLeadStatus(l, e.target.value)}
                              >
                                {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                              </select>
                            </td>
                            <td className="adm-num" style={{ fontSize: 11.5, color: l.followUp && l.followUp <= todayStr ? "#f87171" : "#8c8c8c", fontWeight: l.followUp && l.followUp <= todayStr ? 700 : 400 }}>
                              {l.followUp || "—"}
                            </td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 3 }}>
                                {l.phone && (
                                  <a className="adm-icon-btn" title="WhatsApp" href={`https://wa.me/${l.phone.replace(/[^\d]/g, "")}`} target="_blank" rel="noreferrer"><MessageSquare size={14} color="#4ade80" /></a>
                                )}
                                <button className="adm-icon-btn" title="Edit" onClick={() => setLeadDraft({ ...l })}><Pencil size={14} /></button>
                                <button className="adm-icon-btn danger" title="Delete" onClick={() => removeLead(l)}><Trash2 size={14} /></button>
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

            {/* ── CONTACT INBOX ──────────────────────────────────────────── */}
            {tab === "inbox" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Contact Us Inbox</h1>
                    <p className="adm-sub">{contacts.length} total messages · {stats.openContacts} open</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#6f6f6f" /><input placeholder="Search inbox…" value={contactQuery} onChange={(e) => setContactQuery(e.target.value)} /></div>
                    <select className="adm-select" value={contactFilter} onChange={(e) => setContactFilter(e.target.value)}>
                      <option value="All">All statuses</option>
                      {CONTACT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button className="adm-ghost" onClick={() => exportCsv("eamcet-contacts.csv", ["Name", "Email", "Phone", "Category", "Subject", "Message", "Status", "Reply Note", "Date"], filteredContacts.map((c) => [c.name, c.email, c.phone, c.category, c.subject, c.message, c.status, c.replyNote, c.createdAt]))}>
                      <Download size={14} /> CSV
                    </button>
                  </div>
                </div>
                <div className="adm-card adm-card-scroll">
                  {filteredContacts.length === 0 ? (
                    <div className="adm-empty">No contact messages yet. Visitors can submit messages anytime at <strong>/contact</strong>.</div>
                  ) : (
                    <table className="adm-table">
                      <thead>
                        <tr><th>Sender</th><th>Category</th><th>Message</th><th>Status</th><th>Date</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                      </thead>
                      <tbody>
                        {filteredContacts.map((c) => (
                          <tr key={c.id}>
                            <td>
                              <div className="adm-person">
                                <div className="adm-avatar">{c.name?.[0]?.toUpperCase() || "?"}</div>
                                <div><b>{c.name}</b><span>{c.email}</span></div>
                              </div>
                            </td>
                            <td><Badge color="#7dd3fc">{c.category}</Badge></td>
                            <td style={{ maxWidth: 260 }}>
                              <div style={{ fontWeight: 700, color: "#f4f4f4", fontSize: 12 }}>{c.subject || "—"}</div>
                              <div style={{ color: "#8c8c8c", fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.message}</div>
                            </td>
                            <td><Badge color={contactColor[c.status] || "#8c8c8c"}>{c.status}</Badge></td>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#8c8c8c" }}>{c.createdAt}</td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 3 }}>
                                <button className="adm-ghost" style={{ padding: "5px 9px", fontSize: 11 }} onClick={() => setContactDraft({ ...c })}>Open</button>
                                <button className="adm-icon-btn danger" title="Delete" onClick={() => removeContact(c)}><Trash2 size={14} /></button>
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

            {/* ── USERS ──────────────────────────────────────────────────── */}
            {tab === "users" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Users Management</h1>
                    <p className="adm-sub">{users.length} accounts · {stats.proUsers} paid</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#6f6f6f" /><input placeholder="Search users…" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} /></div>
                    <select className="adm-select" value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
                      <option value="All">All plans</option>
                      {PLANS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                    </select>
                    <select className="adm-select" value={userStatusFilter} onChange={(e) => setUserStatusFilter(e.target.value)}>
                      <option value="All">All statuses</option>
                      {USER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button className="adm-ghost" onClick={() => exportCsv("eamcet-users.csv", ["Name", "Email", "Plan", "Expires", "Exam", "Year", "Class", "Target Rank", "Role", "Status", "Papers", "Referral Code", "Referred By", "Joined"], filteredUsers.map((u) => [u.name, u.email, u.plan, u.planExpiresAt ? new Date(u.planExpiresAt).toISOString().slice(0, 10) : "", u.examTarget, u.examYear, u.currentClass, u.targetRank || "", u.role, u.status, u.papers, u.referralCode, u.referredBy, u.joinedAt]))}>
                      <Download size={14} /> CSV
                    </button>
                  </div>
                </div>
                <div className="adm-card adm-card-scroll">
                  {filteredUsers.length === 0 ? (
                    <div className="adm-empty">No users match this filter.</div>
                  ) : (
                    <table className="adm-table">
                      <thead>
                        <tr><th>User</th><th>Plan</th><th>Onboarding</th><th>Status</th><th>Papers</th><th>Joined</th><th style={{ textAlign: "right" }}>Actions</th></tr>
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
                            <td>
                              <Badge color={planColor[u.plan] || "#8c8c8c"}>{u.plan}</Badge>
                              {u.planExpiresAt && u.plan !== "free" && (
                                <div className="adm-num" style={{ fontSize: 10, color: "#6f6f6f", marginTop: 3 }}>
                                  exp {new Date(u.planExpiresAt).toLocaleDateString()}
                                </div>
                              )}
                            </td>
                            <td style={{ fontSize: 11.5, color: "#9a9a9a" }}>
                              {u.onboardingCompleted ? (
                                <div style={{ display: "grid", gap: 2 }}>
                                  <span style={{ color: u.onboardingChoice === "ap" ? "#7dd3fc" : "#c8f751", fontWeight: 700 }}>
                                    {u.onboardingChoice === "ap" ? "AP" : "TS"} {u.examYear || ""} {u.currentClass ? `· ${u.currentClass}` : ""}
                                  </span>
                                  {u.targetRank > 0 && <span className="adm-num" style={{ fontSize: 10.5, color: "#8c8c8c" }}>Target #{u.targetRank.toLocaleString("en-IN")}</span>}
                                </div>
                              ) : <span style={{ color: "#5f5f5f" }}>—</span>}
                            </td>
                            <td><Badge color={u.status === "active" ? "#4ade80" : "#f87171"}>{u.status}</Badge></td>
                            <td className="adm-num">{u.papers}</td>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#8c8c8c" }}>{u.joinedAt || "—"}</td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 3 }}>
                                <button className="adm-icon-btn" title="Grant 30d Pro" onClick={() => grantPlan(u, "pro", 30)}><Zap size={14} color="#c8f751" /></button>
                                <button className="adm-icon-btn" title={u.status === "suspended" ? "Reactivate" : "Suspend"} onClick={() => toggleSuspend(u)}><Ban size={14} /></button>
                                <button className="adm-icon-btn" title="Edit user" onClick={() => setUserDraft({ ...u })}><Pencil size={14} /></button>
                                <button className="adm-icon-btn danger" title="Delete user" onClick={() => removeUser(u)}><Trash2 size={14} /></button>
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

            {/* ── PAYMENTS LOG ───────────────────────────────────────────── */}
            {tab === "payments" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Payments &amp; Revenue</h1>
                    <p className="adm-sub">{paymentLogs.payments.length} verified Razorpay payments · {paidUsers.length} active paid users</p>
                  </div>
                  <button className="adm-ghost" onClick={() => exportCsv("eamcet-paid-users.csv", ["Name", "Email", "Plan", "Joined"], paidUsers.map((u) => [u.name, u.email, u.plan, u.joinedAt]))}>
                    <Download size={14} /> Export CSV
                  </button>
                </div>

                {paymentLogs.payments.length > 0 ? (
                  <div className="adm-card adm-card-scroll" style={{ marginBottom: 16 }}>
                    <div className="adm-card-head"><h3>Verified Razorpay Transactions</h3></div>
                    <table className="adm-table">
                      <thead><tr><th>Payment ID</th><th>User</th><th>Plan</th><th>Amount</th><th>Coupon</th><th>Date</th></tr></thead>
                      <tbody>
                        {paymentLogs.payments.map((p) => (
                          <tr key={p.id}>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#c8f751" }}>{p.id}</td>
                            <td style={{ fontSize: 11.5 }}>{p.uid}</td>
                            <td><Badge color={planColor[p.plan] || "#8c8c8c"}>{p.plan || "—"}</Badge></td>
                            <td className="adm-num">₹{((Number(p.amount) || 0) / 100).toLocaleString("en-IN")}</td>
                            <td>{p.couponCode || "—"}</td>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#8c8c8c" }}>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="adm-banner">
                    <AlertTriangle size={15} />
                    <span>No verified Razorpay payment logs yet (or deploy updated <code>firestore.rules</code> to allow admin reads on <code>payments</code> &amp; <code>paymentOrders</code>).</span>
                  </div>
                )}

                <div className="adm-card adm-card-scroll" style={{ marginBottom: 16 }}>
                  <div className="adm-card-head"><h3>Active Paid Entitlements ({paidUsers.length})</h3></div>
                  {paidUsers.length === 0 ? (
                    <div className="adm-empty">No active paid subscribers yet.</div>
                  ) : (
                    <table className="adm-table">
                      <thead><tr><th>Student</th><th>Plan</th><th>Source</th><th>Expires</th><th>Status</th></tr></thead>
                      <tbody>
                        {paidUsers.map((u) => (
                          <tr key={u.id}>
                            <td><div className="adm-person"><div className="adm-avatar">{u.name?.[0]?.toUpperCase() || "?"}</div><div><b>{u.name}</b><span>{u.email}</span></div></div></td>
                            <td><Badge color={planColor[u.plan] || "#c8f751"}>{u.plan}</Badge></td>
                            <td><Badge color={u.hasVerifiedPayment ? "#4ade80" : "#fbbf24"}>{u.hasVerifiedPayment ? "Razorpay" : "Manual / Referral"}</Badge></td>
                            <td className="adm-num" style={{ color: "#9a9a9a" }}>{u.planExpiresAt ? new Date(u.planExpiresAt).toLocaleDateString() : "—"}</td>
                            <td><Badge color={u.status === "active" ? "#4ade80" : "#f87171"}>{u.status}</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {paymentLogs.orders.length > 0 && (
                  <div className="adm-card adm-card-scroll">
                    <div className="adm-card-head"><h3>All Payment Orders ({paymentLogs.orders.length})</h3></div>
                    <table className="adm-table">
                      <thead><tr><th>Order ID</th><th>User</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                      <tbody>
                        {paymentLogs.orders.map((o) => (
                          <tr key={o.id}>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#7dd3fc" }}>{o.id}</td>
                            <td style={{ fontSize: 11.5 }}>{o.uid}</td>
                            <td><Badge color={planColor[o.plan] || "#8c8c8c"}>{o.plan || "—"}</Badge></td>
                            <td className="adm-num">₹{((Number(o.amount) || 0) / 100).toLocaleString("en-IN")}</td>
                            <td><Badge color={o.status === "verified" ? "#4ade80" : "#fbbf24"}>{o.status || "created"}</Badge></td>
                            <td className="adm-num" style={{ color: "#8c8c8c", fontSize: 11.5 }}>{o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* ── COUPONS & PRICING ──────────────────────────────────────── */}
            {tab === "coupons" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Coupons &amp; Pricing</h1>
                    <p className="adm-sub">Manage promotional codes &amp; displayed plan pricing</p>
                  </div>
                  <button className="adm-primary" onClick={() => setCouponDraft({ code: "", type: "percent", value: 20, label: "", expiresAt: "", active: true })}>
                    <Plus size={15} /> New coupon
                  </button>
                </div>

                <div className="adm-banner">
                  <AlertTriangle size={15} />
                  <span>Note: Razorpay server-side order verification reads authoritative amounts &amp; coupons from <code>api/payments/_pricing.js</code> for payment security. Keep server codes in sync after adding/changing coupons here.</span>
                </div>

                <div className="adm-card adm-card-scroll" style={{ marginBottom: 16 }}>
                  <div className="adm-card-head"><h3>Promo Coupons (Firestore)</h3></div>
                  {(siteSettings.coupons || []).length === 0 ? (
                    <div className="adm-empty">No coupons saved in <code>config/siteSettings</code> yet. Click <strong>+ New coupon</strong> to add one.</div>
                  ) : (
                  <table className="adm-table">
                    <thead><tr><th>Code</th><th>Discount</th><th>Type</th><th>Expires</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
                    <tbody>
                      {(siteSettings.coupons || []).map((c) => (
                        <tr key={c.code}>
                          <td className="adm-num" style={{ color: "#c8f751", fontWeight: 800 }}>{c.code}</td>
                          <td>{c.label}</td>
                          <td style={{ textTransform: "capitalize" }}>{c.type}</td>
                          <td className="adm-num" style={{ color: "#8c8c8c" }}>{c.expiresAt || "No expiry"}</td>
                          <td><Badge color={c.active ? "#4ade80" : "#8c8c8c"}>{c.active ? "Active" : "Paused"}</Badge></td>
                          <td>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 3 }}>
                              <button className="adm-icon-btn" onClick={() => setCouponDraft({ ...c, origCode: c.code })}><Pencil size={14} /></button>
                              <button className="adm-icon-btn danger" onClick={() => deleteCoupon(c.code)}><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  )}
                </div>

                <div className="adm-card" style={{ padding: 18, maxWidth: 540 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 14, color: "#fff" }}>Displayed Plan Pricing (INR)</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                    <Field label="Pro Monthly (₹)">
                      <input type="number" style={inputStyle} value={siteSettings.displayProPrice} onChange={(e) => setSiteSettings({ ...siteSettings, displayProPrice: Number(e.target.value) })} />
                    </Field>
                    <Field label="Pro Annual (₹)">
                      <input type="number" style={inputStyle} value={siteSettings.displayAnnualPrice} onChange={(e) => setSiteSettings({ ...siteSettings, displayAnnualPrice: Number(e.target.value) })} />
                    </Field>
                  </div>
                  <button className="adm-primary" onClick={() => persistSiteSettings(siteSettings, "Pricing config saved")}>Save pricing config</button>
                </div>
              </>
            )}

            {/* ── REFERRALS ──────────────────────────────────────────────── */}
            {tab === "referrals" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Referrals &amp; Verified Rewards</h1>
                    <p className="adm-sub">
                      {paymentLogs.referralClaims.length} server-verified claims · {referrals.reduce((n, r) => n + r[1], 0)} attributed signups across {referrals.length} codes
                    </p>
                  </div>
                  <button className="adm-ghost" onClick={() => exportCsv("eamcet-referrals.csv", ["Code", "Signups", "Reward Tier", "Users"], referrals.map(([code, count]) => [code, count, count >= 10 ? "6 months" : count >= 5 ? "3 months" : count >= 3 ? "1 month" : "1 week", users.filter((u) => (u.referredBy || "").toUpperCase() === code).map((u) => u.name).join("; ")]))}>
                    <Download size={14} /> CSV
                  </button>
                </div>

                <div className="adm-card adm-card-scroll" style={{ marginBottom: 16 }}>
                  <div className="adm-card-head"><h3>Server-Verified Referral Claims ({paymentLogs.referralClaims.length})</h3></div>
                  {paymentLogs.referralClaims.length === 0 ? (
                    <div className="adm-empty">No server-verified referral claims yet. New claims via <code>/api/referrals/claim</code> appear here automatically.</div>
                  ) : (
                    <table className="adm-table">
                      <thead><tr><th>Referrer</th><th>Friend Joined</th><th>Code</th><th>Bonus Awarded</th><th>Date</th></tr></thead>
                      <tbody>
                        {paymentLogs.referralClaims.map((c) => (
                          <tr key={c.id || c.refereeUid}>
                            <td><b style={{ color: "#fff" }}>{c.referrerName || c.referrerUid}</b></td>
                            <td>
                              <b style={{ color: "#f4f4f4", display: "block" }}>{c.refereeName || "Student"}</b>
                              <span style={{ fontSize: 11, color: "#8c8c8c" }}>{c.refereeEmail || c.refereeUid}</span>
                            </td>
                            <td className="adm-num" style={{ color: "#c8f751", fontWeight: 700 }}>{c.referralCode}</td>
                            <td><Badge color="#4ade80">+{c.referrerDeltaDays || 0}d / friend +{c.refereeBonusDays || 7}d</Badge></td>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#8c8c8c" }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="adm-card adm-card-scroll">
                  <div className="adm-card-head"><h3>Referral Code Leaderboard</h3></div>
                  {referrals.length === 0 ? (
                    <div className="adm-empty">No referrals recorded yet.</div>
                  ) : (
                    <table className="adm-table">
                      <thead><tr><th>Referral code</th><th>Signups</th><th>Reward Tier</th><th>Users</th></tr></thead>
                      <tbody>
                        {referrals.map(([code, count]) => (
                          <tr key={code}>
                            <td className="adm-num" style={{ color: "#c8f751", fontWeight: 700 }}>{code}</td>
                            <td className="adm-num">{count}</td>
                            <td><Badge color={count >= 10 ? "#c8f751" : count >= 5 ? "#4ade80" : count >= 3 ? "#fbbf24" : "#7dd3fc"}>{count >= 10 ? "6 months" : count >= 5 ? "3 months" : count >= 3 ? "1 month" : "1 week"}</Badge></td>
                            <td style={{ fontSize: 11.5, color: "#9a9a9a" }}>{users.filter((u) => (u.referredBy || "").toUpperCase() === code).map((u) => u.name).join(", ")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            {/* ── PYQ PAPERS MANAGER (WITH JSON CONVERTER!) ──────────────── */}
            {tab === "papers" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">PYQ Papers Manager</h1>
                    <p className="adm-sub">{stats.papersLive} of {allPapers.length} papers live · {stats.customPapersCount} added/edited via Admin</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#6f6f6f" /><input placeholder="Search papers…" value={paperQuery} onChange={(e) => setPaperQuery(e.target.value)} /></div>
                    <select className="adm-select" value={paperYearFilter} onChange={(e) => setPaperYearFilter(e.target.value)}>
                      <option value="All">All years</option>
                      {paperYears.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <button className="adm-primary" onClick={() => setPaperEditor({ meta: null, questions: {} })}>
                      <FileJson size={15} /> Add / Import JSON Paper
                    </button>
                  </div>
                </div>
                <div className="adm-card adm-card-scroll">
                  <table className="adm-table">
                    <thead><tr><th>Paper</th><th>Year</th><th>Shift</th><th>Qs</th><th>Source</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
                    <tbody>
                      {filteredPapers.map((p) => {
                        const live = isPaperAvailable(p, paperOverrides);
                        return (
                          <tr key={p.id}>
                            <td>
                              <b style={{ color: "#f4f4f4", display: "block" }}>{p.label}</b>
                              <span style={{ fontSize: 10.5, color: "#6f6f6f" }}>{p.id}</span>
                            </td>
                            <td className="adm-num">{p.year}</td>
                            <td style={{ color: "#9a9a9a" }}>{p.shift}</td>
                            <td className="adm-num">{p.questions}</td>
                            <td><Badge color={p.custom ? "#7dd3fc" : "#8c8c8c"}>{p.custom ? "Custom DB" : "Built-in"}</Badge></td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 5, alignItems: "center" }}>
                                <button
                                  onClick={() => togglePaper(p)}
                                  className="adm-ghost"
                                  style={{ padding: "4px 9px", fontSize: 11, color: live ? "#4ade80" : "#8c8c8c", borderColor: live ? "rgba(74,222,128,0.35)" : "#2b2b2b" }}
                                >
                                  {live ? <><Check size={12} /> Live</> : <><Ban size={12} /> Hidden</>}
                                </button>
                                <button className="adm-icon-btn" title="Edit metadata / questions" onClick={() => openEditPaper(p)}><Pencil size={14} /></button>
                                <button className="adm-icon-btn" title="Export JSON" onClick={() => handleExportPaper(p)}><Download size={14} /></button>
                                {p.custom && (
                                  <button className="adm-icon-btn danger" title="Delete custom paper" onClick={() => handleRemoveCustomPaper(p)}><Trash2 size={14} /></button>
                                )}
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

            {/* ── VIDEO LECTURES TIMELINE ────────────────────────────────── */}
            {tab === "videos" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Video Lectures Timeline</h1>
                    <p className="adm-sub">Manage chapter-wise YouTube playlists &amp; key topic videos shown at /videos</p>
                  </div>
                  <div className="adm-toolbar">
                    <div className="adm-search"><Search size={14} color="#6f6f6f" /><input placeholder="Search chapters…" value={videoQuery} onChange={(e) => setVideoQuery(e.target.value)} /></div>
                    <select className="adm-select" value={videoSubject} onChange={(e) => setVideoSubject(e.target.value)}>
                      {Object.keys(SUBJECT_META).map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button
                      className="adm-primary"
                      onClick={() => setChapterDraft({
                        id: `${videoSubject.toLowerCase()}-ch-${Date.now().toString(36)}`,
                        order: (videoCatalog[videoSubject]?.length || 0) + 1,
                        title: "", playlistTitle: "", playlistUrl: "", estimatedTime: "2h", videos: [],
                      })}
                    >
                      <Plus size={15} /> Add chapter
                    </button>
                  </div>
                </div>
                <div className="adm-card adm-card-scroll">
                  {(videoCatalog[videoSubject] || []).length === 0 ? (
                    <div className="adm-empty">
                      <p style={{ margin: "0 0 12px" }}>No chapters saved in Firestore <code>config/videos</code> for <strong>{videoSubject}</strong> yet.</p>
                      <button
                        type="button"
                        className="adm-ghost"
                        onClick={async () => {
                          const starter = buildDefaultCatalog();
                          await saveVideoCatalog(starter);
                          setVideoCatalog(starter);
                          setToast("Loaded 45 starter chapters into Firestore");
                        }}
                      >
                        Load 45 Starter Chapter Templates
                      </button>
                    </div>
                  ) : (
                  <table className="adm-table">
                    <thead><tr><th>#</th><th>Chapter</th><th>Main Playlist</th><th>Topics</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
                    <tbody>
                      {(videoCatalog[videoSubject] || [])
                        .filter((ch) => !videoQuery.trim() || ch.title.toLowerCase().includes(videoQuery.toLowerCase()))
                        .map((ch) => {
                          const ok = parseYouTubeUrl(ch.playlistUrl).valid;
                          return (
                            <tr key={ch.id}>
                              <td className="adm-num" style={{ fontWeight: 700, color: "#8c8c8c" }}>{String(ch.order).padStart(2, "0")}</td>
                              <td style={{ fontWeight: 700, color: "#f4f4f4" }}>{ch.title}</td>
                              <td>
                                {ch.playlistUrl ? (
                                  <a href={ch.playlistUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: ok ? "#7dd3fc" : "#f87171", textDecoration: "none", fontWeight: 600 }}>
                                    {ok ? "Valid YouTube Link" : "Invalid URL"} <ExternalLink size={12} />
                                  </a>
                                ) : <span style={{ fontSize: 12, color: "#6f6f6f" }}>No link yet</span>}
                              </td>
                              <td><Badge color="#a78bfa">{(ch.videos || []).length} videos</Badge></td>
                              <td>
                                <div style={{ display: "flex", justifyContent: "flex-end", gap: 5 }}>
                                  <button className="adm-ghost" style={{ padding: "5px 10px", fontSize: 11.5 }} onClick={() => setChapterDraft({ ...ch, videos: [...(ch.videos || []).map((v) => ({ ...v }))] })}>
                                    <Pencil size={12} /> Manage Links
                                  </button>
                                  <button className="adm-icon-btn danger" onClick={() => deleteChapter(ch)} title="Delete chapter"><Trash2 size={14} /></button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                  )}
                </div>
              </>
            )}

            {/* ── RESOURCES & PDF APPROVALS ──────────────────────────────── */}
            {tab === "resources" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Resource PDFs &amp; Approvals</h1>
                    <p className="adm-sub">Publish official PDFs, approve student submissions &amp; track live readers</p>
                  </div>
                </div>
                <ResourcesManager
                  resources={resources}
                  presence={readerPresence}
                  onChange={setResources}
                  setToast={setToast}
                  currentUser={currentUser}
                />
              </>
            )}

            {/* ── FLASHCARDS MANAGER ─────────────────────────────────────── */}
            {tab === "flashcards" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Flashcards Manager</h1>
                    <p className="adm-sub">Add chapters, edit cards, or bulk import/export JSON — synced live to /flashcards</p>
                  </div>
                </div>
                <FlashcardsManager
                  customDecks={customFlashcards}
                  onUpdate={setCustomFlashcards}
                  setToast={setToast}
                />
              </>
            )}

            {/* ── NOTIFICATIONS ──────────────────────────────────────────── */}
            {tab === "notifications" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Notifications &amp; Announcements</h1>
                    <p className="adm-sub">{sentCount} live · {notifs.length} total</p>
                  </div>
                  <button className="adm-primary" onClick={() => setNotifDraft({ title: "", body: "", type: "info", audience: "all", link: "", expiresAt: "", published: true })}>
                    <Plus size={15} /> New notification
                  </button>
                </div>
                <div className="adm-card adm-card-scroll">
                  {notifs.length === 0 ? (
                    <div className="adm-empty">No notifications yet.</div>
                  ) : (
                    <table className="adm-table">
                      <thead><tr><th>Notification</th><th>Type</th><th>Audience</th><th>Status</th><th>Sent</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
                      <tbody>
                        {notifs.map((n) => (
                          <tr key={n.id}>
                            <td>
                              <div className="adm-person">
                                <div className="adm-avatar" style={{ background: `${notifType(n.type).color}20`, color: notifType(n.type).color }}><Bell size={14} /></div>
                                <div><b>{n.title}</b><span>{n.body ? n.body.slice(0, 52) : "—"}</span></div>
                              </div>
                            </td>
                            <td><Badge color={notifType(n.type).color}>{notifType(n.type).label}</Badge></td>
                            <td style={{ fontSize: 11.5, color: "#9a9a9a" }}>{notifAudience(n.audience).label}</td>
                            <td>
                              {n.published && n.expiresAt && n.expiresAt <= Date.now()
                                ? <Badge color="#fbbf24">Expired</Badge>
                                : <Badge color={n.published ? "#4ade80" : "#8c8c8c"}>{n.published ? "Sent" : "Draft"}</Badge>}
                            </td>
                            <td className="adm-num" style={{ fontSize: 11.5, color: "#8c8c8c" }}>{n.sentAt ? new Date(n.sentAt).toLocaleDateString() : "—"}</td>
                            <td>
                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 3 }}>
                                <button className="adm-icon-btn" title={n.published ? "Unpublish" : "Send"} onClick={() => togglePublish(n)}>{n.published ? <Ban size={14} /> : <Send size={14} />}</button>
                                <button className="adm-icon-btn" onClick={() => setNotifDraft({ ...n, expiresAt: n.expiresAt ? new Date(n.expiresAt).toISOString().slice(0, 10) : "" })}><Pencil size={14} /></button>
                                <button className="adm-icon-btn danger" onClick={() => removeNotif(n)}><Trash2 size={14} /></button>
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

            {tab === "feedback" && (
              <FeedbackAdminTab items={feedbackItems} setItems={setFeedbackItems} onToast={setToast} />
            )}

            {/* ── SETTINGS & SITE CONFIG ─────────────────────────────────── */}
            {tab === "settings" && (
              <>
                <div className="adm-head">
                  <div>
                    <h1 className="adm-title">Settings &amp; Site Config</h1>
                    <p className="adm-sub">Global banners, support contacts, backups, and Firebase admin access</p>
                  </div>
                </div>
                <div style={{ display: "grid", gap: 16, maxWidth: 720 }}>
                  <div className="adm-card" style={{ padding: 18, display: "grid", gap: 13 }}>
                    <h3 style={{ margin: 0, fontSize: 14, color: "#fff", display: "flex", alignItems: "center", gap: 7 }}><Megaphone size={15} color="#c8f751" /> Site Banner &amp; Support Info</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Field label="Support Email (shown on /contact)">
                        <input style={inputStyle} value={siteSettings.supportEmail || ""} onChange={(e) => setSiteSettings({ ...siteSettings, supportEmail: e.target.value })} />
                      </Field>
                      <Field label="WhatsApp Number (optional)">
                        <input style={inputStyle} placeholder="+91 98765 43210" value={siteSettings.whatsappNumber || ""} onChange={(e) => setSiteSettings({ ...siteSettings, whatsappNumber: e.target.value })} />
                      </Field>
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
                      <input type="checkbox" checked={!!siteSettings.announcementEnabled} onChange={(e) => setSiteSettings({ ...siteSettings, announcementEnabled: e.target.checked })} />
                      Enable top announcement banner
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "1.5fr 0.8fr", gap: 12 }}>
                      <Field label="Banner Message">
                        <input style={inputStyle} value={siteSettings.announcementText || ""} onChange={(e) => setSiteSettings({ ...siteSettings, announcementText: e.target.value })} />
                      </Field>
                      <Field label="Banner Link">
                        <input style={inputStyle} value={siteSettings.announcementLink || ""} onChange={(e) => setSiteSettings({ ...siteSettings, announcementLink: e.target.value })} />
                      </Field>
                    </div>
                    <div>
                      <button className="adm-primary" onClick={() => persistSiteSettings(siteSettings, "Site settings saved")}>Save site settings</button>
                    </div>
                  </div>

                  <div className="adm-card" style={{ padding: 18, display: "grid", gap: 13 }}>
                    <h3 style={{ margin: 0, fontSize: 14, color: "#fff", display: "flex", alignItems: "center", gap: 7 }}><Star size={15} color="#c8f751" /> Engagement Feedback Popup</h3>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
                      <input type="checkbox" checked={siteSettings.feedbackEnabled !== false} onChange={(e) => setSiteSettings({ ...siteSettings, feedbackEnabled: e.target.checked })} />
                      Show smart review / problem popup to engaged visitors (never during exams)
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                      <Field label="Min Visits">
                        <input type="number" min={1} max={30} style={inputStyle} value={siteSettings.feedbackMinSessions ?? 3} onChange={(e) => setSiteSettings({ ...siteSettings, feedbackMinSessions: Number(e.target.value) || 3 })} />
                      </Field>
                      <Field label="Min Active Secs">
                        <input type="number" min={30} max={1800} style={inputStyle} value={siteSettings.feedbackMinActiveSeconds ?? 180} onChange={(e) => setSiteSettings({ ...siteSettings, feedbackMinActiveSeconds: Number(e.target.value) || 180 })} />
                      </Field>
                      <Field label="Dismiss Cooldown (d)">
                        <input type="number" min={1} max={90} style={inputStyle} value={siteSettings.feedbackDismissDays ?? 7} onChange={(e) => setSiteSettings({ ...siteSettings, feedbackDismissDays: Number(e.target.value) || 7 })} />
                      </Field>
                    </div>
                    <div>
                      <button className="adm-primary" onClick={() => persistSiteSettings(siteSettings, "Feedback popup settings saved")}>Save popup settings</button>
                    </div>
                  </div>

                  <div className="adm-card" style={{ padding: 18, display: "grid", gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 14, color: "#fff", display: "flex", alignItems: "center", gap: 7 }}><Database size={15} color="#7dd3fc" /> Database Backup &amp; Sync</h3>
                    <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                      <button className="adm-primary" onClick={downloadFullBackup}><Download size={14} /> Download full JSON backup</button>
                      <button className="adm-ghost" onClick={() => loadAll()} disabled={refreshing}><RefreshCw size={14} /> Reload all collections</button>
                    </div>
                    <p style={{ margin: 0, fontSize: 11.5, color: "#8c8c8c" }}>
                      Exports users, leads, contacts, customPapers, paperOverrides, notifications, videos, flashcards, siteSettings &amp; payment logs.
                    </p>
                  </div>

                  <div className="adm-card" style={{ padding: 18, display: "grid", gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 14, color: "#fff", display: "flex", alignItems: "center", gap: 7 }}><Lock size={15} color="#c8f751" /> Secure Admin Claim Setup</h3>
                    <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.65, color: "#9a9a9a" }}>
                      Admin credentials are <strong style={{ color: "#f4f4f4" }}>never</strong> hardcoded in frontend code. Grant or update the Firebase <code>admin: true</code> custom claim locally using the script in your repo:
                    </p>
                    <code className="adm-code">
                      $env:FIREBASE_SERVICE_ACCOUNT_JSON=&apos;...&apos;; $env:ADMIN_PASSWORD=&apos;YOUR_PASSWORD&apos;; node scripts/set-admin-claim.mjs dhanushmathe@gmail.com grant
                    </code>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* ── MODALS ──────────────────────────────────────────────────────────── */}
      {paperEditor && (
        <PaperEditorModal
          initialMeta={paperEditor.meta}
          initialQuestions={paperEditor.questions}
          onClose={() => setPaperEditor(null)}
          onSave={handleSavePaper}
        />
      )}

      {contactDraft && (
        <Modal
          title={`Ticket · ${contactDraft.category}`}
          onClose={() => setContactDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => convertContactToLead(contactDraft)}>Convert to Lead</button>
            <a className="adm-ghost" href={`mailto:${contactDraft.email}?subject=${encodeURIComponent(`Re: ${contactDraft.subject || "EAMCET Pro Support"}`)}`}><Mail size={13} /> Reply by Email</a>
            <button className="adm-primary" onClick={saveContact}>Save Ticket</button>
          </>}
        >
          <Field label="From"><div style={{ fontSize: 13, color: "#fff", fontWeight: 700 }}>{contactDraft.name}</div><div style={{ fontSize: 11.5, color: "#8c8c8c" }}>{contactDraft.email} {contactDraft.phone ? `· ${contactDraft.phone}` : ""}</div></Field>
          <Field label="Status">
            <select style={inputStyle} value={contactDraft.status} onChange={(e) => setContactDraft({ ...contactDraft, status: e.target.value })}>
              {CONTACT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <div className="full">
            <Field label="Subject"><div style={{ fontSize: 13.5, fontWeight: 700, color: "#f4f4f4" }}>{contactDraft.subject || "—"}</div></Field>
          </div>
          <div className="full">
            <Field label="Message">
              <div style={{ background: "#0e0e0e", border: "1px solid #262626", borderRadius: 10, padding: 12, fontSize: 13, lineHeight: 1.65, color: "#d4d4d4", whiteSpace: "pre-wrap" }}>
                {contactDraft.message}
              </div>
            </Field>
          </div>
          <div className="full">
            <Field label="Internal Admin Note">
              <textarea style={{ ...inputStyle, minHeight: 74, resize: "vertical" }} placeholder="Track follow-up or resolution details…" value={contactDraft.replyNote || ""} onChange={(e) => setContactDraft({ ...contactDraft, replyNote: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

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
          <Field label="Referred by"><input style={inputStyle} value={userDraft.referredBy || ""} onChange={(e) => setUserDraft({ ...userDraft, referredBy: e.target.value })} /></Field>
          <div className="full" style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 6 }}>
            <button type="button" className="adm-ghost" onClick={() => grantPlan(userDraft, "pro", 30)}><Zap size={12} /> Grant Pro (30d)</button>
            <button type="button" className="adm-ghost" onClick={() => grantPlan(userDraft, "annual", 365)}><Crown size={12} /> Grant Annual (365d)</button>
          </div>
        </Modal>
      )}

      {couponDraft && (
        <Modal
          title={couponDraft.origCode ? "Edit coupon" : "New coupon"}
          onClose={() => setCouponDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => setCouponDraft(null)}>Cancel</button>
            <button className="adm-primary" onClick={saveCoupon}>Save coupon</button>
          </>}
        >
          <Field label="Code"><input style={inputStyle} value={couponDraft.code} onChange={(e) => setCouponDraft({ ...couponDraft, code: e.target.value.toUpperCase() })} placeholder="EAMCET25" /></Field>
          <Field label="Type">
            <select style={inputStyle} value={couponDraft.type} onChange={(e) => setCouponDraft({ ...couponDraft, type: e.target.value })}>
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat (₹)</option>
            </select>
          </Field>
          <Field label="Value"><input type="number" style={inputStyle} value={couponDraft.value} onChange={(e) => setCouponDraft({ ...couponDraft, value: Number(e.target.value) })} /></Field>
          <Field label="Expires (optional)"><input type="date" style={inputStyle} value={couponDraft.expiresAt || ""} onChange={(e) => setCouponDraft({ ...couponDraft, expiresAt: e.target.value })} /></Field>
          <div className="full"><Field label="Label"><input style={inputStyle} value={couponDraft.label} onChange={(e) => setCouponDraft({ ...couponDraft, label: e.target.value })} placeholder="25% off launch offer" /></Field></div>
          <div className="full">
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
              <input type="checkbox" checked={couponDraft.active !== false} onChange={(e) => setCouponDraft({ ...couponDraft, active: e.target.checked })} />
              Coupon active
            </label>
          </div>
        </Modal>
      )}

      {chapterDraft && (
        <Modal
          title={`${videoSubject} · ${chapterDraft.title || "New Chapter"}`}
          maxWidth={640}
          onClose={() => setChapterDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => setChapterDraft(null)}>Cancel</button>
            <button className="adm-primary" onClick={saveChapterVideos}>Save &amp; Sync</button>
          </>}
        >
          <Field label="Chapter Title"><input style={inputStyle} value={chapterDraft.title} onChange={(e) => setChapterDraft({ ...chapterDraft, title: e.target.value })} placeholder="e.g. Kinematics" /></Field>
          <Field label="Est. Duration"><input style={inputStyle} value={chapterDraft.estimatedTime || ""} onChange={(e) => setChapterDraft({ ...chapterDraft, estimatedTime: e.target.value })} placeholder="2h 15m" /></Field>
          <div className="full"><Field label="Main Playlist Title"><input style={inputStyle} value={chapterDraft.playlistTitle || ""} onChange={(e) => setChapterDraft({ ...chapterDraft, playlistTitle: e.target.value })} /></Field></div>
          <div className="full">
            <Field label="Main YouTube Playlist or Video URL"><input style={inputStyle} value={chapterDraft.playlistUrl || ""} onChange={(e) => setChapterDraft({ ...chapterDraft, playlistUrl: e.target.value })} placeholder="https://www.youtube.com/playlist?list=..." /></Field>
            {chapterDraft.playlistUrl && (
              <div style={{ fontSize: 11, fontWeight: 700, marginTop: 5, color: parseYouTubeUrl(chapterDraft.playlistUrl).valid ? "#4ade80" : "#f87171" }}>
                {parseYouTubeUrl(chapterDraft.playlistUrl).valid ? "✓ Valid YouTube embed link" : "✕ Invalid YouTube URL"}
              </div>
            )}
          </div>
          <div className="full" style={{ borderTop: "1px solid #222", paddingTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#cfcfcf" }}>Topic Videos ({(chapterDraft.videos || []).length})</span>
              <button
                type="button"
                className="adm-ghost"
                style={{ padding: "5px 10px" }}
                onClick={() => setChapterDraft({ ...chapterDraft, videos: [...(chapterDraft.videos || []), { id: `${chapterDraft.id}-v-${Date.now().toString(36)}`, title: "", url: "", duration: "20 min", tag: "Important" }] })}
              >
                <Plus size={12} /> Add Video
              </button>
            </div>
            <div style={{ display: "grid", gap: 9 }}>
              {(chapterDraft.videos || []).map((v, vi) => (
                <div key={v.id} style={{ background: "#1b1b1b", border: "1px solid #2b2b2b", borderRadius: 11, padding: 10, display: "grid", gap: 7 }}>
                  <div style={{ display: "flex", gap: 7 }}>
                    <input style={{ ...inputStyle, padding: "7px 10px" }} placeholder="Topic title" value={v.title} onChange={(e) => { const list = [...chapterDraft.videos]; list[vi] = { ...list[vi], title: e.target.value }; setChapterDraft({ ...chapterDraft, videos: list }); }} />
                    <button type="button" className="adm-icon-btn danger" onClick={() => setChapterDraft({ ...chapterDraft, videos: chapterDraft.videos.filter((_, i) => i !== vi) })}><Trash2 size={14} /></button>
                  </div>
                  <input style={{ ...inputStyle, padding: "7px 10px" }} placeholder="YouTube URL" value={v.url} onChange={(e) => { const list = [...chapterDraft.videos]; list[vi] = { ...list[vi], url: e.target.value }; setChapterDraft({ ...chapterDraft, videos: list }); }} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                    <input style={{ ...inputStyle, padding: "6px 10px" }} placeholder="Duration" value={v.duration || ""} onChange={(e) => { const list = [...chapterDraft.videos]; list[vi] = { ...list[vi], duration: e.target.value }; setChapterDraft({ ...chapterDraft, videos: list }); }} />
                    <select style={{ ...inputStyle, padding: "6px 10px" }} value={v.tag || "Important"} onChange={(e) => { const list = [...chapterDraft.videos]; list[vi] = { ...list[vi], tag: e.target.value }; setChapterDraft({ ...chapterDraft, videos: list }); }}>
                      {VIDEO_TAGS.map((t) => <option key={t.id} value={t.id}>{t.id}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {notifDraft && (
        <Modal
          title={notifDraft.id ? "Edit notification" : "New notification"}
          onClose={() => setNotifDraft(null)}
          footer={<>
            <button className="adm-ghost" onClick={() => setNotifDraft(null)}>Cancel</button>
            <button className="adm-primary" onClick={saveNotif}>{notifDraft.id ? "Save changes" : (notifDraft.published ? "Send notification" : "Save draft")}</button>
          </>}
        >
          <div className="full"><Field label="Title"><input style={inputStyle} autoFocus value={notifDraft.title} onChange={(e) => setNotifDraft({ ...notifDraft, title: e.target.value })} placeholder="New 2026 mock paper is live!" /></Field></div>
          <div className="full"><Field label="Message"><textarea style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} value={notifDraft.body} onChange={(e) => setNotifDraft({ ...notifDraft, body: e.target.value })} /></Field></div>
          <Field label="Type"><select style={inputStyle} value={notifDraft.type} onChange={(e) => setNotifDraft({ ...notifDraft, type: e.target.value })}>{NOTIF_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
          <Field label="Audience"><select style={inputStyle} value={notifDraft.audience} onChange={(e) => setNotifDraft({ ...notifDraft, audience: e.target.value })}>{NOTIF_AUDIENCES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></Field>
          <Field label="Link (optional)"><input style={inputStyle} value={notifDraft.link} onChange={(e) => setNotifDraft({ ...notifDraft, link: e.target.value })} placeholder="/papers" /></Field>
          <Field label="Expires (optional)"><input type="date" style={inputStyle} value={notifDraft.expiresAt || ""} onChange={(e) => setNotifDraft({ ...notifDraft, expiresAt: e.target.value })} /></Field>
          <div className="full">
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
              <input type="checkbox" checked={!!notifDraft.published} onChange={(e) => setNotifDraft({ ...notifDraft, published: e.target.checked })} />
              Publish immediately to students
            </label>
          </div>
        </Modal>
      )}

      {toast && <div className="adm-toast">{toast}</div>}
    </div>
  );
}
