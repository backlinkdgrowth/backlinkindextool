/* toast("Saved") or toast("It failed", "err") from anywhere; <Toasts /> shows them. */
let items = [], nextId = 1;
const listeners = new Set();
const update = next => { items = next; listeners.forEach(fn => fn()); };

export function toast(msg, type = "ok") {
  const id = nextId++;
  update([...items, { id, msg, type, hide: false }]);
  setTimeout(() => update(items.map(t => (t.id === id ? { ...t, hide: true } : t))), 2600);
  setTimeout(() => update(items.filter(t => t.id !== id)), 3000);
}
export const toastError = err => toast(err.message, "err");
export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const snapshot = () => items;
