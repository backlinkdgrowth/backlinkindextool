/* Our own question popups, instead of the browser's plain ones. <AskDialog /> shows them.

   await ask({ title, message, okText, danger }) gives true, or null when cancelled.
   With field: { label, initial, check } it also shows a box to type in. check(text) returns
   { error } or { value, hint }; the answer is then that value. */
let current = null, nextId = 1;
const listeners = new Set();
const update = next => { current = next; listeners.forEach(fn => fn()); };

export function ask(question) {
  return new Promise(resolve => {
    current?.resolve(null);
    update({ ...question, resolve, id: nextId++ });
  });
}
export function answer(value) {
  const question = current;
  update(null);
  question?.resolve(value);
}
export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const snapshot = () => current;
export const isDialogOpen = () => current !== null;
