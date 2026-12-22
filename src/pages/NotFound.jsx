import { useNavigate } from "react-router-dom";
import SEO from "../components/SEO";
import { MascotSticker } from "../components/MascotSticker";

function NotFound() {
  const navigate = useNavigate();
  return (
    <main style={{
      minHeight: "100vh",
      background: "#0f0f0f",
      color: "#f4f4f4",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      padding: "24px 20px",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      <SEO title="404 Not Found" description="The page you are looking for does not exist." />
      <div style={{ position: "relative", marginBottom: 16, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: "clamp(72px, 18vw, 124px)",
          fontWeight: 800,
          color: "rgba(200,247,81,0.10)",
          lineHeight: 0.9,
          userSelect: "none",
        }}>404</div>
        <div style={{ marginTop: -24 }}>
          <MascotSticker name="notfound" size={150} alt="Eamy searching with magnifying glass" />
        </div>
      </div>
      <h1 style={{ fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 800, color: "#f4f4f4", margin: "0 0 10px", letterSpacing: -0.5 }}>
        Page Not Found
      </h1>
      <p style={{ color: "#8c8c8c", maxWidth: 380, margin: "0 0 28px", lineHeight: 1.6, fontSize: 14 }}>
        Eamy searched everywhere, but this link might be broken or moved. Let&apos;s get you back on track.
      </p>
      <button
        onClick={() => navigate("/dashboard")}
        style={{
          padding: "13px 28px",
          background: "#c8f751",
          color: "#0b0b0b",
          borderRadius: 12,
          border: "none",
          fontWeight: 800,
          fontSize: 14,
          cursor: "pointer",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          transition: "background 0.2s",
        }}
      >
        Back to Dashboard
      </button>
    </main>
  );
}

export default NotFound;
