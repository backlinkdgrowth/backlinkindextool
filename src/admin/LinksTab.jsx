import { useEffect, useMemo, useReducer } from "react";
import { Pager } from "../components/Pager.jsx";
import { SearchRow } from "../components/SearchRow.jsx";
import { StatusFilter } from "../components/StatusFilter.jsx";
import { BusyButton, EmptyRow, hiddenIf, Notice, TriCheckbox } from "../components/ui.jsx";
import { ask } from "../lib/dialog.js";
import { useSavedState } from "../hooks/useSavedState.js";
import { plural } from "../lib/format.js";
import { pageOf, searchLinks } from "../lib/links.js";
import { toast, toastError } from "../lib/toast.js";
import { LinkRow } from "./LinkRow.jsx";
import { downloadLinks } from "./linksCsv.js";
import { VerifyResult } from "./ResultModal.jsx";
import { refundsCredits, secondsToWait } from "./service.js";

const NO_FILTERS = { user: "", status: "", date: "", search: "" };

export function LinksTab({ state, service, call, load, act, sender, remover, onRefresh, showResult }) {
  const [filters, setFilters] = useSavedState("filters", NO_FILTERS);
  const [page, setPage] = useSavedState("page", 1);
  const change = part => { setFilters(f => ({ ...f, ...part })); setPage(1); };

  const user = state.users.some(u => u.id === filters.user) ? filters.user : ""; // the user may have been deleted
  const { status, date, search } = filters;
  const found = useMemo(() => searchLinks(state.links.filter(s =>
    (!user || s.userId === user) && (!status || s.status === status) && (!date || s.date === date)), search), [state.links, user, status, date, search]);
  // "Select all" and "Mark this page" only touch the page you are looking at, never the other pages
  const view = pageOf(found, page);

  const names = useMemo(() => new Map(state.users.map(u => [u.id, u.label])), [state.users]);
  const { selected, sending, tick, send } = sender;
  const { progress } = remover;
  const waits = view.rows.map(s => secondsToWait(s, state));
  const eligible = view.rows.filter((s, i) => !waits[i] && !sending.has(s.id));
  useCountdown(waits.some(Boolean));

  const allTicked = eligible.length > 0 && eligible.every(s => selected.has(s.id));
  const selectAll = {
    checked: allTicked, some: eligible.some(s => selected.has(s.id)), disabled: !eligible.length,
    onChange: e => tick(eligible.map(s => s.id), e.target.checked)
  };
  const n = selected.size, cost = plural(n * service.perLink, service.name + " credit");

  async function sendSelected() {
    const ids = state.links.filter(s => selected.has(s.id) && !sending.has(s.id) && !secondsToWait(s, state)).map(s => s.id);
    if (!ids.length) return toast("Tick the links you want to submit first", "err");
    const price = plural(ids.length * service.perLink, service.name + " credit");
    const yes = await ask({ title: "Submit for indexing", okText: "Submit " + plural(ids.length, "link"),
      message: <>Submit <b>{plural(ids.length, "link")}</b> to {service.full}? This uses <b>{price}</b> (you have {service.credits || 0}).</> });
    if (yes) send(ids);
  }
  async function deleteSelected() {
    const links = state.links.filter(s => selected.has(s.id));
    const shown = new Set(found.map(s => s.id)), hidden = links.filter(s => !shown.has(s.id)).length;
    const unsent = links.filter(s => !s.submitCount).length, count = plural(links.length, "link");
    const yes = await ask({ title: "Delete selected links", okText: "Delete " + count, danger: true, message: <>
      Delete <b>{count}</b> from the dashboard? The users will not see them any more either.
      {hidden > 0 && <><br /><b>{hidden} of them {hidden === 1 ? "is" : "are"} not shown with your current search or filters.</b></>}
      <br />{refundsCredits(state) && unsent ? plural(unsent, "link") + " never sent for indexing: 1 credit each goes back to the user." : "No credits are given back to the users."}
      <br />A copy stays in the DeletedLinks tab of your Google Sheet.
    </> });
    if (yes) remover.remove(links.map(s => s.id));
  }
  async function askMarkPage() {
    const ids = view.rows.map(s => s.id);
    if (!ids.length) { toast("No links shown", "err"); return null; }
    const yes = await ask({ title: "Mark as Indexed", okText: "Mark as Indexed", message: <>Mark the <b>{plural(ids.length, "link")}</b> on this page as Indexed?</> });
    return yes && ids;
  }
  const markPage = ids => act("setLinkStatus", { ids, status: "Indexed" }, plural(ids.length, "link") + " marked Indexed");
  async function checkApex() {
    const ids = found.filter(s => s.trackingId).map(s => s.id);
    if (!ids.length) return toast("None of the links shown have been sent to Apex yet", "err");
    const r = (await act("apexCheck", { ids }))?.answer;
    if (r) toast(r.checked + " checked, " + r.indexed + " indexed" + (r.failed ? ", " + r.failed + " failed" : ""));
  }
  async function verify(link) {
    try {
      const r = await call("apexVerify", { id: link.id });
      showResult("Verify with Apex Indexer", <VerifyResult r={r} link={link} />);
      await load();
    } catch (err) { toastError(err); }
  }
  const askRemove = link => ask({ title: "Remove link", okText: "Remove link", danger: true, message: <>
    Remove this link?<br /><span className="mono">{link.url}</span><br />
    {refundsCredits(state) && !link.submitCount ? "It was never sent for indexing, so the user gets 1 credit back." : "The user does not get the credit back."}
  </> });
  async function remove(link) {
    const r = (await act("deleteLink", { id: link.id }))?.answer;
    if (r) toast(r.refunded ? "Link removed, 1 credit given back" : "Link removed");
  }

  return (
    <>
      <div className="card-head">
        <h2>Submitted links</h2>
        <div className="spacer" />
        <div className="filters">
          <select id="fUser" className="input" aria-label="User" value={user} onChange={e => { change({ user: e.target.value }); e.target.blur(); }}>
            <option value="">All users</option>
            {state.users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
          </select>
          <StatusFilter value={status} onChange={v => change({ status: v })} />
          <input id="fDate" className="input" type="date" aria-label="Date" value={date} onChange={e => change({ date: e.target.value })} />
          <BusyButton id="refreshBtn" className="btn ghost" action={onRefresh}>Refresh</BusyButton>
          <BusyButton id="bulkBtn" className="btn ghost" ask={askMarkPage} action={markPage}>Mark this page as Indexed</BusyButton>
          <BusyButton id="apexCheckBtn" className={hiddenIf(service.id !== "apex", "btn ghost")} disabled={!state.apex.hasKey} action={checkApex}
            title="Gets the latest Apex status for all links that match the search and filters">Check Apex status</BusyButton>
          <button type="button" id="csvBtn" className="btn ghost" onClick={() => downloadLinks(found, state.today)}>Export CSV</button>
        </div>
      </div>
      <SearchRow value={search} onChange={v => change({ search: v })} onSearch={() => setPage(1)} onClear={() => change(NO_FILTERS)} />
      <UnsentNote links={state.links} service={service} />
      <div className="bulk-bar">
        <label className="bulk-all"><TriCheckbox id="selAll" {...selectAll} /> Select all links on this page</label>
        <span id="selCount" className="hint">{n ? `${plural(n, "link")} selected (${cost})` : "No links selected"}</span>
        <div className="spacer" />
        <button type="button" id="apexSendBtn" className="btn" disabled={!n || !service.hasKey || sending.size > 0 || !!progress} onClick={sendSelected}
          title={service.hasKey ? "Sends with " + service.full : "Add your " + service.full + " API key under Settings first"}>
          {sending.size > 1 ? "Submitting " + sending.size + " links..." : "Submit selected for indexing" + (n ? " (" + n + ")" : "")}
        </button>
        <button type="button" id="bulkDeleteBtn" className="btn danger" disabled={!n || sending.size > 0 || !!progress} onClick={deleteSelected}>
          {progress ? "Deleting " + (progress.done === undefined ? plural(progress.total, "link") : progress.done + " of " + progress.total) + "..." : "Delete selected" + (n ? " (" + n + ")" : "")}
        </button>
        {progress?.done !== undefined && <button type="button" id="bulkStopBtn" className="btn ghost" disabled={progress.stopping} onClick={remover.stop}>{progress.stopping ? "Stopping..." : "Stop"}</button>}
      </div>
      <div className="table-wrap" inert={!!progress}>
        <table className="cards">
          <thead><tr>
            <th style={{ width: 34 }}><TriCheckbox id="selAllHead" title="Select all links on this page" aria-label="Select all links on this page" {...selectAll} /></th>
            <th>#</th><th>User</th><th>URL</th><th>Submitted</th><th>Status</th><th>Google check</th><th id="thIdx">Indexing ({service.name} API)</th><th />
          </tr></thead>
          <tbody id="linkBody">
            {view.rows.map((s, i) => (
              <LinkRow key={s.id} link={s} userName={names.get(s.userId)} number={view.start + i + 1} wait={waits[i]} service={service}
                sending={sending.has(s.id)} picked={selected.has(s.id)} answer={sender.answers[s.id]}
                onPick={on => tick([s.id], on)} onSend={() => send([s.id])} onVerify={() => verify(s)} askRemove={() => askRemove(s)} onRemove={() => remove(s)}
                onStatus={value => act("setLinkStatus", { ids: [s.id], status: value }, "Status saved")} />
            ))}
            {!view.rows.length && <EmptyRow cols={9}>No links match your search or filters.</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pager id="linkPager" view={view} onPage={p => { setPage(p); document.getElementById("tab-links").scrollIntoView(); }} />
    </>
  );
}

function UnsentNote({ links, service }) {
  const unsent = links.filter(s => !s.submitCount && s.status !== "Indexed").length;
  if (!service.hasKey || !unsent) return null;
  return (
    <Notice type="warn" id="unsentNote">
      <b>{plural(unsent, "link")} {unsent === 1 ? "has" : "have"} not been sent for indexing yet.</b>{" "}
      {service.auto ? "Automatic sending is on, but these were not accepted. The reason is shown on each link."
        : <>Click <b>Submit for indexing</b> beside a link, or tick several links and click <b>Submit selected for indexing</b>.</>}
    </Notice>
  );
}

// redraws twice a second while a link on the page counts down ("Submit again in 3s")
function useCountdown(on) {
  const [, redraw] = useReducer(x => x + 1, 0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(redraw, 500);
    return () => clearInterval(timer);
  }, [on]);
}
