import { useCallback, useState } from "react";
import { Shell } from "../components/Shell.jsx";
import { TopBar } from "../components/TopBar.jsx";
import { useBoot } from "../hooks/useBoot.js";
import { isIdle, markActive, useIdleLogout } from "../hooks/useIdleLogout.js";
import { useLiveRefresh } from "../hooks/useLiveRefresh.js";
import { useSession } from "../hooks/useSession.js";
import { api } from "../lib/api.js";
import { toast, toastError } from "../lib/toast.js";
import { deviceInfo, ipInfo } from "../lib/visitor.js";
import { CreditMeter } from "./CreditMeter.jsx";
import { History } from "./History.jsx";
import { IdleWarning } from "./IdleWarning.jsx";
import { SubmitLinks } from "./SubmitLinks.jsx";

// adds the IP address and location to the sign-in the sheet just recorded. Runs in the background and
// never shows an error: the user is already in. (api, not call: a failure here must not sign anyone out)
async function reportLogin({ loginId, token }) {
  if (!loginId) return; // Code.gs before version 14 does not record logins
  const info = await ipInfo();
  if (info) await api("loginInfo", { loginId, ...info }, token).catch(() => {});
}

export function UserApp({ notice }) {
  const session = useSession("user");
  const [data, setData] = useState(null); // the server's answer: user, left, used, today, links
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [hasToken] = useState(() => !!session.token.current);
  const screen = data ? "app" : hasToken ? "boot" : "login";

  const [expired] = useState(() => hasToken && isIdle()); // opened again after a long break
  const { call } = session;
  const reload = useCallback(() => call("me").then(setData), [call]);
  const bootMsg = useBoot(hasToken && !expired, reload);
  const idle = useIdleLogout(hasToken || !!data, session.logout);

  // admin changes to credits or link status show up by themselves
  useLiveRefresh({ on: !!data, role: "user", session, isBusy: () => submitting, reload });

  const login = async (username, password) => {
    const r = await api("userLogin", { username, password, ...await deviceInfo() });
    markActive(); session.save(r.token); setData(r);
    reportLogin(r);
  };
  const refresh = () => reload().then(() => toast("Up to date"), toastError);

  async function submit(urls) {
    setSubmitting(true);
    try {
      const r = await call("submit", { urls });
      if (r.added) setPage(1);
      setData(r);
      return r;
    } catch (err) {
      toastError(err);
      reload().catch(() => {});
      return null;
    } finally { setSubmitting(false); }
  }

  return (
    <Shell screen={screen} logo="L" title="Link Indexing" bootMsg={bootMsg} login={{
      intro: "Sign in with the User ID and password given by your admin.",
      userLabel: "User ID", placeholder: "user_xxxxxx", ids: ["lu", "lp"], notice, onLogin: login,
      footNote: "For security, your IP address, device and approximate location are recorded when you sign in.",
      setupText: "This dashboard is not connected yet. Ask your admin to finish the Google Sheets setup."
    }}>
      {data && <>
        <TopBar logo="L" name="User Dashboard" refreshId="refreshBtn" onRefresh={refresh} onLogout={session.logout}>
          <div className="who">Signed in as <b id="whoName">{data.user.label ? `${data.user.label} (${data.user.username})` : data.user.username}</b></div>
        </TopBar>
        <main>
          <div className="grid two user-two">
            <div className="grid">
              <CreditMeter left={data.left} used={data.used} />
              <section className="card">
                <h2>How it works</h2>
                <p className="sub" style={{ margin: 0 }}>Each link you submit uses 1 credit. Your admin decides how many credits you get. Credits stay until you use them: they do not expire and do not reset. When they run out, ask your admin for more.</p>
              </section>
            </div>
            <SubmitLinks left={data.left} used={data.used} submitting={submitting} onSubmit={submit} />
          </div>
          <History data={data} page={page} setPage={setPage} />
        </main>
        <IdleWarning {...idle} onLogout={session.logout} />
      </>}
    </Shell>
  );
}
