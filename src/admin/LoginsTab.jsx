import { useState } from "react";
import { Pager } from "../components/Pager.jsx";
import { BusyButton, EmptyRow, Notice } from "../components/ui.jsx";
import { fmt } from "../lib/format.js";
import { pageOf } from "../lib/links.js";

const place = x => [x.city, x.region, x.country].filter(Boolean).join(", ");

// names: user id -> name of the user, as it is now
export function LoginsTab({ log, supported, names, onRefresh }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = search.trim().toLowerCase();
  const all = log.rows || [];
  const found = !q ? all : all.filter(x => [x.username, names[x.userId], x.ip, place(x), x.isp, x.device, x.os, x.browser].join(" ").toLowerCase().includes(q));
  const view = pageOf(found, page);

  return (
    <>
      <div className="card-head">
        <h2>User logins</h2>
        <div className="spacer" />
        <input id="lgSearch" className="input" style={{ width: 240, padding: "7px 10px" }} placeholder="Search user, IP, city or device" aria-label="Search logins"
          value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        {supported && <BusyButton id="loginsRefreshBtn" className="btn ghost" action={onRefresh}>Refresh</BusyButton>}
      </div>
      <p className="sub">Every time a user signs in: when, from which IP address, on which device and from where. The location comes from the IP address, so the city can be wrong, and a VPN shows the VPN's location. Newest first.</p>
      {!supported && (
        <Notice type="warn" id="loginsNote">
          <b>One more step to start recording logins.</b> In Apps Script paste the new Code.gs (version 14), Save, then Deploy &gt; Manage deployments &gt; edit &gt; Version: New version &gt; Deploy.
        </Notice>
      )}
      <div className="table-wrap">
        <table className="cards">
          <thead><tr><th>Time</th><th>User</th><th>IP address</th><th>Location</th><th>Device</th></tr></thead>
          <tbody id="loginsBody">
            {view.rows.map(x => (
              <tr key={x.id} data-id={x.id}>
                <td className="hint" data-label="Time" style={{ whiteSpace: "nowrap" }}>{fmt(x.ts)}</td>
                <td data-label="User"><div className="mono"><b>{x.username}</b></div>{names[x.userId] && <div className="hint">{names[x.userId]}</div>}</td>
                <td className="mono" data-label="IP address" style={{ wordBreak: "break-all" }}>{x.ip || "Not available"}</td>
                <td data-label="Location"><div>{place(x) || "Not available"}</div>{x.isp && <div className="hint">{x.isp}</div>}</td>
                <td data-label="Device"><div>{x.device || "Unknown"}</div><div className="hint">{[x.os, x.browser].filter(Boolean).join(", ")}</div></td>
              </tr>
            ))}
            {!view.rows.length && <EmptyRow cols={5}>{log.error || (!supported ? "No logins recorded yet." : !log.rows ? "Loading the logins..." : q ? "No logins match your search." : "No logins recorded yet. They show here from the next time a user signs in.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pager id="loginsPager" view={view} onPage={setPage} word="login" />
    </>
  );
}
