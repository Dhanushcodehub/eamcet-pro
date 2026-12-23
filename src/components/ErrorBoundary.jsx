import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

function isChunkLoadError(err) {
  const msg = String(err?.message || err || "");
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Loading chunk") ||
    msg.includes("Importing a module script failed")
  );
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary] Caught render error:", error, info?.componentStack);
    // Auto-reload once on stale lazy chunk after a fresh deployment.
    if (isChunkLoadError(error)) {
      try {
        const key = "eamcet_chunk_reload_once";
        if (sessionStorage.getItem(key) !== "1") {
          sessionStorage.setItem(key, "1");
          window.location.reload();
        }
      } catch (_) {}
    }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    try { sessionStorage.removeItem("eamcet_chunk_reload_once"); } catch (_) {}
    window.location.reload();
  };

  handleHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/dashboard";
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#0f0f0f",
          color: "#f4f4f4",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: 440,
            width: "100%",
            background: "#161616",
            border: "1px solid #282828",
            borderRadius: 22,
            padding: "34px 28px",
            textAlign: "center",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "rgba(248, 113, 113, 0.12)",
              border: "1px solid rgba(248, 113, 113, 0.3)",
              color: "#f87171",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 18px",
            }}
          >
            <AlertTriangle size={26} />
          </div>
          <h2 style={{ margin: "0 0 8px", fontSize: 21, fontWeight: 800, letterSpacing: "-0.02em" }}>
            Something went wrong
          </h2>
          <p style={{ margin: "0 0 22px", color: "#969696", fontSize: 13.5, lineHeight: 1.6 }}>
            We hit a quick glitch displaying this view. No progress was lost — tap reload or head back to your dashboard.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                background: "#c8f751",
                color: "#0b0b0b",
                border: "none",
                borderRadius: 11,
                padding: "11px 18px",
                fontFamily: "inherit",
                fontSize: 13.5,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} /> Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleHome}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                background: "#202020",
                color: "#e5e5e5",
                border: "1px solid #303030",
                borderRadius: 11,
                padding: "11px 18px",
                fontFamily: "inherit",
                fontSize: 13.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Home size={15} /> Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }
}
