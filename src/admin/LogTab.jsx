import { Badge, BusyButton, EmptyRow } from "../components/ui.jsx";
import { fmt } from "../lib/format.js";

const asText = v => (typeof v === "object" ? JSON.stringify(v) : v);

// shows the useful parts of the service's reply in plain words
function readableDetails(details) {
  let j;
  try { j = JSON.parse(details); } catch { return details || ""; }
  if (!j || typeof j !== "object") return details;
  const bits = [], has = k => j[k] !== undefined;
  if (has("submitted")) bits.push("submitted: " + j.submitted + ", failed: " + j.failed);
  if (j.tracking_ids?.length) bits.push("tracking IDs: " + j.tracking_ids.join(", "));
  if (j.invalid_urls?.length) bits.push("invalid: " + j.invalid_urls.map(asText).join(", "));
  if (has("credits_remaining")) bits.push("credits left: " + j.credits_remaining);
  if (has("credits")) bits.push("credits: " + j.credits);
  if (Array.isArray(j.items)) bits.push(j.items.length ? j.items.map(i => i.url + " = " + i.status + " / " + i.indexed_status).join("; ") : "no record found");
  // Indica replies
  if (has("credit_balance")) bits.push("credits: " + j.credit_balance);
  if (has("inprocess")) bits.push("in process: " + j.inprocess + ", processed: " + j.total_processed);
  if (has("invalid_count") || has("duplicate_count")) bits.push("invalid: " + (j.invalid_count || 0) + ", duplicates: " + (j.duplicate_count || 0));
  if (!bits.length && j.status) bits.push(Object.keys(j).filter(k => k !== "message").map(k => k + ": " + asText(j[k])).join(", "));
  return bits.length ? bits.join(" | ") : details;
}

export function LogTab({ log, onRefresh }) {
  const rows = log.rows || [];
  return (
    <>
      <div className="card-head">
        <h2>API log</h2>
        <div className="spacer" />
        <BusyButton id="logRefreshBtn" className="btn ghost" action={onRefresh}>Refresh log</BusyButton>
      </div>
      <p className="sub">Every request the dashboard sent to Apex Indexer or Indica, and the service's own reply. A submit with result SUCCESS is the proof that the service received the link. Indica requests start with "indica". Newest first.</p>
      <div className="table-wrap">
        <table className="cards">
          <thead><tr><th>Time</th><th>Request</th><th>What was sent</th><th>Result</th><th>Reply</th><th>Details from the service</th></tr></thead>
          <tbody id="logBody">
            {rows.map((x, i) => {
              const good = x.result === "SUCCESS";
              return (
                <tr key={i}>
                  <td className="hint" data-label="Time" style={{ whiteSpace: "nowrap" }}>{fmt(x.ts)}</td>
                  <td data-label="Request"><b>{x.action}</b></td>
                  <td className="url" data-label="Sent" style={{ maxWidth: 320 }}>{x.request || "-"}</td>
                  <td data-label="Result"><Badge type={good ? "on" : "off"}>{good ? "SUCCESS" : "FAILED"}</Badge><div className="hint">HTTP {x.httpCode || "-"}</div></td>
                  <td data-label="Reply">{x.apexMessage || "-"}</td>
                  <td className="hint" data-label="Details" style={{ maxWidth: 360, wordBreak: "break-all" }}>{readableDetails(x.details)}</td>
                </tr>
              );
            })}
            {!rows.length && <EmptyRow cols={6}>{log.error || (log.rows ? "Nothing has been sent to Apex Indexer or Indica yet." : "Loading the log...")}</EmptyRow>}
          </tbody>
        </table>
      </div>
    </>
  );
}
