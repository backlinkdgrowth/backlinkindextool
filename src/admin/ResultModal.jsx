import { Badge, Modal, Notice } from "../components/ui.jsx";
import { fmt, plural } from "../lib/format.js";
import { viaFullName, viaName } from "./service.js";

export function ResultModal({ open, title, body, onClose, onOpenLog }) {
  return (
    <Modal id="apexModal" titleId="apexModalTitle" title={title} open={open} onClose={onClose} footer={<>
      <button type="button" id="apexModalLog" className="btn ghost" onClick={onOpenLog}>Open API log</button>
      <button type="button" id="apexModalClose" className="btn" onClick={onClose}>Done</button>
    </>}>
      <div id="apexModalBody">{body}</div>
    </Modal>
  );
}

const breakAll = { wordBreak: "break-all" };

// the proof after sending: the service's own reply, a tracking ID per link, and the real balance before and after
export function SendResult({ r }) {
  const accepted = r.results.filter(x => x.ok).length;
  const name = viaName(r.via), full = viaFullName(r.via);
  const credits = r.creditsBefore != null && r.creditsAfter != null &&
    <><br />{name} credits before: <b>{r.creditsBefore}</b>, after: <b>{r.creditsAfter}</b> (checked live with {name}).</>;
  return (
    <>
      {accepted > 0
        ? <Notice type="ok">✓ <b>{full} confirmed {plural(accepted, "link")}.</b>{r.apexMessage && <><br />{name} replied: "{r.apexMessage}"</>}{credits}</Notice>
        : <Notice type="err">✗ <b>No link was accepted by {full}.</b>{r.error && <><br />{r.error}</>}{credits}</Notice>}
      {r.results.map((x, i) => (
        <div key={i} className="cred"><div className="grow">
          <Badge type={x.ok ? "on" : "Failed"}>{x.ok ? "✓ Accepted" : "✗ Not sent"}</Badge>{" "}
          <span className="mono" style={breakAll}>{x.url}</span><br />
          {x.trackingId ? <><span className="k">Tracking ID</span> <span className="mono">{x.trackingId}</span></> : <span className="hint">{x.text}</span>}
        </div></div>
      ))}
    </>
  );
}

export function SendFailed({ count, message }) {
  return <Notice type="err">✗ <b>The link{count === 1 ? " was" : "s were"} not submitted.</b><br />{message}</Notice>;
}

export function VerifyResult({ r, link }) {
  if (!r.found) return <><Notice type="err">✗ {r.text}</Notice><p className="hint mono" style={breakAll}>{link.url}</p></>;
  const it = r.item, time = t => (t ? fmt(Date.parse(t)) : "-");
  return (
    <>
      <Notice type="ok">✓ <b>Apex Indexer has this link.</b> This answer came live from Apex just now.</Notice>
      <div className="cred"><div className="grow">
        <span className="k">URL</span> <span className="mono" style={breakAll}>{it.url}</span><br />
        <span className="k">Tracking ID</span> <span className="mono">{it.tracking_id}</span><br />
        <span className="k">Apex status</span> <b>{it.status}</b><br />
        <span className="k">Indexed status</span> <b>{it.indexed_status}</b><br />
        <span className="k">Received by Apex</span> {time(it.submitted_at)}<br />
        <span className="k">Last update</span> {time(it.updated_at)}
      </div></div>
    </>
  );
}
