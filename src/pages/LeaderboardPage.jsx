import { useState, useMemo, useEffect } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { Flame, Trophy, Target, Zap, User, TrendingUp, Medal, Crown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { getTodayStr } from "../lib/utils.js";

import { FAKE_STUDENTS } from "../data/mockLeaderboard.js";

const C = {
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
};

function LeaderboardPage({ user, streak, accuracy, sessions }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [tab, setTab] = useState("accuracy");
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(1);
  const rowsPerPage = 20;

  // Reset page when refresh happens or tab changes
  useEffect(() => {
    setPage(1);
  }, [refreshKey, tab]);

  // Real-time Firestore listener
  useState(() => {
    if (!window._firebaseDb) { setLoading(false); return; }
    setLoading(true);
    setFetchError(null);
    try {
      const q = collection(window._firebaseDb, "leaderboard");
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRows(data);
        setLoading(false);
      }, (error) => {
        console.error("Leaderboard real-time fetch failed:", error);
        setFetchError(error.message || "Failed to load rankings");
        setLoading(false);
      });
      return () => unsubscribe();
    } catch (e) {
      console.error("Leaderboard setup failed:", e);
      setFetchError(e.message || "Failed to setup rankings");
      setLoading(false);
    }
  }, [refreshKey]);

  const totalPapers = sessions ? sessions.length : 0;

  const sorted = useMemo(() => {
    const allRows = [...rows, ...FAKE_STUDENTS];
    // Filter out duplicates if a user somehow has a duplicate uid
    const uniqueRows = Array.from(new Map(allRows.map(r => [r.uid, r])).values());

    const hasMyRow = uniqueRows.some(r => r.uid === user?.uid);
    if (totalPapers > 0 && !hasMyRow && user?.uid) {
      uniqueRows.push({ uid: user.uid, name: user.name || "You", streak, accuracy, papers: totalPapers, lastActive: getTodayStr() });
    }

    return uniqueRows.sort((a, b) =>
      tab === "streak"
        ? (b.streak || 0) - (a.streak || 0) || (b.accuracy || 0) - (a.accuracy || 0)
        : (b.accuracy || 0) - (a.accuracy || 0) || (b.streak || 0) - (a.streak || 0)
    );
  }, [rows, user, tab, totalPapers, streak, accuracy]);

  const isFirebaseConnected = typeof window !== "undefined" && !!window._firebaseDb;

  const myIndex = sorted.findIndex(r => r.uid === user?.uid);
  const myRank = myIndex !== -1 ? myIndex + 1 : '—';
  const myData = myIndex !== -1 ? sorted[myIndex] : null;

  const totalPages = Math.ceil(sorted.length / rowsPerPage);
  const paginatedRows = sorted.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", paddingBottom: 40, color: C.text, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
      <style>{`
        @keyframes lbRowIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes lbPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

        .lb-row {
          animation: lbRowIn 0.3s ease both;
          display: flex; align-items: center; gap: 14px;
          padding: 13px 16px; border-radius: 14px;
          background: ${C.cardSoft}; border: 1px solid ${C.border};
          transition: border-color 0.18s, transform 0.18s, background 0.18s;
        }
        .lb-row:hover { transform: translateY(-2px); border-color: #3d3d3d; background: #181818; }
        .lb-row.you { background: rgba(200,247,81,0.06); border-color: rgba(200,247,81,0.35); }

        .lb-tab {
          padding: 8px 15px; border-radius: 9px; border: none; cursor: pointer;
          font-family: 'Plus Jakarta Sans',sans-serif; font-size: 12.5px; font-weight: 700;
          display: flex; align-items: center; gap: 6px; transition: all 0.18s;
          background: transparent; color: ${C.muted};
        }
        .lb-tab.active { background: ${C.lime}; color: #0b0b0b; }

        .page-btn {
          padding: 8px 15px; border-radius: 20px; border: 1px solid ${C.border};
          background: ${C.cardSoft}; color: ${C.text}; font-family: 'Plus Jakarta Sans',sans-serif;
          font-size: 12.5px; font-weight: 600; cursor: pointer; transition: all 0.2s;
          display: flex; align-items: center; gap: 6px;
        }
        .page-btn:hover:not(:disabled) { border-color: #3d3d3d; background: #1e1e1e; }
        .page-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .rank-badge-1 { background: ${C.lime}; color: #0b0b0b; box-shadow: 0 0 16px rgba(200,247,81,0.35); }
        .rank-badge-2 { background: #d8d8d8; color: #0b0b0b; }
        .rank-badge-3 { background: #b98a55; color: #0b0b0b; }
        .rank-badge-default { background: #232323; color: ${C.muted}; border: 1px solid #2e2e2e; }

        .stats-col { text-align: center; min-width: 58px; }
        .stats-val { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; gap: 4px; }
        .stats-lbl { font-size: 9px; font-weight: 700; color: ${C.faint}; letter-spacing: 0.6px; margin-top: 2px; }

        .lb-divider { width: 1px; height: 22px; background: #2c2c2c; }

        @media (max-width: 640px) {
          .lb-row { padding: 11px 12px; gap: 10px; border-radius: 12px; }
          .stats-col { min-width: 46px; }
          .stats-val { font-size: 12.5px; }
          .hide-on-mobile { display: none !important; }
        }
        @media (max-width: 420px) {
          .stats-col { min-width: 42px; }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 13, background: C.lime, color: "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Trophy size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, color: C.text, fontSize: 23, fontWeight: 800, letterSpacing: -0.7 }}>Leaderboard</h1>
            <p style={{ margin: "3px 0 0", color: C.muted, fontSize: 12.5 }}>Live performance rankings across the state.</p>
          </div>
        </div>
        <button
          onClick={() => setRefreshKey(k => k + 1)}
          style={{
            display: "flex", alignItems: "center", gap: 6, padding: "8px 14px",
            borderRadius: 99, border: `1px solid ${C.border}`, background: C.cardSoft,
            color: C.muted, fontSize: 12, fontWeight: 600, cursor: "pointer",
            fontFamily: "'Plus Jakarta Sans',sans-serif", transition: "all 0.2s",
          }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Status */}
      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 11px", borderRadius: 99, marginBottom: 18, background: C.cardSoft, border: `1px solid ${isFirebaseConnected ? "rgba(200,247,81,0.28)" : "rgba(251,191,119,0.28)"}` }}>
        <div style={{ width: 7, height: 7, borderRadius: "50%", background: isFirebaseConnected ? C.lime : "#fbbf77", animation: "lbPulse 2s ease infinite" }} />
        <span style={{ fontSize: 10.5, fontWeight: 700, color: isFirebaseConnected ? C.lime : "#fbbf77" }}>
          {isFirebaseConnected ? "Live network active" : "Local preview mode"}
        </span>
      </div>

      {/* Your performance */}
      {totalPapers > 0 || myIndex !== -1 ? (
        <div style={{
          background: "linear-gradient(135deg, #1f2610 0%, #151515 65%)",
          border: "1px solid rgba(200,247,81,0.25)", borderRadius: 20, padding: 20,
          marginBottom: 20, position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", top: -30, right: -20, opacity: 0.07, transform: "rotate(15deg)", pointerEvents: "none" }}>
            <Crown size={140} color={C.lime} />
          </div>

          <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.lime, color: "#0b0b0b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <User size={20} />
            </div>
            <div>
              <div style={{ color: C.text, fontSize: 14.5, fontWeight: 800 }}>Your performance</div>
              <div style={{ color: C.muted, fontSize: 11.5, marginTop: 2 }}>Keep solving papers to climb the ranks.</div>
            </div>
          </div>

          <div style={{ position: "relative", display: "flex", flexWrap: "wrap", gap: 10 }}>
            <div style={{ flex: "1 1 140px", background: "rgba(200,247,81,0.08)", border: "1px solid rgba(200,247,81,0.2)", borderRadius: 14, padding: "13px 16px" }}>
              <div style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: 1, color: C.faint, fontWeight: 700, marginBottom: 5 }}>State rank</div>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "'Space Grotesk',sans-serif", color: C.lime, lineHeight: 1, display: "flex", alignItems: "baseline", gap: 5 }}>
                #{myRank} <span style={{ fontSize: 12, fontWeight: 600, color: C.faint }}>/ {sorted.length}</span>
              </div>
            </div>
            <div style={{ flex: "1 1 110px", background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 14, padding: "13px 16px" }}>
              <div style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: 1, color: C.faint, fontWeight: 700, marginBottom: 5, display: "flex", alignItems: "center", gap: 4 }}>
                <Target size={11} /> Accuracy
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Space Grotesk',sans-serif", color: C.text }}>{totalPapers > 0 ? accuracy : (myData?.accuracy ?? 0)}%</div>
            </div>
            <div style={{ flex: "1 1 110px", background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 14, padding: "13px 16px" }}>
              <div style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: 1, color: C.faint, fontWeight: 700, marginBottom: 5, display: "flex", alignItems: "center", gap: 4 }}>
                <Flame size={11} /> Streak
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Space Grotesk',sans-serif", color: C.text }}>{totalPapers > 0 ? streak : (myData?.streak ?? 0)}</div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{
          background: C.cardSoft, border: "1px dashed #333", borderRadius: 20,
          padding: 24, marginBottom: 20, textAlign: "center",
        }}>
          <div style={{ display: "inline-flex", padding: 11, borderRadius: "50%", background: "#232323", marginBottom: 10 }}>
            <TrendingUp size={20} color={C.lime} />
          </div>
          <h3 style={{ margin: "0 0 6px", color: C.text, fontSize: 15, fontWeight: 700 }}>Start your journey</h3>
          <p style={{ margin: 0, color: C.muted, fontSize: 12.5 }}>Complete your first paper to get ranked on the state leaderboard.</p>
        </div>
      )}

      {/* Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
        <h3 style={{ margin: 0, fontSize: 16, color: C.text, fontWeight: 800, letterSpacing: -0.3 }}>Top performers</h3>
        <div style={{ display: "flex", gap: 3, background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 12, padding: 3 }}>
          {[{ id: "accuracy", label: "Accuracy", icon: <Target size={13} /> }, { id: "streak", label: "Streak", icon: <Flame size={13} /> }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`lb-tab ${tab === t.id ? "active" : ""}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {fetchError && !loading && (
        <div style={{ background: "rgba(240,135,135,0.08)", border: "1px solid rgba(240,135,135,0.25)", borderRadius: 12, padding: "12px 16px", marginBottom: 18, color: "#f08787", fontSize: 12, display: "flex", alignItems: "center", gap: 9, fontWeight: 500 }}>
          <Zap size={14} /> {fetchError} — showing preview rankings.
        </div>
      )}

      {/* Rows */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 60, background: C.card, borderRadius: 20, border: `1px solid ${C.border}` }}>
          <div style={{ width: 36, height: 36, border: "3px solid #262626", borderTop: `3px solid ${C.lime}`, borderRadius: "50%", margin: "0 auto 14px", animation: "spin 0.8s linear infinite" }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: C.muted, fontSize: 13, fontWeight: 500, margin: 0 }}>Syncing live leaderboard…</p>
        </div>
      ) : sorted.length === 0 ? (
        <div style={{ textAlign: "center", padding: "50px 20px", background: C.card, border: "1px dashed #333", borderRadius: 20 }}>
          <Trophy size={40} color="#333" />
          <p style={{ color: C.muted, fontSize: 14, fontWeight: 600, margin: "14px 0 4px" }}>No rankings yet</p>
          <p style={{ color: C.faint, fontSize: 12, margin: 0 }}>Be the first to claim the top spot.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {paginatedRows.map((student, mapIndex) => {
            const i = (page - 1) * rowsPerPage + mapIndex;
            const isYou = user?.uid && student.uid === user?.uid;

            let badgeClass = "rank-badge-default";
            let badgeContent = i + 1;
            if (i === 0) { badgeClass = "rank-badge-1"; badgeContent = <Medal size={15} />; }
            else if (i === 1) { badgeClass = "rank-badge-2"; badgeContent = <Medal size={15} />; }
            else if (i === 2) { badgeClass = "rank-badge-3"; badgeContent = <Medal size={15} />; }

            return (
              <div key={student.id || student.uid || i} className={`lb-row ${isYou ? "you" : ""}`} style={{ animationDelay: `${mapIndex * 0.02}s` }}>
                <div className={badgeClass} style={{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700 }}>
                  {badgeContent}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: C.text, fontSize: 13.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                    {student.name || "Anonymous student"}
                    {isYou && (
                      <span style={{ fontSize: 8.5, color: "#0b0b0b", background: C.lime, padding: "1px 7px", borderRadius: 99, fontWeight: 800, letterSpacing: 0.5 }}>
                        YOU
                      </span>
                    )}
                  </div>
                  <div style={{ color: C.faint, fontSize: 10.5, marginTop: 3, display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: isYou || student.lastActive === "Today" ? C.lime : "#3a3a3a" }} />
                    Active {student.lastActive || "—"}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 16, flexShrink: 0, alignItems: "center" }}>
                  <div className="stats-col">
                    <div className="stats-val" style={{ color: "#fb923c" }}>{student.streak ?? 0} <Flame size={11} strokeWidth={3} /></div>
                    <div className="stats-lbl">STREAK</div>
                  </div>
                  <div className="lb-divider" />
                  <div className="stats-col">
                    <div className="stats-val" style={{ color: C.lime }}>{student.accuracy ?? 0}%</div>
                    <div className="stats-lbl">ACCURACY</div>
                  </div>
                  <div className="lb-divider hide-on-mobile" />
                  <div className="stats-col hide-on-mobile">
                    <div className="stats-val" style={{ color: "#7dd3fc" }}>{student.papers ?? 0}</div>
                    <div className="stats-lbl">PAPERS</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && sorted.length > rowsPerPage && (
        <div style={{ marginTop: 20, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <p style={{ margin: 0, color: C.faint, fontSize: 12 }}>
            Showing <b style={{ color: C.text }}>{(page - 1) * rowsPerPage + 1}</b>–<b style={{ color: C.text }}>{Math.min(page * rowsPerPage, sorted.length)}</b> of <b style={{ color: C.text }}>{sorted.length}</b>
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft size={14} /> Prev
            </button>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 9, background: C.cardSoft, border: `1px solid ${C.border}`, fontSize: 12, fontWeight: 700, color: C.lime, fontFamily: "'Space Grotesk',sans-serif" }}>
              {page}
            </div>
            <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default LeaderboardPage;
