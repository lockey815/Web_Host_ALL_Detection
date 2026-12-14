import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { patientsApi, reportsApi } from "../services/api.js";
import { useFacility } from "../context/SettingsContext.jsx";

const MODULES = [
  {
    to: "/patients",
    icon: "🧑‍⚕️",
    title: "Patient Records",
    text: "Register patients and manage their screening records.",
  },
  {
    to: "/assistant",
    icon: "🔬",
    title: "Slide Analysis",
    text: "Upload blood smear images for AI-assisted classification.",
  },
  {
    to: "/reports",
    icon: "📄",
    title: "Screening Reports",
    text: "Review, print and verify saved screening reports.",
  },
  {
    to: "/settings",
    icon: "⚙️",
    title: "Settings",
    text: "Customise reports with your facility details and logo.",
  },
];

export default function Dashboard() {
  const { settings } = useFacility();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([patientsApi.list(), reportsApi.list()])
      .then(([patients, reports]) =>
        setStats({
          patients: patients.length,
          reports: reports.length,
          flagged: reports.filter(
            (r) => r.result === "blast_detected"
          ).length,
        })
      )
      .catch(() => setStats(null));
  }, []);

  return (
    <>
      <div className="page-head">
        <h1>ALL-Screen Dashboard</h1>
        <p className="muted">
          {settings.facility_name} — AI-assisted blood smear image
          classification and screening support.
        </p>
      </div>

      <div className="grid cols-3" style={{ marginBottom: "1.2rem" }}>
        <div className="card stat">
          <span className="muted small">Registered patients</span>
          <b>{stats?.patients ?? "-"}</b>
        </div>

        <div className="card stat">
          <span className="muted small">Screening reports</span>
          <b>{stats?.reports ?? "-"}</b>
        </div>

        <div className="card stat">
          <span className="muted small">Reports with blast flags</span>
          <b>{stats?.flagged ?? "-"}</b>
        </div>
      </div>

      <div className="grid cols-4">
        {MODULES.map((module) => (
          <Link
            key={module.to}
            to={module.to}
            className="card module"
          >
            <div className="icon">{module.icon}</div>
            <h3>{module.title}</h3>
            <p className="muted small" style={{ margin: 0 }}>
              {module.text}
            </p>
          </Link>
        ))}
      </div>

      <p className="muted small" style={{ marginTop: "1.5rem" }}>
        Important: ALL-Screen is a screening-support platform, not an
        ALL-specific diagnostic system. Model outputs require review by
        qualified healthcare professionals and appropriate confirmatory
        laboratory investigations.
      </p>
    </>
  );
}
