/* Sign-in is kept in the browser until Log out. role is "admin" or "user". */
import { api } from "./api.js";

const TOKEN_KEY = { admin: "lix_admin_token", user: "lix_user_token" };

export const getToken = role => localStorage.getItem(TOKEN_KEY[role]) || "";
export const setToken = (role, token) => localStorage.setItem(TOKEN_KEY[role], token);

// wipes everything this dashboard saved in the browser for this role, plus the browser's page cache
async function clearAll(role) {
  [localStorage, sessionStorage].forEach(store => {
    Object.keys(store).forEach(k => { if (k.startsWith("lix_" + role) || k === "lix_db_v1") store.removeItem(k); });
  });
  if (window.caches && caches.keys) {
    // never let a slow browser cache hold up the logout: give it at most 1 second
    const wipe = caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))));
    try { await Promise.race([wipe, new Promise(r => setTimeout(r, 1000))]); } catch { /* not important */ }
  }
}

// ends the session on the Google Sheet, clears the browser, and reloads a clean page (nothing left in memory)
export async function signOut(role, token, msg) {
  if (token) { try { await api("logout", {}, token); } catch { /* sign out here anyway */ } }
  await clearAll(role);
  if (msg) sessionStorage.setItem("lix_msg", msg);
  location.replace(location.pathname);
}

// the message to show on the login page after a sign-out
export function takeMessage() {
  const msg = sessionStorage.getItem("lix_msg") || "";
  sessionStorage.removeItem("lix_msg");
  return msg;
}

// log out in one tab = log out in every open tab of this dashboard
export function watchSignOut(role) {
  window.addEventListener("storage", e => {
    if ((e.key === TOKEN_KEY[role] && !e.newValue) || e.key === null) location.replace(location.pathname);
  });
  // the Back button must not show a signed-in page from the browser's memory after Log out
  window.addEventListener("pageshow", e => { if (e.persisted && !getToken(role)) location.replace(location.pathname); });
}
