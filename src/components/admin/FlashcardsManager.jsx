import { useState } from "react";
import { Plus, Trash2, Save, Download, Upload, Layers } from "lucide-react";
import { FLASHCARDS } from "../../data/flashcards.js";
import { saveCustomFlashcards, mergeFlashcards } from "../../lib/siteStore.js";

const inputStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid #2b2b2b",
  fontSize: 12.5, fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#f4f4f4",
  outline: "none", background: "#0f0f0f", boxSizing: "border-box",
};

export default function FlashcardsManager({ customDecks, onUpdate, setToast }) {
  const [subject, setSubject] = useState("Physics");
  const [selectedChapter, setSelectedChapter] = useState("");
  const [newChapterName, setNewChapterName] = useState("");
  const [draftCard, setDraftCard] = useState({ q: "", a: "" });
  const [saving, setSaving] = useState(false);

  const merged = mergeFlashcards(FLASHCARDS, customDecks || {});
  const chapters = merged[subject] || [];
  const activeChapter = chapters.find((c) => c.chapter === selectedChapter) || chapters[0];

  const persist = async (nextDecks, msg) => {
    setSaving(true);
    try {
      await saveCustomFlashcards(nextDecks);
      onUpdate(nextDecks);
      setToast(msg);
    } catch (e) {
      setToast("Could not save flashcards — check Firestore rules");
    } finally {
      setSaving(false);
    }
  };

  const addChapter = async () => {
    const name = newChapterName.trim();
    if (!name) return;
    const next = { ...(customDecks || {}) };
    const list = Array.isArray(next[subject]) ? [...next[subject]] : [];
    if (chapters.some((c) => c.chapter.toLowerCase() === name.toLowerCase())) {
      setToast("Chapter already exists");
      return;
    }
    list.push({ chapter: name, cards: [] });
    next[subject] = list;
    await persist(next, `Added "${name}" chapter`);
    setNewChapterName("");
    setSelectedChapter(name);
  };

  const addCard = async () => {
    if (!activeChapter || !draftCard.q.trim() || !draftCard.a.trim()) {
      setToast("Enter both front (question) and back (answer)");
      return;
    }
    const next = { ...(customDecks || {}) };
    const list = Array.isArray(next[subject]) ? [...next[subject]] : [];
    const idx = list.findIndex((c) => c.chapter.toLowerCase() === activeChapter.chapter.toLowerCase());
    const cardObj = { q: draftCard.q.trim(), a: draftCard.a.trim() };
    if (idx >= 0) {
      list[idx] = { ...list[idx], cards: [...(list[idx].cards || []), cardObj] };
    } else {
      list.push({ chapter: activeChapter.chapter, cards: [...(activeChapter.cards || []), cardObj] });
    }
    next[subject] = list;
    await persist(next, "Flashcard added & synced");
    setDraftCard({ q: "", a: "" });
  };

  const deleteCard = async (cardIdx) => {
    if (!activeChapter) return;
    const next = { ...(customDecks || {}) };
    const list = Array.isArray(next[subject]) ? [...next[subject]] : [];
    const idx = list.findIndex((c) => c.chapter.toLowerCase() === activeChapter.chapter.toLowerCase());
    const currentCards = [...(activeChapter.cards || [])].filter((_, i) => i !== cardIdx);
    if (idx >= 0) list[idx] = { ...list[idx], cards: currentCards };
    else list.push({ chapter: activeChapter.chapter, cards: currentCards });
    next[subject] = list;
    await persist(next, "Flashcard removed");
  };

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(merged, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "eamcet-flashcards.json";
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
        await persist(parsed, "Flashcards imported from JSON");
      } catch (err) {
        setToast("Invalid flashcards JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["Physics", "Chemistry", "Mathematics"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setSubject(s); setSelectedChapter(""); }}
              style={{
                padding: "7px 14px", borderRadius: 99, fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                border: subject === s ? "1px solid #c8f751" : "1px solid #2b2b2b",
                background: subject === s ? "#c8f751" : "#181818",
                color: subject === s ? "#0b0b0b" : "#a3a3a3",
              }}
            >
              {s} ({(merged[s] || []).reduce((n, c) => n + (c.cards?.length || 0), 0)})
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 9, border: "1px solid #2b2b2b", background: "#181818", color: "#d4d4d4", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            <Upload size={13} /> Import JSON
            <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={importJson} />
          </label>
          <button type="button" onClick={exportAll} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 9, border: "1px solid #2b2b2b", background: "#181818", color: "#d4d4d4", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
            <Download size={13} /> Export
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 14 }} className="adm-fc-grid">
        {/* Chapter list */}
        <div style={{ background: "#161616", border: "1px solid #262626", borderRadius: 16, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              style={{ ...inputStyle, padding: "7px 10px" }}
              placeholder="New chapter…"
              value={newChapterName}
              onChange={(e) => setNewChapterName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addChapter()}
            />
            <button
              type="button"
              disabled={saving}
              onClick={addChapter}
              style={{ padding: "0 11px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontWeight: 800, cursor: "pointer" }}
              aria-label="Add chapter"
            >
              <Plus size={15} />
            </button>
          </div>
          <div style={{ maxHeight: 420, overflowY: "auto", display: "grid", gap: 4 }}>
            {chapters.map((ch) => {
              const active = activeChapter?.chapter === ch.chapter;
              return (
                <button
                  key={ch.chapter}
                  type="button"
                  onClick={() => setSelectedChapter(ch.chapter)}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, textAlign: "left",
                    padding: "9px 11px", borderRadius: 10, border: active ? "1px solid #c8f751" : "1px solid transparent",
                    background: active ? "rgba(200,247,81,0.12)" : "transparent",
                    color: active ? "#c8f751" : "#cfcfcf", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ch.chapter}</span>
                  <span style={{ fontSize: 11, fontFamily: "'Outfit', sans-serif", opacity: 0.8 }}>{ch.cards?.length || 0}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cards editor */}
        <div style={{ background: "#161616", border: "1px solid #262626", borderRadius: 16, padding: 16, display: "grid", gap: 14, alignContent: "start" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Layers size={16} color="#c8f751" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#fff" }}>
              {activeChapter ? `${subject} · ${activeChapter.chapter}` : "Select a chapter"}
            </h3>
            {activeChapter?.custom && (
              <span style={{ fontSize: 10, fontWeight: 800, color: "#7dd3fc", border: "1px solid rgba(125,211,252,0.3)", background: "rgba(125,211,252,0.1)", padding: "2px 8px", borderRadius: 99, textTransform: "uppercase" }}>Custom / Edited</span>
            )}
          </div>

          <div style={{ background: "#111", border: "1px solid #252525", borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
            <input
              style={inputStyle}
              placeholder="Front (Question / Formula prompt)…"
              value={draftCard.q}
              onChange={(e) => setDraftCard({ ...draftCard, q: e.target.value })}
            />
            <textarea
              rows={2}
              style={{ ...inputStyle, resize: "vertical" }}
              placeholder="Back (Answer / Formula / Explanation)…"
              value={draftCard.a}
              onChange={(e) => setDraftCard({ ...draftCard, a: e.target.value })}
            />
            <div>
              <button
                type="button"
                disabled={saving || !activeChapter}
                onClick={addCard}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: "none", background: "#c8f751", color: "#0b0b0b", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}
              >
                <Save size={13} /> Add Card to Chapter
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gap: 8, maxHeight: 340, overflowY: "auto" }}>
            {(activeChapter?.cards || []).map((c, ci) => (
              <div key={ci} style={{ background: "#1b1b1b", border: "1px solid #292929", borderRadius: 11, padding: "11px 13px", display: "flex", gap: 10, justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#f4f4f4" }}>{c.q || c.front}</div>
                  <div style={{ fontSize: 12, color: "#9a9a9a", marginTop: 4 }}>{c.a || c.back}</div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCard(ci)}
                  style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", padding: 3, flexShrink: 0 }}
                  aria-label="Delete flashcard"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
