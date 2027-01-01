import { useCallback, useEffect, useState } from "react";
import { AskDialog } from "../components/AskDialog.jsx";
import { Shell } from "../components/Shell.jsx";
import { TopBar } from "../components/TopBar.jsx";
import { cx, hiddenIf, Notice } from "../components/ui.jsx";
import { useBoot } from "../hooks/useBoot.js";
import { useLiveRefresh } from "../hooks/useLiveRefresh.js";
import { useSavedState } from "../hooks/useSavedState.js";
import { useSession } from "../hooks/useSession.js";
import { api } from "../lib/api.js";
import { isDialogOpen } from "../lib/dialog.js";
import { toast, toastError } from "../lib/toast.js";
import { CredentialsModal } from "./CredentialsModal.jsx";
import { LinksTab } from "./LinksTab.jsx";
import { LoginsTab } from "./LoginsTab.jsx";
import { LogTab } from "./LogTab.jsx";
import { ResultModal } from "./ResultModal.jsx";
import { currentService, recordsLogins, withDefaults } from "./service.js";
import { SettingsTab } from "./SettingsTab.jsx";
import { Stats } from "./Stats.jsx";
import { useLinkRemover } from "./useLinkRemover.js";
import { useLinkSender } from "./useLinkSender.jsx";
import { UsersTab } from "./UsersTab.jsx";

const TABS = [["users", "Users"], ["links", "Submitted links"], ["logins", "User logins"], ["apexlog", "API log"], ["settings", "Settings"]];

export function AdminApp({ notice }) {
  const session = useSession("admin");
  const { call } = session;
  const [state, setState] = useState(null); // everything the server sent: users, links, stats, services
  const [signedIn, setSignedIn] = useState(() => !!session.token.current);
  const screen = state ? "app" : signedIn ? "boot" : "login";

  const load = useCallback(async () => {
    const asked = Date.now();
    const r = await call("state");
    const clockOffset = r.now ? r.now - Math.round((asked + Date.now()) / 2) : 0;
    const next = withDefaults({ ...r, clockOffset });
    setState(next);
    return next;
  }, [call]);

  const bootMsg = useBoot(signedIn, load);
  const login = (username, password) => api("adminLogin", { username, password }).then(r => { session.save(r.token); setSignedIn(true); });

  return (
    <Shell screen={screen} logo="A" title="Admin Dashboard" bootMsg={bootMsg} login={{
      intro: "Sign in to manage users, credits and submitted links.",
      userLabel: "Username", ids: ["au", "ap"], notice, onLogin: login,
      setupText: "Not connected to Google Sheets yet. Open config.js and paste your Apps Script Web App URL. The steps are in SETUP - Google Sheets.txt."
    }}>
      {state && <Dashboard state={state} session={session} load={load} />}
    </Shell>
  );
}

function Dashboard({ state, session, load }) {
  const { call } = session;
  const [savedTab, setTab] = useSavedState("tab", "users");
  const tab = TABS.some(([name]) => name === savedTab) ? savedTab : "users";
  const [log, setLog] = useState({ rows: null, error: "" });
  const [logins, setLogins] = useState({ rows: null, error: "" });
  const [result, setResult] = useState({ open: false, title: "Apex Indexer", body: null });
  const [creds, setCreds] = useState({ open: false, list: [] });
  const [newUserCredits, setNewUserCredits] = useState(state.defaultCredits);

  const service = currentService(state);
  const showResult = (title, body) => setResult({ open: true, title, body });
  const sender = useLinkSender({ state, service, call, load, showResult });
  const remover = useLinkRemover({ state, call, load });

  const loadLog = () => call("apexLog").then(r => setLog({ rows: r.rows, error: "" }), err => setLog({ rows: null, error: err.message }));
  const hasLogins = recordsLogins(state);
  // a failed refresh keeps the rows that are already on the screen
  const loadLogins = () => call("logins").then(r => setLogins({ rows: r.rows, error: "" }), err => setLogins(l => ({ rows: l.rows, error: err.message })));
  // these two tabs load their rows only when they are open
  const loadTab = name => (name === "apexlog" ? loadLog() : name === "logins" && hasLogins ? loadLogins() : undefined);
  const openTab = name => { setTab(name); loadTab(name); };
  useEffect(() => { loadTab(tab); }, [hasLogins]); // eslint-disable-line react-hooks/exhaustive-deps -- page refreshed on one of these tabs, or Code.gs was just updated
  const reload = () => load().then(() => loadTab(tab));
  const refresh = () => reload().then(() => toast("Up to date"), toastError);

  // run a change on the sheet, then reload everything.
  // Gives { answer, state } when it worked, or null when it failed (the problem is shown as a message)
  const act = async (action, data, okMsg) => {
    try {
      const answer = await call(action, data);
      const newest = await load();
      if (okMsg) toast(okMsg);
      return { answer, state: newest };
    } catch (err) {
      toastError(err);
      load().catch(() => {});
      return null;
    }
  };

  // no refresh while a dropdown or popup is open, a credit number is being typed, or links are being sent or deleted
  function isBusy() {
    const a = document.activeElement;
    return sender.sending.size > 0 || !!remover.progress || isDialogOpen() || creds.open || result.open || a?.tagName === "SELECT" || (a?.tagName === "INPUT" && !!a.closest("#userBody"));
  }
  useLiveRefresh({ on: true, role: "admin", session, isBusy, reload });

  const shared = { state, service, call, load, act };
  return (
    <>
      <TopBar logo="A" name="Admin Dashboard" refreshId="topRefreshBtn" onRefresh={refresh} onLogout={session.logout}>
        <a href="user.html" target="_blank" rel="noopener" className="btn ghost sm">Open user dashboard</a>
      </TopBar>
      <main>
        <Stats stats={state.stats} service={service} />
        <nav className="tabs">
          {TABS.map(([name, label]) => (
            <button key={name} type="button" className={cx("tab", tab === name && "active")} data-tab={name} onClick={() => openTab(name)}>{label}</button>
          ))}
        </nav>
        <Notice type={hiddenIf(!state.oldScript, "err")} id="versionNote">
          <b>Update needed to protect your links.</b> Your Google Script is running an older Code.gs. In Apps Script paste the new Code.gs, Save, then Deploy &gt; Manage deployments &gt; edit &gt; Version: New version &gt; Deploy.
        </Notice>

        {/* every tab stays loaded, so text you typed is still there when you come back */}
        <section id="tab-users" className={hiddenIf(tab !== "users", "grid")}>
          <UsersTab {...shared} credits={newUserCredits} setCredits={setNewUserCredits} showCreds={list => setCreds({ open: true, list })} />
        </section>
        <section id="tab-links" className={hiddenIf(tab !== "links", "card")}>
          <LinksTab {...shared} sender={sender} remover={remover} onRefresh={refresh} showResult={showResult} />
        </section>
        <section id="tab-logins" className={hiddenIf(tab !== "logins", "card")}>
          <LoginsTab log={logins} supported={hasLogins} names={Object.fromEntries(state.users.map(u => [u.id, u.label]))} onRefresh={loadLogins} />
        </section>
        <section id="tab-apexlog" className={hiddenIf(tab !== "apexlog", "card")}>
          <LogTab log={log} onRefresh={loadLog} />
        </section>
        <section id="tab-settings" className={hiddenIf(tab !== "settings", "grid two")}>
          <SettingsTab {...shared} session={session} onDefaultSaved={setNewUserCredits} />
        </section>
      </main>
      <ResultModal {...result} onClose={() => setResult(r => ({ ...r, open: false }))}
        onOpenLog={() => { setResult(r => ({ ...r, open: false })); openTab("apexlog"); }} />
      <AskDialog />
      <CredentialsModal {...creds} onClose={() => setCreds(c => ({ ...c, open: false }))} />
    </>
  );
}
