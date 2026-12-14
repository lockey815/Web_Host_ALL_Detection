```jsx
import { resultTone } from "../utils.js";

export default function ResultBadge({ result, blasts }) {
  const label =
    result === "blast_detected"
      ? `${blasts ?? 0} suspected blast region(s) flagged`
      : result === "normal"
        ? "No blast regions flagged"
        : "Unable to determine";

  return (
    <span className={`badge ${resultTone(result)}`}>
      {label}
    </span>
  );
}
```
