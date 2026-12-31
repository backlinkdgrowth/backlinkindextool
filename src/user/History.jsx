import { useMemo, useRef, useState } from "react";
import { Pager } from "../components/Pager.jsx";
import { SearchRow } from "../components/SearchRow.jsx";
import { StatusFilter } from "../components/StatusFilter.jsx";
import { Badge, EmptyRow } from "../components/ui.jsx";
import { fmt } from "../lib/format.js";
import { pageOf, searchLinks } from "../lib/links.js";

const NO_FILTERS = { range: "all", date: "", status: "", search: "" };

function filterLinks(data, f) {
  const cutoff = f.range === "7" ? Date.now() - 7 * 864e5 : 0;
  const inTime = s => (f.date ? s.date === f.date : f.range === "today" ? s.date === data.today : Number(s.ts) >= cutoff);
  return searchLinks(data.links.filter(s => inTime(s) && (!f.status || s.status === f.status)), f.search);
}

export function History({ data, page, setPage }) {
  const card = useRef(null);
  const [filters, setFilters] = useState(NO_FILTERS);
  const view = useMemo(() => pageOf(filterLinks(data, filters), page), [data, filters, page]);
  const change = part => { setFilters(f => ({ ...f, ...part })); setPage(1); };

  return (
    <section className="card" style={{ marginTop: 16 }} ref={card}>
      <div className="card-head">
        <h2>My submissions</h2>
        <div className="spacer" />
        <div className="filters">
          {/* a date and a range do not mix: choosing one resets the other */}
          <select id="fRange" className="input" aria-label="Time" value={filters.range} onChange={e => change({ range: e.target.value, date: "" })}>
            <option value="all">All time</option>
            <option value="7">Last 7 days</option>
            <option value="today">Today</option>
          </select>
          <label className="date-pick" htmlFor="fDate">Date <input id="fDate" className="input" type="date" title="Show the links submitted on this date"
            value={filters.date} onChange={e => change({ date: e.target.value, range: "all" })} /></label>
          <StatusFilter value={filters.status} onChange={status => change({ status })} />
        </div>
      </div>
      <SearchRow value={filters.search} onChange={search => change({ search })} onSearch={() => setPage(1)} onClear={() => change(NO_FILTERS)} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>URL</th><th>Submitted</th><th>Status</th></tr></thead>
          <tbody id="histBody">
            {view.rows.map((s, i) => (
              <tr key={s.id ?? view.start + i}>
                <td>{view.start + i + 1}</td>
                <td className="url"><a href={s.url} target="_blank" rel="noopener">{s.url}</a></td>
                <td>{fmt(s.ts)}</td>
                <td><Badge type={s.status}>{s.status}</Badge></td>
              </tr>
            ))}
            {!view.rows.length && <EmptyRow cols={4}>{filters.search.trim() ? "No links match your search."
              : filters.date ? "No links were submitted on this date." : "No submissions here yet."}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pager id="histPager" view={view} onPage={p => { setPage(p); card.current.scrollIntoView(); }} />
    </section>
  );
}
