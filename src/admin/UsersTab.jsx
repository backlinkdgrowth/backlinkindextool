import { useState } from "react";
import { Badge, BusyButton, EmptyRow, Field } from "../components/ui.jsx";
import { useBusy } from "../hooks/useBusy.js";
import { copy } from "../lib/browser.js";
import { ask } from "../lib/dialog.js";
import { clampCredits, fmt, MAX_CREDITS, num } from "../lib/format.js";
import { toast } from "../lib/toast.js";
import { credText } from "./CredentialsModal.jsx";

export function UsersTab({ state, act, credits, setCredits, showCreds }) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const list = state.users.filter(u => !q || u.username.includes(q) || (u.label || "").toLowerCase().includes(q));

  return (
    <>
      <GenerateForm act={act} credits={credits} setCredits={setCredits} showCreds={showCreds} />
      <div className="card">
        <div className="card-head">
          <h2>Users</h2>
          <div className="spacer" />
          <input id="uSearch" className="input" style={{ width: 200, padding: "7px 10px" }} placeholder="Search users" aria-label="Search users"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="cards">
            <thead><tr><th>User ID</th><th>Password</th><th>Credits left</th><th>Links submitted</th><th>Status</th><th>Last login</th><th>Actions</th></tr></thead>
            <tbody id="userBody">
              {list.map(u => <UserRow key={u.id} user={u} act={act} showCreds={showCreds} />)}
              {!list.length && <EmptyRow cols={7}>{q && state.users.length ? "No users match your search." : "No users yet. Generate one above."}</EmptyRow>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function GenerateForm({ act, credits, setCredits, showCreds }) {
  const [label, setLabel] = useState("");
  const [count, setCount] = useState("1");
  const [busy, run] = useBusy();

  async function submit(e) {
    e.preventDefault();
    if (!label.trim()) return toast("Type the name of the user first", "err"); // only spaces
    const n = clampCredits(credits);
    const r = await run(() => act("genUsers", { credits: n, count: Math.max(1, Math.min(50, parseInt(count, 10) || 1)), label: label.trim() }));
    if (!r) return;
    setLabel(""); setCredits(n);
    showCreds(r.answer.created);
  }

  return (
    <div className="card">
      <h2>Generate user logins</h2>
      <p className="sub">Creates a random User ID and password for each user.</p>
      <form id="genForm" className="gen-row" onSubmit={submit}>
        <Field label="Name" id="gLabel">
          <input id="gLabel" className="input" placeholder="e.g. Client name" required value={label} onChange={e => setLabel(e.target.value)} />
        </Field>
        <Field label="Credits (any number)" id="gCredits">
          <input id="gCredits" className="input" type="number" min="0" max={MAX_CREDITS} step="1" value={credits} onChange={e => setCredits(e.target.value)} />
        </Field>
        <Field label="How many logins" id="gCount">
          <input id="gCount" className="input" type="number" min="1" max="50" value={count} onChange={e => setCount(e.target.value)} />
        </Field>
        <div className="field"><BusyButton type="submit" className="btn block" busy={busy}>Generate</BusyButton></div>
      </form>
    </div>
  );
}

// the number typed in the Add and Deduct popups, with the balance it would give
function checkCredits(text, balance) {
  const n = Number(text.replace(/[\s,]/g, "") || NaN);
  if (!Number.isInteger(n) || n < 1) return { error: "Type a whole number, for example 10" };
  const after = balance(n);
  if (after < 0) return { error: "That is more than the user has" };
  if (after > MAX_CREDITS) return { error: "A user can have up to " + num(MAX_CREDITS) + " credits" };
  return { value: n, hint: <>New balance: <b>{num(after)}</b> credits</> };
}

function UserRow({ user: u, act, showCreds }) {
  const [showPw, setShowPw] = useState(false);
  const left = clampCredits(u.credits);
  const [saving, save] = useBusy(); // the credit box is being saved: Add and Deduct wait for the new balance
  const who = u.label ? u.label + " (" + u.username + ")" : u.username;

  const askPassword = () => ask({ title: "New password", okText: "Create new password", message: <>Create a new password for <b>{who}</b>? The old one stops working.</> });
  async function newPassword() {
    const r = await act("updateUser", { id: u.id, newPassword: true });
    if (r?.answer.created) showCreds(r.answer.created);
  }
  const has = <><b>{who}</b> has <b>{num(left)}</b> credits now.</>;
  const askAdd = () => ask({ title: "Add credits", okText: "Add credits", message: has, field: {
    label: "Credits to add", initial: "10", check: text => checkCredits(text, n => left + n)
  } });
  // for credits that were given by mistake
  const askDeduct = () => ask({ title: "Deduct credits", okText: "Deduct credits", message: has, field: {
    label: "Credits to take away", check: text => checkCredits(text, n => left - n)
  } });
  async function changeCredits(add) {
    const r = await act("updateUser", { id: u.id, add });
    const now = r?.state.users.find(x => x.id === u.id);
    if (now) toast(u.username + " now has " + num(clampCredits(now.credits)) + " credits");
  }
  const toggle = () => act("updateUser", { id: u.id, active: !u.active }, u.username + (u.active ? " disabled" : " enabled"));
  const askDelete = () => ask({ title: "Delete user", okText: "Delete user", danger: true, message: <>Delete <b>{who}</b>? Their submitted links stay in the list.</> });
  const remove = () => act("deleteUser", { id: u.id }, "User deleted");

  return (
    <tr data-id={u.id}>
      <td data-label="User ID"><div className="mono"><b>{u.username}</b></div>{u.label && <div className="hint">{u.label}</div>}</td>
      <td data-label="Password"><span className="pw"><span className="mono">{showPw ? u.password : "••••••••"}</span>
        <button type="button" className="btn ghost sm" data-act="show" onClick={() => setShowPw(!showPw)}>{showPw ? "Hide" : "Show"}</button></span></td>
      <td data-label="Credits left"><div className="credit-cell">
        <CreditInput value={left} label={"Credits of " + u.username}
          onSave={n => save(() => act("updateUser", { id: u.id, credits: n }, u.username + " now has " + num(n) + " credits"))} />
        <BusyButton className="btn ghost sm" data-act="add" title="Add credits to this user" disabled={saving} ask={askAdd} action={changeCredits}>+ Add</BusyButton>
        <BusyButton className="btn ghost sm" data-act="deduct" title="Take credits away from this user" disabled={saving || left === 0} ask={askDeduct} action={n => changeCredits(-n)}>- Deduct</BusyButton>
      </div></td>
      <td data-label="Links"><b>{num(u.used || 0)}</b></td>
      <td data-label="Status"><Badge type={u.active ? "on" : "off"}>{u.active ? "Active" : "Disabled"}</Badge></td>
      <td className="hint" data-label="Last login">{fmt(u.lastLogin)}</td>
      <td data-label="Actions"><div className="actions">
        <button type="button" className="btn ghost sm" data-act="copy" onClick={() => copy(credText(u))}>Copy login</button>
        <BusyButton className="btn ghost sm" data-act="newpw" ask={askPassword} action={newPassword}>New password</BusyButton>
        <BusyButton className="btn ghost sm" data-act="toggle" action={toggle}>{u.active ? "Disable" : "Enable"}</BusyButton>
        <BusyButton className="btn danger sm" data-act="del" ask={askDelete} action={remove}>Delete</BusyButton>
      </div></td>
    </tr>
  );
}

// type a number, then press Enter or click outside the box to save it
function CreditInput({ value, label, onSave }) {
  const [draft, setDraft] = useState(null); // null = not being edited, show the saved number

  async function save() {
    if (draft === null) return;
    if (!draft.trim()) return setDraft(null); // left empty: keep the old number
    const n = clampCredits(draft);
    if (n !== value) await onSave(n);
    setDraft(null);
  }
  return (
    <input className="input" type="number" min="0" max={MAX_CREDITS} step="1" data-act="credits" aria-label={label}
      title="Type a number and press Enter to set this user's credits" value={draft ?? value}
      onChange={e => setDraft(e.target.value)} onBlur={save} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />
  );
}
