import { useState, useEffect, useRef, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { ZoomIn, ZoomOut, RotateCcw, Download, ExternalLink, Loader2, AlertCircle, RefreshCw } from "lucide-react";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function isPdfHeader(bytes) {
  return (
    bytes &&
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

function PdfPageCanvas({ pdfDoc, pageNum, targetWidth, zoom }) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas || !targetWidth) return undefined;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.max(0.25, targetWidth / baseViewport.width);
        const cssScale = fitScale * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: cssScale * dpr });

        const ctx = canvas.getContext("2d");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        if (renderTaskRef.current) {
          try { renderTaskRef.current.cancel(); } catch (_) {}
        }

        const task = page.render({ canvasContext: ctx, canvas, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== "RenderingCancelledException") {
          // Ignore cancellations during rapid resize/zoom
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try { renderTaskRef.current.cancel(); } catch (_) {}
      }
    };
  }, [pdfDoc, pageNum, targetWidth, zoom]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: "100%" }}>
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          maxWidth: zoom <= 1.01 ? "100%" : "none",
          borderRadius: 10,
          background: "#fff",
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.55)",
        }}
      />
      <span className="res-num" style={{ fontSize: 10.5, color: "#6f6f6f", fontWeight: 600 }}>
        Page {pageNum} / {pdfDoc.numPages}
      </span>
    </div>
  );
}

export default function PdfCanvasViewer({ url, downloadUrl, title, kind = "pdf" }) {
  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState(kind === "pdf" ? "canvas" : "iframe"); // canvas | iframe | error
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  // Measure available container width responsively (mobile, tablet, desktop)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => {
      const padding = el.clientWidth < 540 ? 20 : 40;
      setContainerWidth(Math.max(240, el.clientWidth - padding));
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const retry = useCallback(() => {
    setZoom(1);
    setIframeLoaded(false);
    setReloadKey((k) => k + 1);
  }, []);

  // Load PDF bytes directly for zero X-Frame-Options issues and crisp mobile rendering
  useEffect(() => {
    let cancelled = false;
    let activeTask = null;
    let activeDoc = null;

    setZoom(1);
    setPdfDoc(null);
    setNumPages(0);
    setErrorMsg("");
    setIframeLoaded(false);

    if (!url) {
      setMode("error");
      setLoading(false);
      setErrorMsg("No PDF URL is configured for this resource.");
      return undefined;
    }

    if (kind !== "pdf") {
      setMode("iframe");
      setLoading(false);
      return undefined;
    }

    setMode("canvas");
    setLoading(true);

    const cleanupPdf = (task, doc) => {
      try {
        if (doc && typeof doc.cleanup === "function") doc.cleanup();
      } catch (_) {}
      try {
        if (task && typeof task.destroy === "function") {
          Promise.resolve(task.destroy()).catch(() => {});
        } else if (doc && typeof doc.destroy === "function") {
          Promise.resolve(doc.destroy()).catch(() => {});
        }
      } catch (_) {}
    };

    (async () => {
      try {
        const isLocal = url.startsWith("/") || url.startsWith("./");
        const resp = await fetch(url, { cache: isLocal ? "no-store" : "default" });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        const bytes = new Uint8Array(buf);
        if (!isPdfHeader(bytes)) {
          throw new Error("NOT_PDF");
        }
        const loadingTask = pdfjsLib.getDocument({ data: bytes });
        activeTask = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          cleanupPdf(loadingTask, doc);
          return;
        }
        activeDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        const isLocal = url.startsWith("/") || url.startsWith("./");
        // For external direct PDF links blocked by CORS, fall back to full-bleed iframe.
        if (!isLocal && err?.message !== "NOT_PDF") {
          setMode("iframe");
          setLoading(false);
          return;
        }
        setMode("error");
        setLoading(false);
        setErrorMsg(
          err?.message === "NOT_PDF"
            ? "This PDF link returned a web page instead of a PDF file. Please open it in a new tab or retry once the latest deployment finishes."
            : "Could not load this PDF right now. Check your connection or open it in a new tab."
        );
      }
    })();

    return () => {
      cancelled = true;
      cleanupPdf(activeTask, activeDoc);
    };
  }, [url, kind, reloadKey]);

  const effectiveTargetWidth = Math.min(containerWidth || 680, 920);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 0,
        background: "#0c0c0c",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Canvas PDF Toolbar (desktop & mobile friendly) */}
      {mode === "canvas" && pdfDoc && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            padding: "8px 12px",
            background: "#161616",
            borderBottom: "1px solid #242424",
            flexShrink: 0,
            flexWrap: "wrap",
          }}
        >
          <span className="res-num" style={{ fontSize: 11.5, color: "#9a9a9a", fontWeight: 700 }}>
            {numPages} {numPages === 1 ? "page" : "pages"}
          </span>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <button
              type="button"
              className="res-btn-ghost"
              style={{ padding: "5px 8px" }}
              onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.2) * 10) / 10))}
              disabled={zoom <= 0.6}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              className="res-btn-ghost res-num"
              style={{ padding: "5px 9px", minWidth: 58, fontSize: 11.5 }}
              onClick={() => setZoom(1)}
              title="Reset to fit width"
            >
              {zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              className="res-btn-ghost"
              style={{ padding: "5px 8px" }}
              onClick={() => setZoom((z) => Math.min(2.4, Math.round((z + 0.2) * 10) / 10))}
              disabled={zoom >= 2.4}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn size={14} />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                className="res-btn-ghost"
                style={{ padding: "5px 8px" }}
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                title="Reset zoom"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading overlay */}
      {loading && (
        <div className="res-pdf-loader">
          <Loader2 size={28} color="#c8f751" className="res-spin" />
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "#e5e5e5" }}>Rendering PDF…</div>
          <div style={{ fontSize: 11.5, color: "#7f7f7f" }}>Optimizing for your screen size</div>
        </div>
      )}

      {/* Canvas multi-page scroller */}
      {mode === "canvas" && pdfDoc && (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            width: "100%",
            overflow: "auto",
            WebkitOverflowScrolling: "touch",
            padding: containerWidth < 540 ? "12px 10px 24px" : "20px 20px 32px",
            display: "flex",
            flexDirection: "column",
            alignItems: zoom > 1.01 ? "flex-start" : "center",
            gap: 16,
          }}
        >
          {Array.from({ length: numPages }, (_, idx) => (
            <PdfPageCanvas
              key={`${reloadKey}-${idx + 1}`}
              pdfDoc={pdfDoc}
              pageNum={idx + 1}
              targetWidth={effectiveTargetWidth}
              zoom={zoom}
            />
          ))}
        </div>
      )}

      {/* External iframe fallback (Google Drive / Dropbox / non-CORS links) */}
      {mode === "iframe" && (
        <div style={{ position: "relative", flex: 1, width: "100%", height: "100%", minHeight: 0 }}>
          {!iframeLoaded && (
            <div className="res-pdf-loader">
              <Loader2 size={26} color="#c8f751" className="res-spin" />
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#e5e5e5" }}>Loading preview…</div>
              <a href={downloadUrl || url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#c8f751", fontWeight: 700 }}>
                Open in new tab instead
              </a>
            </div>
          )}
          <iframe
            key={`${url}-${reloadKey}`}
            title={title}
            src={url}
            allow="autoplay"
            onLoad={() => setIframeLoaded(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: "none",
              background: "#161616",
            }}
          />
        </div>
      )}

      {/* Friendly error state */}
      {mode === "error" && !loading && (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            padding: 24,
            textAlign: "center",
          }}
        >
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#f87171" }}>
            <AlertCircle size={22} />
          </div>
          <div style={{ maxWidth: 380 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#f4f4f4", marginBottom: 6 }}>Couldn&apos;t display PDF here</div>
            <div style={{ fontSize: 12.5, color: "#969696", lineHeight: 1.55 }}>{errorMsg}</div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <button type="button" className="res-btn-lime" onClick={retry}>
              <RefreshCw size={14} /> Retry
            </button>
            <a className="res-btn-ghost" href={downloadUrl || url} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Open Tab
            </a>
            <a className="res-btn-ghost" href={downloadUrl || url} download>
              <Download size={14} /> Download
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
