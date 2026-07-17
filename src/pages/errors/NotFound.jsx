import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--bg)",
      color: "var(--text)",
      padding: "24px",
      textAlign: "center"
    }}>
      <h1 style={{ fontSize: "120px", fontWeight: "800", color: "var(--primary)", lineHeight: 1 }}>404</h1>
      <h2 style={{ fontSize: "24px", fontWeight: "700", marginTop: "16px", marginBottom: "8px" }}>Page Not Found</h2>
      <p style={{ color: "var(--muted)", maxWidth: "460px", marginBottom: "32px", fontSize: "16px" }}>
        The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
      </p>
      <Link to="/dashboard" className="primary-button" style={{ display: "inline-flex", alignItems: "center", padding: "12px 24px", borderRadius: "8px", fontWeight: "700" }}>
        Back to Dashboard
      </Link>
    </div>
  );
}

export default NotFound;
