import { useEffect } from "react";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

// Sign out this origin's Firebase session, then show the login page.
// The app host sends logged-out users here so the marketing session is cleared too.
export default function LogoutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (window._firebaseAuth) await signOut(window._firebaseAuth);
      } catch (_) {}
      try { sessionStorage.removeItem("eamcet_google_redirect"); } catch (_) {}
      if (active) navigate("/login", { replace: true });
    })();
    return () => { active = false; };
  }, [navigate]);

  return (
    <div style={{ minHeight: "100vh", background: "#f8faff", display: "grid", placeItems: "center", color: "#43474d", fontSize: 14 }}>
      Signing you out…
    </div>
  );
}
