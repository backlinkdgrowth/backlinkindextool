import { Modal } from "../components/ui.jsx";
import { copy } from "../lib/browser.js";
import { clampCredits } from "../lib/format.js";

export const credText = u => "User ID: " + u.username + "\nPassword: " + u.password + "\nCredits: " + clampCredits(u.credits);

export function CredentialsModal({ open, list, onClose }) {
  return (
    <Modal id="credModal" title="Login details" open={open} onClose={onClose} footer={<>
      <button type="button" id="copyAllBtn" className="btn ghost" onClick={() => copy(list.map(credText).join("\n\n"))}>Copy all</button>
      <button type="button" id="closeCred" className="btn" onClick={onClose}>Done</button>
    </>}>
      <p className="hint" style={{ margin: 0 }}>Share these with the user. They sign in on the user dashboard from any device.</p>
      <div id="credList">
        {list.map(u => (
          <div key={u.username} className="cred">
            <div className="grow">
              {u.label && <><b>{u.label}</b><br /></>}
              <span className="k">User ID</span> <span className="mono"><b>{u.username}</b></span><br />
              <span className="k">Password</span> <span className="mono"><b>{u.password}</b></span><br />
              <span className="k">Credits</span> <b>{clampCredits(u.credits)}</b>
            </div>
            <button type="button" className="btn ghost sm" onClick={() => copy(credText(u))}>Copy</button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
