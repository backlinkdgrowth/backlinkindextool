import { num } from "../lib/format.js";

export function CreditMeter({ left, used }) {
  const total = left + used;
  const color = left === 0 ? "var(--err)" : left <= 3 ? "var(--warn)" : "var(--brand)";
  return (
    <section className="card meter-card">
      <div id="ring" className="ring" style={{ "--p": total ? (left / total) * 100 : 0, "--ring-color": color }}>
        <div className="inner"><div><div id="ringBig" className="big">{num(left)}</div><div className="small">credits left</div></div></div>
      </div>
      <div className="meter-info">
        <h2>My credits</h2>
        <p><b id="leftTxt">{num(left)}</b> credits left</p>
        <p><b id="usedTxt">{num(used)}</b> links submitted so far</p>
      </div>
    </section>
  );
}
