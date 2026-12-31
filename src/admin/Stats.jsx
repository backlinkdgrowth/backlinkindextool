import { fmt, hasValue, num } from "../lib/format.js";

function Stat({ id, label, labelId, value, note, noteId }) {
  return (
    <div className="card stat">
      <div id={labelId} className="label">{label}</div>
      <div id={id} className="value">{value}</div>
      <div id={noteId} className="note">{note}</div>
    </div>
  );
}

export function Stats({ stats, service }) {
  return (
    <div className="grid stats">
      <Stat id="stUsers" label="Users" value={stats.users} note={stats.active + " active"} />
      <Stat id="stToday" label="Links today" value={stats.today} note={num(stats.cap) + " credits left (all users)"} />
      <Stat id="stPending" label="Pending" value={stats.pending} note="waiting for indexing" />
      <Stat id="stIndexed" label="Indexed" value={stats.indexed} note={stats.total + " links in total"} />
      <Stat id="stApex" labelId="stApexLabel" noteId="stApexNote" label={service.name + " credits"}
        value={service.hasKey && hasValue(service.credits) ? service.credits : "-"}
        note={!service.hasKey ? service.name + " API key not added" : service.checkedAt ? "checked " + fmt(service.checkedAt) : "connected"} />
    </div>
  );
}
