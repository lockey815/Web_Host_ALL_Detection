```javascript
/** Backend timestamps are UTC; SQLite may drop the offset. */
export function parseDate(s) {
  if (!s) return null;
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
}

export function formatDate(s, withTime = true) {
  const d = parseDate(s);
  if (!d || isNaN(d)) return "-";

  return d.toLocaleString(
    undefined,
    withTime
      ? { dateStyle: "medium", timeStyle: "short" }
      : { dateStyle: "medium" }
  );
}

/** User-facing wording for AI-assisted screening results. */
export function resultLabel(result, blasts) {
  if (result === "blast_detected") {
    return `${blasts ?? 0} suspected blast region(s) flagged`;
  }

  if (result === "normal") {
    return "No blast regions flagged";
  }

  return "Unable to determine - image could not be analysed";
}

export const resultTone = (result) =>
  result === "blast_detected"
    ? "danger"
    : result === "normal"
      ? "ok"
      : "warn";

/** Descriptive wording only; not a clinical diagnosis. */
export const indicationLabel = (indication) =>
  indication === "acute"
    ? "Acute-pattern screening flag"
    : indication === "chronic"
      ? "Chronic-pattern screening flag"
      : "";

/** CSV download from an array of objects (client side). */
export function downloadCsv(filename, rows) {
  if (!rows.length) return;

  const cols = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const csv = [
    cols.join(","),
    ...rows.map((r) => cols.map((c) => esc(r[c])).join(",")),
  ].join("\n");

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv" })
  );

  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: filename,
  });

  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
```
