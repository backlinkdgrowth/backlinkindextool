import { useState } from "react";
import { BusyButton, cx, Notice } from "../components/ui.jsx";
import { plural } from "../lib/format.js";
import { toast } from "../lib/toast.js";

const parseLinks = text => text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);

export function SubmitLinks({ left, used, submitting, onSubmit }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState([]);
  const lines = parseLinks(text), n = lines.length;
  const blocked = left === 0;

  async function submit(e) {
    e.preventDefault();
    if (!n || submitting) return;
    // repeats inside the same paste only use one credit: drop them before sending
    const seen = new Set(), repeats = [];
    lines.forEach(l => { if (seen.has(l)) repeats.push(l); else seen.add(l); });
    const send = [...seen];
    if (send.length > left) return toast("You only have " + left + " credits left", "err");
    const r = await onSubmit(send);
    if (!r) return;
    setResults([...r.results, ...repeats.map(l => ({ ok: false, text: "Skipped, repeated in this list: " + l }))]);
    if (r.added) { toast(plural(r.added, "link") + " submitted"); setText(""); }
  }

  return (
    <section className="card">
      <h2>Submit links for indexing</h2>
      <p className="sub">Paste one URL per line.</p>
      {blocked && <Notice type="err" id="blockedNote">{used === 0
        ? "Your admin has not given you any credits yet."
        : "You have used all your credits. Ask your admin for more credits."}</Notice>}
      <form id="submitForm" onSubmit={submit}>
        <textarea id="links" className="input" rows="8" aria-label="Links to submit" disabled={blocked}
          placeholder={"https://example.com/page-1\nhttps://example.com/page-2"} value={text} onChange={e => setText(e.target.value)} />
        <div id="counter" className={cx("counter", n > left && "over")}>{plural(n, "link")} entered, {plural(left, "credit")} left</div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <BusyButton type="submit" id="submitBtn" busy={submitting} disabled={n === 0 || blocked || n > left}>Submit links</BusyButton>
          <button type="button" id="clearBtn" className="btn ghost" onClick={() => { setText(""); setResults([]); }}>Clear</button>
        </div>
      </form>
      <div id="results" className="results">
        {results.map((x, i) => <div key={i} className={x.ok ? "ok" : "bad"}>{x.text}</div>)}
      </div>
    </section>
  );
}
