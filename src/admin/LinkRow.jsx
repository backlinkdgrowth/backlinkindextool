import { Badge, BusyButton, cx } from "../components/ui.jsx";
import { usePending } from "../hooks/usePending.js";
import { fmt } from "../lib/format.js";
import { googleCheckUrl, STATUSES } from "../lib/links.js";

export function LinkRow({ link: s, userName, number, wait, service, sending, picked, answer, onPick, onSend, onVerify, askRemove, onRemove, onStatus }) {
  const [status, saveStatus] = usePending(s.status);
  return (
    <tr data-id={s.id} className={picked ? "picked" : undefined}>
      <td data-label="Select"><input type="checkbox" data-act="pick" checked={picked} disabled={sending || wait > 0} onChange={e => onPick(e.target.checked)}
        title="Tick to submit this link for indexing" aria-label={"Select " + s.url} /></td>
      <td className="no-phone">{number}</td>
      <td data-label="User"><div className="mono">{s.username}</div>{userName && <div className="hint">{userName}</div>}</td>
      <td className="url" data-label="URL"><a href={s.url} target="_blank" rel="noopener">{s.url}</a><div>
        <span className={cx("sub-count", !s.submitCount && "zero")} title="Times this link was submitted for indexing">
          {"Submitted " + (s.submitCount || 0) + (Number(s.submitCount) === 1 ? " time" : " times")}</span></div></td>
      <td className="hint" data-label="Submitted">{fmt(s.ts)}</td>
      <td data-label="Status"><select className="input" style={{ width: 120, padding: "5px 8px" }} data-act="status" aria-label="Status" value={status}
        onChange={e => { const v = e.target.value; e.target.blur(); saveStatus(v, () => onStatus(v)); }}>
        {STATUSES.map(x => <option key={x}>{x}</option>)}
      </select></td>
      <td data-label="Google check"><a className="btn ghost sm" data-act="google" href={googleCheckUrl(s.url)} target="_blank" rel="noopener noreferrer"
        title="Searches Google for site: and this link. If the page shows up, it is indexed.">Check</a></td>
      <td data-label="Indexing" style={{ minWidth: 170 }}>
        {sending ? <Badge type="Pending">Submitting to {service.name}...</Badge>
          : <IndexingCell s={s} wait={wait} service={service} answer={answer} onSend={onSend} onVerify={onVerify} />}
      </td>
      <td data-label="Remove"><BusyButton className="btn danger sm" data-act="dellink" ask={askRemove} action={onRemove}>Remove</BusyButton></td>
    </tr>
  );
}

function IndexingCell({ s, wait, service, answer, onSend, onVerify }) {
  const label = s.submitCount > 0 ? "Submit again" : s.apexNote ? "Try again" : "Submit for indexing";
  const sendButton = (
    <button type="button" className="btn sm" data-act="send" style={{ marginTop: 6 }} disabled={!service.hasKey || wait > 0} onClick={onSend}
      title={service.hasKey ? undefined : "Add your " + service.full + " API key under Settings first"}>
      {wait ? label + " in " + wait + "s" : label}
    </button>
  );
  const lastAnswer = answer && (
    <div className={cx("apex-res", answer.ok ? "ok" : "bad")}>{answer.ok ? "✓ " : "✗ "}{answer.text} <span className="hint">{fmt(answer.at)}</span></div>
  );
  const note = s.apexNote && <div className="hint" style={{ color: "var(--err)", marginTop: 4 }}>{s.apexNote}</div>;
  const updated = s.apexUpdated && <div className="hint">{fmt(s.apexUpdated)}</div>;
  const accepted = name => (s.status === "Indexed" ? <Badge type="Indexed">✓ Indexed</Badge> : <Badge type="on">✓ Submitted to {name}</Badge>);

  if (s.trackingId) return ( // Apex accepted it (at least once) and gave a tracking ID
    <>
      {accepted("Apex")}{lastAnswer}{note}
      <div style={{ marginTop: 4 }}><b>{s.apexStatus || "Queued"}</b>{s.indexedStatus && " / " + s.indexedStatus}</div>
      <div className="hint mono" title="Latest Apex tracking ID">{s.trackingId}</div>
      {updated}
      <div className="actions" style={{ marginTop: 2 }}>{sendButton}
        <BusyButton className="btn ghost sm" data-act="verify" style={{ marginTop: 6 }} action={onVerify}>Verify with Apex</BusyButton></div>
    </>
  );
  if (s.sentVia === "indica" && s.submitCount > 0) return ( // last accepted by Indica (it gives no tracking ID per link)
    <>
      {accepted("Indica")}{lastAnswer}{note}
      <div style={{ marginTop: 4 }}><b>{s.apexStatus || "Sent to Indica"}</b></div>
      {updated}
      <div>{sendButton}</div>
    </>
  );
  if (s.status === "Indexed") return <><Badge type="Indexed">Marked Indexed</Badge>{lastAnswer}<div>{sendButton}</div></>;
  if (s.apexNote) return <><Badge type="Failed">✗ Not sent</Badge>{note}{lastAnswer}<div>{sendButton}</div></>;
  return <><Badge type="Pending">Not sent yet</Badge>{lastAnswer}<div>{sendButton}</div></>;
}
