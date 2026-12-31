import { useEffect } from "react";

/* Logs out after 30 minutes without activity. The time of the last activity is kept in the
   browser, so using one tab keeps the other tabs signed in, and the time also counts while the
   computer sleeps or the page is closed. The 2-second live refresh is not activity. */
export const IDLE_MINUTES = 30;

const KEY = "lix_user_active"; // removed on log out, like everything that starts with lix_user
const EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"];

const idleMs = () => {
  const last = Number(localStorage.getItem(KEY));
  return last ? Date.now() - last : 0;
};
export const isIdle = () => idleMs() >= IDLE_MINUTES * 60000;
export const markActive = () => localStorage.setItem(KEY, String(Date.now()));

export function useIdleLogout(on, logout) {
  useEffect(() => {
    if (!on) return;
    const message = "You were logged out after " + IDLE_MINUTES + " minutes of inactivity.";
    const check = () => { if (isIdle()) logout(message); };
    // the time is checked first: moving the mouse after 30 minutes must not bring the session back
    const active = () => {
      if (isIdle()) return logout(message);
      if (!localStorage.getItem(KEY) || idleMs() > 5000) markActive(); // saved at most every 5 seconds
    };
    active();
    const timer = setInterval(check, 5000);
    EVENTS.forEach(name => window.addEventListener(name, active, { capture: true, passive: true }));
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      EVENTS.forEach(name => window.removeEventListener(name, active, { capture: true }));
      document.removeEventListener("visibilitychange", check);
    };
  }, [on, logout]);
}
