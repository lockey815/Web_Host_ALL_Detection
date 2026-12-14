```jsx
import { useFacility } from "../context/SettingsContext.jsx";
import { formatDate, resultTone } from "../utils.js";

/** Printable AI-assisted blood smear screening report. */
export default function ReportDocument({ report }) {
  const { settings: f } = useFacility();
  const p = report.patient;
  const tone = resultTone(report.result);

  const found =
    report.result === "blast_detected"
      ? `${report.total_blasts} suspected blast region(s) flagged`
      : report.result === "normal"
        ? "No blast regions flagged"
        : "Samples could not be analysed";

  const resultLabel =
    report.result === "blast_detected"
      ? "Suspected blast regions flagged"
      : report.result === "normal"
        ? "No blast regions flagged"
        : "Unable to determine";

  return (
    <article className="report print-area">
      <header className="report-head">
        {f.logo_data_url && (
          <img src={f.logo_data_url} alt="Facility logo" />
        )}
        <div>
          <h2>{f.facility_name}</h2>
          <div className="small">
            {[f.address, f.contact, f.email].filter(Boolean).join("  |  ")}
          </div>
        </div>
      </header>

      <div className="report-title">
        ALL-Screen Blood Smear Screening Report
      </div>

      <div className="report-cols">
        <div>
          <span>Patient name</span>
          <strong>{p.name}</strong>
        </div>
        <div>
          <span>Patient address</span>
          <strong>{p.address || "-"}</strong>
        </div>
        <div>
          <span>Patient contact</span>
          <strong>{p.contact || "-"}</strong>
        </div>
      </div>

      <h3>Screening Summary</h3>
      <div className="kv">
        <div>Gender</div>
        <div>{p.gender}</div>

        <div>Age</div>
        <div>{p.age} years</div>

        <div>Test</div>
        <div>{report.test_name}</div>

        <div>Samples analysed</div>
        <div>{report.images_analyzed} of {report.sample_size}</div>

        <div>Suspected blast regions</div>
        <div>
          <span
            className={`dot ${
              tone === "danger" ? "bad" : tone === "ok" ? "ok" : ""
            }`}
          />
          {found}
        </div>

        <div>Foreign objects</div>
        <div>{report.foreign_objects}</div>

        <div>Report date</div>
        <div>{formatDate(report.created_at)}</div>

        <div>Report ID</div>
        <div style={{ wordBreak: "break-all" }}>{report.id}</div>
      </div>

      <h3>Screening Result</h3>
      <div className={`report-result ${tone}`}>
        {resultLabel}
      </div>

      <p style={{ marginTop: ".6rem" }}>{report.summary}</p>

      <p className="small muted">
        The AI model flags suspected blast regions in submitted image tiles.
        These are model-generated estimates, not manually confirmed cell
        counts. Foreign-object values are heuristic estimates of
        non-cellular material.
      </p>

      <h3>Analysed Samples</h3>
      <div className="report-images">
        {report.findings.map((fd, i) => (
          <figure key={i}>
            {fd.annotated_image && (
              <img src={fd.annotated_image} alt={fd.filename} />
            )}
            <figcaption>
              {fd.filename} -{" "}
              {fd.status === "unknown"
                ? fd.note || "Not analysable"
                : `${fd.blast_count} suspected blast region(s) flagged`}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="report-foot">
        <img src={report.qr_code} alt="Verification QR code" />
        <div className="small">
          <strong>Verify this report</strong>
          <div>Scan the QR code or open:</div>
          <div style={{ wordBreak: "break-all" }}>
            {report.verify_url}
          </div>
        </div>
      </div>

      <p className="disclaimer">
        {f.report_footer}
      </p>

      <p className="disclaimer">
        Important limitation: This AI-assisted screening system is not
        an ALL-specific diagnostic model. A flagged result does not
        confirm acute lymphoblastic leukaemia (ALL), and the absence of
        flagged regions does not exclude it. Results require review by
        qualified healthcare professionals and appropriate confirmatory
        laboratory investigations.
      </p>
    </article>
  );
}

/** Opens the browser print dialog. */
export function printReport(report) {
  const prev = document.title;
  const safe = (report.patient?.name || "Patient").replace(/[^\w]+/g, "_");

  document.title = `ALL_Screen_Report_${safe}_${report.created_at.slice(0, 10)}`;

  const restore = () => {
    document.title = prev;
    window.removeEventListener("afterprint", restore);
  };

  window.addEventListener("afterprint", restore);
  window.print();
}
```
