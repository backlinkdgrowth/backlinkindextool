import { useCallback, useRef } from "react";
import { api } from "../lib/api.js";
import { getToken, setToken, signOut } from "../lib/session.js";

// The signed-in session of one dashboard. call() sends a request with the token,
// and signs out by itself when the server says the session has ended.
export function useSession(role) {
  const token = useRef(null);
  if (token.current === null) token.current = getToken(role);

  const save = useCallback(t => { token.current = t; setToken(role, t); }, [role]);

  // session ended on the server (disabled, new password, deleted): clear everything and show the login page
  const end = useCallback(msg => { token.current = ""; signOut(role, "", msg); }, [role]);

  const logout = useCallback((msg = "You have been logged out.") => {
    const t = token.current;
    if (!t) return; // already logging out
    token.current = ""; // stops the live refresh
    return signOut(role, t, msg);
  }, [role]);

  const call = useCallback((action, data) => api(action, data, token.current).catch(err => {
    if (err.code === "auth") end(err.message);
    throw err;
  }), [end]);

  return { token, save, end, logout, call };
}
