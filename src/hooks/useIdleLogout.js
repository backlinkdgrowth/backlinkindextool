import { useEffect, useState } from "react";

/* Logs out after 30 minutes without activity, with a warning in the last minute.
   The time of the last activity is kept in the browser, so using one tab keeps the other tabs
   signed in, and the time also counts while the computer sleeps or the page is closed.
   The 2-second live refresh is not activity. */
export const IDLE_MINUTES = 30;
const LIMIT = IDLE_MINUTES * 60000, WARNING = 60000;

const KEY = "lix_user_active"; // removed on log out, like everything that starts with lix_user
const EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"];

const idleMs = () => {
  const last = Number(localStorage.getItem(KEY));
  return last ? Date.now() - last : 0;
};
export const isIdle = () => idleMs() >= LIMIT;
export const markActive = () => localStorage.setItem(KEY, String(Date.now()));

// secondsLeft is null, or 60 to 1 while the warning must be shown. stay() keeps the user signed in.
export function useIdleLogout(on, logout) {
  const [secondsLeft, setSecondsLeft] = useState(null);

  const check = () => {
    const left = LIMIT - idleMs();
    if (left <= 0) logout("You were logged out after " + IDLE_MINUTES + " minutes of inactivity.");
    else setSecondsLeft(left <= WARNING ? Math.ceil(left / 1000) : null);
  };

  useEffect(() => {
    if (!on) return;
    // In the last minute (and after it) only the "Stay signed in" button counts, not a moved mouse:
    // the warning would disappear before anyone could read it.
    const active = () => {
      if (idleMs() >= LIMIT - WARNING) return check();
      if (!localStorage.getItem(KEY) || idleMs() > 5000) markActive(); // saved at most every 5 seconds
    };
    active();
    const timer = setInterval(check, 1000);
    EVENTS.forEach(name => window.addEventListener(name, active, { capture: true, passive: true }));
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      EVENTS.forEach(name => window.removeEventListener(name, active, { capture: true }));
      document.removeEventListener("visibilitychange", check);
    };
  }, [on, logout]); // eslint-disable-line react-hooks/exhaustive-deps

  const stay = () => {
    if (isIdle()) return check();
    markActive();
    setSecondsLeft(null);
  };
  return { secondsLeft, stay };
}
