import { useEffect, useRef, useSyncExternalStore } from "react";
import { useBusy } from "../hooks/useBusy.js";
import { useModalFocus } from "../hooks/useModalFocus.js";
import { snapshot, subscribe } from "../lib/toast.js";

export const cx = (...names) => names.filter(Boolean).join(" ");
export const hiddenIf = (hide, name) => cx(name, hide && "hidden");

// a button that is locked and says "Please wait..." while its request runs, so nothing is sent twice.
// Give it `busy` when a form runs the request, or `action` to run the request itself.
// `ask` opens a question first: action(answer) only runs when it is not cancelled (null).
export function BusyButton({ busy, ask, action, waitText = "Please wait...", disabled, type = "button", className = "btn", children, ...rest }) {
  const [running, run] = useBusy();
  const wait = busy || running;
  async function click() {
    const reply = ask ? await ask() : undefined;
    if (reply !== null) run(() => action(reply));
  }
  return (
    <button type={type} className={className} disabled={disabled || wait} onClick={action && click} {...rest}>
      {wait ? waitText : children}
    </button>
  );
}

export function Field({ label, id, children }) {
  return <div className="field">{label && <label htmlFor={id}>{label}</label>}{children}</div>;
}

export function Notice({ type, children, ...rest }) {
  return <div className={cx("notice", type)} {...rest}>{children}</div>;
}

export const Badge = ({ type, children }) => <span className={cx("badge", type)}>{children}</span>;
export const Divider = () => <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "20px 0" }} />;

export function EmptyRow({ cols, children }) {
  return <tr><td colSpan={cols} className="empty">{children}</td></tr>;
}

// a tick box that can also show "some are ticked"
export function TriCheckbox({ some, checked, ...rest }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.indeterminate = some && !checked; });
  return <input ref={ref} type="checkbox" checked={checked} {...rest} />;
}

export function Modal({ id, title, titleId, open, onClose, footer, children }) {
  const box = useModalFocus(open, onClose);
  return (
    <div id={id} className={hiddenIf(!open, "modal")} role="dialog" aria-modal="true" aria-label={title}>
      <div className="box" ref={box}>
        <h3 id={titleId}>{title}</h3>
        {children}
        <div className="foot">{footer}</div>
      </div>
    </div>
  );
}

export function Toasts() {
  const items = useSyncExternalStore(subscribe, snapshot);
  return (
    <div id="toasts" role="status">
      {items.map(t => <div key={t.id} className={cx("toast", t.type, t.hide && "hide")}>{t.msg}</div>)}
    </div>
  );
}
