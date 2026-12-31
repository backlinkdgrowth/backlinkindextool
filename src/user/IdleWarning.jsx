import { Modal } from "../components/ui.jsx";
import { plural } from "../lib/format.js";

export function IdleWarning({ secondsLeft, stay, onLogout }) {
  return (
    <Modal id="idleModal" title="Are you still there?" open={secondsLeft !== null} onClose={stay} footer={<>
      <button type="button" className="btn ghost" onClick={() => onLogout()}>Log out now</button>
      <button type="button" id="stayBtn" className="btn" data-focus onClick={stay}>Stay signed in</button>
    </>}>
      <p>You will be logged out in <b id="idleLeft">{plural(secondsLeft ?? 0, "second")}</b> because there was no activity. Links you typed but did not submit will be lost.</p>
    </Modal>
  );
}
