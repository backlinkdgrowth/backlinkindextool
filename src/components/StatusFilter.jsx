import { STATUSES } from "../lib/links.js";

export function StatusFilter({ value, onChange }) {
  return (
    <select id="fStatus" className="input" aria-label="Status" value={value} onChange={e => { onChange(e.target.value); e.target.blur(); }}>
      <option value="">All statuses</option>
      {STATUSES.map(s => <option key={s}>{s}</option>)}
    </select>
  );
}
