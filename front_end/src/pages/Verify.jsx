```jsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { errorMessage, verifyApi } from "../services/api.js";
import { formatDate, resultTone } from "../utils.js";

export default function Verify() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    verifyApi.check(token)
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, [token]);

  const resultLabel =
    data?.result === "blast_detected"
      ? `${data.total_blasts} suspected blast region(s) flagged`
      : data?.result === "normal"
        ? "No blast regions flagged"
        : "Unable to determine";

  return (
    <div className="verify-wrap verify-dark">
      <div className="card verify-card">
        {!data && !error && (
          <div className="empty">
            <span className="spinner" />
            <p>Verifying screening report...</p>
          </div>
        )}

        {error && <div className="alert error">{error}</div>}

        {data && !data.valid && (
          <>
            <div className="verify-icon">❌</div>
            <h1>Report Not Found</h1>
            <p className="muted">
              This verification code does not match a report issued by
              ALL-Screen. Check the code or contact the issuing facility.
            </p>
          </>
        )}

        {data?.valid && (
          <>
            <div className="verify-icon">✅</div>
            <h1>Report Verified</h1>
            <p className="muted">
              This report record is registered in ALL-Screen.
              Issuing facility: <strong>{data.facility_name}</strong>
            </p>

            <div
              className="kv"
              style={{ textAlign: "left", margin: "1rem 0" }}
            >
              <div>Patient</div>
              <div>{data.patient_name}</div>

              <div>Gender / Age</div>
              <div>{data.gender}, {data.age} yrs</div>

              <div>Test</div>
              <div>{data.test_name}</div>

              <div>Issued</div>
              <div>{formatDate(data.issued_at)}</div>

              <div>Samples analysed</div>
              <div>{data.images_analyzed}</div>

              <div>Foreign objects</div>
              <div>{data.foreign_objects}</div>

              <div>Report ID</div>
              <div style={{ wordBreak: "break-all" }}>
                {data.report_id}
              </div>
            </div>

            <div
              className={`result-banner ${resultTone(data.result)}`}
              style={{ marginBottom: ".8rem", textAlign: "left" }}
            >
              <strong>{resultLabel}</strong>
            </div>

            <p className="small muted" style={{ textAlign: "left" }}>
              {data.summary}
            </p>

            <p className="small muted" style={{ textAlign: "left" }}>
              Verification confirms that this report record exists in
              ALL-Screen. It does not independently validate the accuracy
              of the AI findings or establish a diagnosis of acute
              lymphoblastic leukaemia (ALL).
            </p>
          </>
        )}

        <p className="small">
          <Link to="/">ALL-Screen Home</Link>
        </p>
      </div>
    </div>
  );
}
```
