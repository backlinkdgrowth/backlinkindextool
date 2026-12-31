import { useEffect, useRef } from "react";
import { api, currentRev } from "../lib/api.js";

const wait = ms => new Promise(r => setTimeout(r, ms));

/* Every 2 seconds the page asks the Google Sheet "has anything changed?" (a tiny request).
   When something changed, anywhere, by anyone, it reloads its data in place.
   A refresh never logs you out: network errors and busy servers are ignored and tried again,
   and a "signed out" answer is checked a second time before the page signs out. */
export function useLiveRefresh({ on, role, session, isBusy, reload, every = 2000 }) {
  const latest = useRef({});
  useEffect(() => { latest.current = { isBusy, reload }; });

  useEffect(() => {
    if (!on) return;
    const { token, end } = session;
    let running = false;
    const ask = () => api("rev", { role }, token.current);

    async function tick() {
      if (running || !token.current || document.hidden || latest.current.isBusy()) return;
      running = true;
      try {
        const r = await ask();
        if (r.rev !== currentRev()) await latest.current.reload();
      } catch (err) {
        if (err.code === "auth" && token.current) {
          await wait(1500);
          try { await ask(); } catch (again) { if (again.code === "auth" && token.current) end(again.message); }
        }
      } finally { running = false; }
    }

    const timer = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [on, role, every]); // eslint-disable-line react-hooks/exhaustive-deps
}
