```jsx
import { useEffect, useState } from "react";
import { useFacility } from "../context/SettingsContext.jsx";
import { errorMessage, settingsApi } from "../services/api.js";

/** Resize the selected facility logo before saving. */
function fileToLogo(file, max = 300) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");

      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);

      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/png"));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };

    img.src = url;
  });
}

export default function Settings() {
  const { settings, setSettings, loaded } = useFacility();
  const [form, setForm] = useState(settings);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loaded) setForm(settings);
  }, [loaded, settings]);

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function pickLogo(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await fileToLogo(file);
      setForm((f) => ({ ...f, logo_data_url: data }));
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);

    try {
      const saved = await settingsApi.update(form);
      setSettings(saved);
      setMsg({
        type: "success",
        text: "Settings saved. New ALL-Screen reports will use these details.",
      });
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Facility Settings</h1>
        <p className="muted">
          Configure facility information displayed in ALL-Screen and on
          generated screening reports.
        </p>
      </div>

      {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}

      <form className="card" onSubmit={save}>
        <div className="form-grid">
          <div>
            <label>Facility / Hospital Name</label>
            <input
              required
              value={form.facility_name}
              onChange={set("facility_name")}
            />
          </div>

          <div>
            <label>Administrator Contact (Phone)</label>
            <input
              value={form.contact}
              onChange={set("contact")}
            />
          </div>

          <div>
            <label>Facility Email</label>
            <input
              type="email"
              value={form.email}
              onChange={set("email")}
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label>Facility Address</label>
            <input
              value={form.address}
              onChange={set("address")}
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label>Report Footer / Disclaimer</label>
            <textarea
              rows={3}
              value={form.report_footer}
              onChange={set("report_footer")}
              placeholder="Enter facility-specific report information."
            />
            <p className="small muted">
              This footer is added to screening reports. It should not
              replace the system's clinical limitation statement.
            </p>
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label>Facility Logo</label>
            <div className="row">
              {form.logo_data_url ? (
                <img
                  src={form.logo_data_url}
                  alt="Facility logo preview"
                  style={{
                    height: 64,
                    border: "1px solid var(--line)",
                    borderRadius: 8,
                    padding: 4,
                  }}
                />
              ) : (
                <span className="muted small">No logo uploaded</span>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={pickLogo}
                style={{ maxWidth: 300 }}
              />

              {form.logo_data_url && (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() =>
                    setForm((f) => ({ ...f, logo_data_url: "" }))
                  }
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>
        </div>

        <div style={{ marginTop: "1rem" }}>
          <button className="btn primary" disabled={busy}>
            {busy ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </>
  );
}
```
