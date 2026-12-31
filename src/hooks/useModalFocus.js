import { useEffect, useRef } from "react";

const open = []; // popups on the screen; only the top one listens to the keyboard

// While a popup is open: Esc closes it, Tab stays inside it, and afterwards the focus goes back
export function useModalFocus(isOpen, onClose) {
  const box = useRef(null), close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    if (!isOpen) return;
    const me = {}, before = document.activeElement;
    open.push(me);
    const first = box.current.querySelector("[data-focus]") || box.current.querySelector(".foot button:last-child");
    first?.focus();
    if (first?.tagName === "INPUT") first.select();

    function onKey(e) {
      if (open.at(-1) !== me) return;
      if (e.key === "Escape") { e.preventDefault(); close.current(); }
      if (e.key !== "Tab") return;
      const all = [...box.current.querySelectorAll("button, input, a[href]")].filter(x => !x.disabled);
      const at = all.indexOf(document.activeElement);
      if (at < 0 || at === (e.shiftKey ? 0 : all.length - 1)) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0)?.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      open.splice(open.indexOf(me), 1);
      if (before?.isConnected) before.focus();
    };
  }, [isOpen]);
  return box;
}
