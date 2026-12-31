import { useState } from "react";
import { BusyButton, Divider, Field, Notice } from "../components/ui.jsx";
import { useBusy } from "../hooks/useBusy.js";
import { usePending } from "../hooks/usePending.js";
import { download } from "../lib/browser.js";
import { ask } from "../lib/dialog.js";
import { clampCredits, fmt, hasValue, MAX_CREDITS, num, plural } from "../lib/format.js";
import { toast, toastError } from "../lib/toast.js";
import { ENGINES, viaFullName } from "./service.js";

export function SettingsTab({ state, service, call, load, act, session, onDefaultSaved }) {
  return (
    <>
      <div className="card">
        <DefaultCredits state={state} act={act} onSaved={onDefaultSaved} />
        <Divider />
        <CreditsForEveryone act={act} />
      </div>
      <div className="card">
        <AdminLogin state={state} call={call} session={session} />
        <Divider />
        <Backup state={state} call={call} act={act} />
      </div>
      <IndexingService state={state} service={service} act={act} />
      <div className="card">
        <ApiKey id="apex" name="Apex" full="Apex Indexer" service={state.apex} placeholder="Paste your Apex Indexer API key"
          intro="Sends submitted links to apexindexer.com for indexing and brings back their status. The key is saved in your Google Script and never shown to users."
          removedMsg="API key removed" call={call} load={load} act={act} />
        <p className="hint" style={{ margin: "14px 0 0" }}>The status of links sent to Apex is checked every hour. "Indexed" from Apex marks the link Indexed, and a failed result marks it Failed.</p>
      </div>
      <div className="card">
        <ApiKey id="indica" name="Indica" full="Indica" service={state.indica} placeholder="Paste your Indica API key (starts with sk_)"
          intro="Sends submitted links to indica30s.com for indexing. The key is saved in your Google Script and never shown to users."
          removedMsg="Indica API key removed" call={call} load={load} act={act} />
        <Divider />
        <SearchEngines indica={state.indica} act={act} />
      </div>
    </>
  );
}

const creditBox = { className: "input", type: "number", min: "0", max: MAX_CREDITS, step: "1" };

function DefaultCredits({ state, act, onSaved }) {
  const [credits, setCredits] = useState(state.defaultCredits);
  const [busy, run] = useBusy();
  async function save(e) {
    e.preventDefault();
    const r = await run(() => act("setDefault", { credits: clampCredits(credits) }, "Default saved"));
    if (r) { setCredits(r.state.defaultCredits); onSaved(r.state.defaultCredits); }
  }
  return (
    <>
      <h2>Default credits</h2>
      <p className="sub">Pre-filled when you generate new users. Any number. Credits never reset: each link a user submits uses 1.</p>
      <form id="defForm" onSubmit={save}>
        <Field><input id="defCredits" aria-label="Default credits" {...creditBox} value={credits} onChange={e => setCredits(e.target.value)} /></Field>
        <BusyButton type="submit" busy={busy}>Save</BusyButton>
      </form>
    </>
  );
}

function CreditsForEveryone({ act }) {
  const [credits, setCredits] = useState("10");
  const [busy, run] = useBusy();
  async function apply(e) {
    e.preventDefault();
    if (!credits.trim()) return toast("Type a number of credits", "err");
    const n = clampCredits(credits);
    if (await ask({ title: "Apply credits to everyone", okText: "Apply to everyone", danger: true, message: <>Set every user's credits left to <b>{num(n)}</b>? Their current balances are replaced.</> })) run(() => act("applyAll", { credits: n }, "Applied to all users"));
  }
  return (
    <>
      <h2>Apply credits to everyone</h2>
      <p className="sub">Sets every user's credits left to the same number.</p>
      <form id="allForm" style={{ display: "flex", gap: 8 }} onSubmit={apply}>
        <input id="allCredits" aria-label="Credits for every user" {...creditBox} value={credits} onChange={e => setCredits(e.target.value)} />
        <BusyButton type="submit" busy={busy}>Apply</BusyButton>
      </form>
    </>
  );
}

function AdminLogin({ state, call, session }) {
  const [username, setUsername] = useState(state.adminUser);
  const [current, setCurrent] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, run] = useBusy();
  async function save(e) {
    e.preventDefault();
    setError("");
    try {
      const r = await run(() => call("changeAdmin", { username: username.trim(), current, newPassword }));
      session.save(r.token);
      setCurrent(""); setNewPassword("");
      toast("Admin login updated");
    } catch (err) { setError(err.message); }
  }
  return (
    <>
      <h2>Admin login</h2>
      <p className="sub">Change the admin username and password.</p>
      <form id="pwForm" onSubmit={save}>
        <Field label="Username" id="newAU"><input id="newAU" className="input" required value={username} onChange={e => setUsername(e.target.value)} /></Field>
        <Field label="Current password" id="curAP"><input id="curAP" className="input" type="password" required value={current} onChange={e => setCurrent(e.target.value)} /></Field>
        <Field label="New password (min 6 characters)" id="newAP"><input id="newAP" className="input" type="password" minLength="6" required value={newPassword} onChange={e => setNewPassword(e.target.value)} /></Field>
        <div id="pwErr" className="form-error">{error}</div>
        <BusyButton type="submit" busy={busy}>Update login</BusyButton>
      </form>
    </>
  );
}

// reads a backup file; also understands backups from the first (browser-only) version
function readBackup(text) {
  const data = JSON.parse(text);
  if (!data.users || !(data.links || data.submissions)) throw new Error("not a backup");
  if (data.links) return { users: data.users, links: data.links, defaultCredits: data.defaultCredits };
  const names = Object.fromEntries(data.users.map(u => [u.id, u.username]));
  return {
    users: data.users, defaultCredits: data.settings?.defaultCredits,
    links: data.submissions.map(s => ({ id: s.id, userId: s.userId, username: names[s.userId] || "", url: s.url, date: s.date, ts: s.ts, status: s.status }))
  };
}

function Backup({ state, call, act }) {
  async function save() {
    try {
      const { ok, ...data } = await call("backup"); // eslint-disable-line no-unused-vars
      download("link-indexing-backup-" + state.today + ".json", JSON.stringify(data, null, 2), "application/json");
    } catch (err) { toastError(err); }
  }
  async function restore(e) {
    const file = e.target.files[0];
    if (!file) return;
    const text = file.text();
    e.target.value = "";
    let data;
    try { data = readBackup(await text); } catch { return toast("Not a valid backup file", "err"); }
    if (await ask({ title: "Restore backup", okText: "Restore backup", danger: true, message: "Restore this backup? Users are replaced with the ones in the file. Links that are not in the file are kept." })) act("restore", { data }, "Backup restored");
  }
  const askWipe = () => ask({ title: "Delete all data", okText: "Delete everything", danger: true, message: <>Delete <b>ALL</b> users and links from the dashboard? Users cannot be brought back. A copy of the links stays in the DeletedLinks tab of your Google Sheet.</> });
  const wipe = () => act("wipe", {}, "All data deleted");
  return (
    <>
      <h2>Backup</h2>
      <p className="sub">Everything is saved in your Google Sheet. You can also download a copy as a file, or restore one.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <BusyButton id="exportBtn" className="btn ghost" action={save}>Download backup</BusyButton>
        <label className="btn ghost">Restore backup<input id="importFile" type="file" accept=".json" hidden onChange={restore} /></label>
        <BusyButton id="wipeBtn" className="btn danger" ask={askWipe} action={wipe}>Delete all data</BusyButton>
      </div>
    </>
  );
}

function IndexingService({ state, service, act }) {
  const [chosen, saveChosen] = usePending(service.id);
  const [auto, saveAuto] = usePending(service.auto);
  const perLink = plural(service.perLink, "credit") + " per link";
  const connection = x => (!x.hasKey ? "No API key yet" : "Connected, " + (hasValue(x.credits) ? x.credits + " credits" : "key saved"));
  const option = (id, site) => (
    <label className="svc-opt">
      <input type="radio" name="indexer" value={id} checked={chosen === id}
        onChange={e => { e.target.blur(); saveChosen(id, () => act("setIndexer", { name: id }, "Links will now be sent with " + viaFullName(id))); }} />{" "}
      <span><b>{viaFullName(id)}</b><br /><span className="hint">{site}. {connection(state[id])}</span></span>
    </label>
  );
  return (
    <div className="card">
      <h2>Indexing service</h2>
      <p className="sub">Choose which API the "Submit for indexing" buttons use. You can switch any time; each link shows which service it was sent with.</p>
      <div className="svc-pick">{option("apex", "apexindexer.com")}{option("indica", "indica30s.com")}</div>
      <Notice type={service.hasKey ? "ok" : "warn"} id="svcNow" style={{ marginTop: 12 }}>
        Links are now sent with <b>{service.full}</b> ({perLink}).
        {!service.hasKey && <><br />Add the {service.full} API key below first, or the Submit buttons stay locked.</>}
      </Notice>
      <Divider />
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
        <input id="apexAuto" type="checkbox" style={{ marginTop: 3 }} checked={auto} disabled={!service.hasKey}
          onChange={e => { const on = e.target.checked; e.target.blur(); saveAuto(on, () => act("apexSetAuto", { on }, on ? "New links will go to " + service.full + " automatically" : "Automatic sending turned off")); }} />
        <span><b>Send new links automatically</b><br /><span id="autoHint" className="hint">
          Each link a user submits goes to {service.full} straight away ({plural(service.perLink, service.name + " credit")} per link). Keep this off to choose yourself: use "Submit for indexing" beside each link, or tick links and click "Submit selected for indexing" on the Submitted links tab.
        </span></span>
      </label>
    </div>
  );
}

// one card part for Apex and Indica. id is also the start of the server actions: apexSaveKey, indicaSaveKey, ...
function ApiKey({ id, name, full, service: x, intro, placeholder, removedMsg, call, load, act }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, run] = useBusy();

  async function save(e) {
    e.preventDefault();
    setError("");
    if (!key.trim()) return setError("Paste the API key first.");
    try {
      await run(async () => {
        const r = await call(id + "SaveKey", { key: key.trim() });
        setKey("");
        toast("Key saved. " + name + " credits: " + r.credits);
        await load();
      });
    } catch (err) { setError(err.message); }
  }
  async function balance() {
    const r = await act(id + "Balance", {});
    if (r) toast(name + " credits: " + r.answer.credits);
  }
  const askRemove = () => ask({ title: "Remove API key", okText: "Remove key", danger: true, message: "Remove the " + full + " API key? Links will stop going to " + name + " until you add it again." });
  const remove = () => act(id + "RemoveKey", {}, removedMsg);

  return (
    <>
      <h2>{full} API</h2>
      <p className="sub">{intro}</p>
      <Notice type={!x.hasKey ? "warn" : x.lastError ? "err" : "ok"} id={id + "Status"}>
        {!x.hasKey ? "No API key added yet." : <>
          Connected with the key ending <b>{x.keyHint}</b>. {name} credits: <b>{x.credits}</b>{x.checkedAt && " (checked " + fmt(x.checkedAt) + ")"}
          {hasValue(x.inProcess) && <><br />In process: <b>{x.inProcess}</b>, processed in total: <b>{x.processed}</b></>}
          {x.lastError && <><br />Last problem: {x.lastError}</>}
        </>}
      </Notice>
      <form id={id + "KeyForm"} onSubmit={save}>
        <Field label="API key" id={id + "Key"}>
          <input id={id + "Key"} className="input" type="password" autoComplete="off" placeholder={placeholder} value={key} onChange={e => setKey(e.target.value)} />
        </Field>
        <div id={id + "Err"} className="form-error">{error}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <BusyButton type="submit" busy={busy}>Save and test key</BusyButton>
          <BusyButton id={id + "BalBtn"} className="btn ghost" disabled={!x.hasKey} action={balance}>Check balance</BusyButton>
          <BusyButton id={id + "DelBtn"} className="btn danger" disabled={!x.hasKey} ask={askRemove} action={remove}>Remove key</BusyButton>
        </div>
      </form>
    </>
  );
}

function SearchEngines({ indica, act }) {
  const [engines, saveEngines] = usePending(indica.engines || []);
  const perLink = indica.perLink || 1;
  const names = ["Google", ...ENGINES.filter(([id]) => (indica.engines || []).includes(id)).map(([, name]) => name)];
  function toggle(e) {
    const { value, checked } = e.target;
    e.target.blur();
    const next = ENGINES.map(([id]) => id).filter(id => (id === value ? checked : engines.includes(id)));
    saveEngines(next, () => act("indicaSetEngines", { engines: next }, "Search engines saved: Google" + (next.length ? " + " + next.length + " more" : " only")));
  }
  return (
    <>
      <b>Search engines</b>
      <p className="hint" style={{ margin: "4px 0 8px" }}>Google is always included (1 credit per link). Each extra engine adds 1 more credit per link.</p>
      <div id="indicaEngines" className="svc-engines">
        <label><input type="checkbox" checked disabled readOnly /> Google</label>
        {ENGINES.map(([id, name]) => <label key={id}><input type="checkbox" value={id} checked={engines.includes(id)} onChange={toggle} /> {name}</label>)}
      </div>
      <p id="indicaCost" className="hint" style={{ margin: "8px 0 0" }}>Each link uses <b>{plural(perLink, "Indica credit")}</b>: {names.join(" + ")}.</p>
    </>
  );
}
