import { useMemo, useState } from "react";
import { plural } from "../lib/format.js";
import { toast } from "../lib/toast.js";
import { SendFailed, SendResult } from "./ResultModal.jsx";

const without = (set, ids) => { const next = new Set(set); ids.forEach(id => next.delete(id)); return next; };

// Which links are ticked, which are being sent right now, and the latest answer for each link
export function useLinkSender({ state, service, call, load, showResult }) {
  const [ticked, setTicked] = useState(() => new Set());
  const [sending, setSending] = useState(() => new Set());
  const [answers, setAnswers] = useState({}); // link id -> { ok, text, at }

  // forget ticks on links that are gone
  const selected = useMemo(() => new Set(state.links.filter(s => ticked.has(s.id)).map(s => s.id)), [state.links, ticked]);

  const tick = (ids, on) => setTicked(old => (on ? new Set([...old, ...ids]) : without(old, ids)));

  // sends links to the chosen service, then shows its answer for each one (in a popup and under the link)
  async function send(ids) {
    const urls = new Map(state.links.filter(s => ids.includes(s.id)).map(s => [s.id, s.url]));
    setSending(old => new Set([...old, ...ids]));
    tick(ids, false);

    let reply = null, failure = null;
    try { reply = await call("apexSend", { ids, via: service.id }); } catch (err) { failure = err; }

    const byUrl = new Map((reply?.results || []).map(x => [x.url, x])), at = Date.now(), fresh = {};
    ids.forEach(id => {
      const x = byUrl.get(urls.get(id));
      fresh[id] = x?.ok
        ? { ok: true, at, text: "Submitted successfully" + (x.count ? " (time " + x.count + ")" : "") + (x.trackingId ? ", tracking ID " + x.trackingId : "") }
        : { ok: false, at, text: "Not submitted: " + (x ? x.text.replace(/^Not sent: /, "") : failure?.message || reply.error || service.name + " did not return a result for this link") };
    });

    // reload first, so the rows already show the new status when the answer appears
    try { await load(); } catch { /* the live refresh tries again */ }
    setAnswers(old => ({ ...old, ...fresh }));
    setSending(old => without(old, ids));

    if (failure) return showResult(service.full + " result", <SendFailed count={ids.length} message={failure.message} />);
    const ok = ids.filter(id => fresh[id].ok).length;
    toast(ok + " of " + plural(ids.length, "link") + " submitted successfully", ok === ids.length ? "ok" : "err");
    showResult((reply.via === "indica" ? "Indica" : "Apex Indexer") + " result", <SendResult r={reply} />);
  }

  return { selected, sending, answers, tick, send };
}
