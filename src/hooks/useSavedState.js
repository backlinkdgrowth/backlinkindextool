import { useEffect, useState } from "react";

const PREFIX = "lix_admin_ui_"; // starts with lix_admin, so Log out removes it

function read(key, initial) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PREFIX + key));
    if (saved === null || typeof saved !== typeof initial) return initial;
    return typeof initial === "object" ? { ...initial, ...saved } : saved;
  } catch { return initial; }
}

// useState that is still there after a page refresh (each browser tab has its own)
export function useSavedState(key, initial) {
  const [value, setValue] = useState(() => read(key, initial));
  useEffect(() => sessionStorage.setItem(PREFIX + key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}

export function forgetSavedState() {
  Object.keys(sessionStorage).forEach(k => { if (k.startsWith(PREFIX)) sessionStorage.removeItem(k); });
}
