import { useState, useSyncExternalStore } from "react";
import { answer, snapshot, subscribe } from "../lib/dialog.js";
import { cx, Field, Modal } from "./ui.jsx";

export function AskDialog() {
  const q = useSyncExternalStore(subscribe, snapshot);
  const cancel = () => answer(null);
  return (
    <Modal id="askModal" title={q?.title} open={!!q} onClose={cancel} footer={q && <>
      {/* a dangerous question starts on Cancel, so pressing Enter by accident does nothing */}
      <button type="button" id="askCancel" className="btn ghost" data-focus={q.danger || undefined} onClick={cancel}>Cancel</button>
      <button type="submit" form="askForm" id="askOk" className={cx("btn", q.danger && "danger solid")}>{q.okText || "OK"}</button>
    </>}>
      {q && <Question key={q.id} q={q} />}
    </Modal>
  );
}

function Question({ q }) {
  const [text, setText] = useState(q.field?.initial ?? "");
  const [tried, setTried] = useState(false);
  const checked = q.field ? q.field.check(text) : { value: true };
  const error = (tried || text.trim() !== "") && checked.error;

  function submit(e) {
    e.preventDefault();
    if (checked.error) setTried(true); else answer(checked.value);
  }
  return (
    <form id="askForm" onSubmit={submit} noValidate>
      <p id="askText">{q.message}</p>
      {q.field && <>
        <Field label={q.field.label} id="askInput">
          <input id="askInput" className="input" inputMode="numeric" autoComplete="off" data-focus value={text} onChange={e => setText(e.target.value)} />
        </Field>
        <div id="askHint" className={error ? "form-error" : "ask-hint"} role="status">{error || checked.hint}</div>
      </>}
    </form>
  );
}
