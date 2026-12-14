```jsx
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Welcome() {
  const { isAuthed } = useAuth();
  const nav = useNavigate();

  return (
    <div className="hero">
      <div style={{ maxWidth: "760px" }}>

        <div style={{
          width: "76px",
          height: "76px",
          margin: "0 auto 1.2rem",
          borderRadius: "20px",
          background: "var(--brand-soft)",
          display: "grid",
          placeItems: "center",
          fontSize: "2.6rem"
        }}>
          🔬
        </div>

        <p style={{
          color: "var(--brand)",
          fontWeight: 700,
          letterSpacing: ".12em",
          fontSize: ".8rem",
          marginBottom: ".8rem"
        }}>
          AI-ASSISTED HEMATOLOGY SCREENING
        </p>

        <h1 style={{
          fontSize: "clamp(2.4rem, 6vw, 3.5rem)",
          color: "var(--ink)"
        }}>
          ALL-Screen
        </h1>

        <h2 style={{
          color: "var(--brand)",
          fontSize: "1.2rem",
          marginBottom: "1rem"
        }}>
          Blood Smear Analysis Platform
        </h2>

        <p className="tag">
          A digital platform designed to support the analysis
          of peripheral blood smear images through AI-assisted
          image classification, patient record management and
          structured screening reports.
        </p>

        <div className="row" style={{
          justifyContent: "center",
          marginTop: "1.5rem"
        }}>
          <button
            className="btn primary"
            onClick={() => nav(isAuthed ? "/dashboard" : "/login")}
          >
            Get Started →
          </button>

          <Link className="btn" to="/about">
            Learn More
          </Link>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: "1rem",
          marginTop: "3rem",
          textAlign: "left"
        }}>
          <div className="card">
            <div style={{ fontSize: "1.5rem" }}>🧫</div>
            <strong>Image Analysis</strong>
            <p className="small muted">
              AI-assisted classification of uploaded blood smear images.
            </p>
          </div>

          <div className="card">
            <div style={{ fontSize: "1.5rem" }}>🗂️</div>
            <strong>Patient Records</strong>
            <p className="small muted">
              Organize patient information and analysis sessions.
            </p>
          </div>

          <div className="card">
            <div style={{ fontSize: "1.5rem" }}>📄</div>
            <strong>Screening Reports</strong>
            <p className="small muted">
              Generate structured reports for review and documentation.
            </p>
          </div>
        </div>

        <p className="small muted" style={{ marginTop: "2rem" }}>
          ALL-Screen is a research and screening-support platform.
          Its outputs are not a diagnosis of Acute Lymphoblastic
          Leukemia (ALL) and must be interpreted by qualified
          healthcare professionals alongside appropriate clinical
          and laboratory investigations.
        </p>

      </div>
    </div>
  );
}
```
