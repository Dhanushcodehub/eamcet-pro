import { useEffect, useState } from "react";
import { X, ZoomIn, ZoomOut, Sun, Moon } from "lucide-react";

/**
 * Fullscreen responsive lightbox for inspecting exam diagrams,
 * circuit schematics, chemical structures, and graphs.
 */
export default function ImageLightbox({ src, alt = "Diagram preview", onClose }) {
  const [zoomed, setZoomed] = useState(false);
  const [lightBg, setLightBg] = useState(true);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={(e) => { e.stopPropagation(); onClose?.(); }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1400,
        background: "rgba(0,0,0,0.88)",
        backdropFilter: "blur(8px)",
        display: "flex",
        flexDirection: "column",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 12,
          flexShrink: 0,
        }}
      >
        <span style={{ color: "#d4d4d4", fontSize: 12.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {alt}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setLightBg((v) => !v)}
            title={lightBg ? "Switch to dark canvas" : "Switch to light canvas"}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              padding: "7px 11px", borderRadius: 9, border: "1px solid #303030",
              background: "#191919", color: "#e5e5e5", fontSize: 12, fontWeight: 700, cursor: "pointer",
            }}
          >
            {lightBg ? <Moon size={14} /> : <Sun size={14} />}
            <span>{lightBg ? "Dark BG" : "Light BG"}</span>
          </button>
          <button
            type="button"
            onClick={() => setZoomed((v) => !v)}
            title={zoomed ? "Fit to screen" : "Zoom in"}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              padding: "7px 11px", borderRadius: 9, border: "1px solid #303030",
              background: "#191919", color: "#e5e5e5", fontSize: 12, fontWeight: 700, cursor: "pointer",
            }}
          >
            {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
            <span>{zoomed ? "Fit" : "Zoom"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diagram preview"
            style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: 34, height: 34, borderRadius: 9, border: "1px solid #303030",
              background: "#191919", color: "#f4f4f4", cursor: "pointer",
            }}
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div
        onClick={(e) => { e.stopPropagation(); onClose?.(); }}
        style={{
          flex: 1,
          minHeight: 0,
          overflow: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          onClick={(e) => { e.stopPropagation(); setZoomed((v) => !v); }}
          style={{
            background: lightBg ? "#f8f9fa" : "#141414",
            border: `1px solid ${lightBg ? "#e2e8f0" : "#2f2f2f"}`,
            borderRadius: 16,
            padding: 16,
            cursor: zoomed ? "zoom-out" : "zoom-in",
            maxWidth: zoomed ? "none" : "96vw",
            maxHeight: zoomed ? "none" : "82vh",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 24px 70px rgba(0,0,0,0.65)",
          }}
        >
          <img
            src={src}
            alt={alt}
            style={{
              display: "block",
              maxWidth: zoomed ? "none" : "min(90vw, 1100px)",
              maxHeight: zoomed ? "none" : "76vh",
              width: zoomed ? "min(160vw, 1500px)" : "auto",
              height: "auto",
              objectFit: "contain",
              borderRadius: 8,
            }}
          />
        </div>
      </div>
    </div>
  );
}
