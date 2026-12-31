import { useState } from "react";
import { Badge, BusyButton, EmptyRow, Field } from "../components/ui.jsx";
import { useBusy } from "../hooks/useBusy.js";
import { copy } from "../lib/browser.js";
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
          <table>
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

function UserRow({ user: u, act, showCreds }) {
  const [showPw, setShowPw] = useState(false);
  const left = clampCredits(u.credits);

  async function newPassword() {
    if (!confirm("Create a new password for " + u.username + "? The old one stops working.")) return;
    const r = await act("updateUser", { id: u.id, newPassword: true });
    if (r?.answer.created) showCreds(r.answer.created);
  }
  async function changeCredits(add) {
    const r = await act("updateUser", { id: u.id, add });
    const now = r?.state.users.find(x => x.id === u.id);
    if (now) toast(u.username + " now has " + num(clampCredits(now.credits)) + " credits");
  }
  async function addCredits() {
    const v = prompt("How many credits do you want to add to " + u.username + "?\nThey have " + num(left) + " now.", "10");
    if (v === null) return;
    const n = parseInt(v, 10);
    if (!n) return toast("Type a number of credits", "err");
    await changeCredits(n);
  }
  // for credits that were given by mistake
  async function deductCredits() {
    const v = prompt("How many credits do you want to take away from " + u.username + "?\nThey have " + num(left) + " now.", "");
    if (v === null) return;
    const n = Number(v.replace(/[\s,]/g, ""));
    if (!Number.isInteger(n) || n < 1) return toast("Type a whole number of credits, for example 10", "err");
    if (n > left) return toast(u.username + " only has " + num(left) + " credits", "err");
    await changeCredits(-n);
  }
  const toggle = () => act("updateUser", { id: u.id, active: !u.active }, u.username + (u.active ? " disabled" : " enabled"));
  async function remove() {
    if (confirm("Delete " + u.username + "? Their submitted links stay in the list.")) await act("deleteUser", { id: u.id }, "User deleted");
  }

  return (
    <tr data-id={u.id}>
      <td><div className="mono"><b>{u.username}</b></div>{u.label && <div className="hint">{u.label}</div>}</td>
      <td><span className="pw"><span className="mono">{showPw ? u.password : "••••••••"}</span>
        <button type="button" className="btn ghost sm" data-act="show" onClick={() => setShowPw(!showPw)}>{showPw ? "Hide" : "Show"}</button></span></td>
      <td><div className="credit-cell">
        <CreditInput value={left} label={"Credits of " + u.username}
          onSave={n => act("updateUser", { id: u.id, credits: n }, u.username + " now has " + num(n) + " credits")} />
        <BusyButton className="btn ghost sm" data-act="add" title="Add credits to this user" action={addCredits}>+ Add</BusyButton>
        <BusyButton className="btn ghost sm" data-act="deduct" title="Take credits away from this user" disabled={left === 0} action={deductCredits}>- Deduct</BusyButton>
      </div></td>
      <td><b>{num(u.used || 0)}</b></td>
      <td><Badge type={u.active ? "on" : "off"}>{u.active ? "Active" : "Disabled"}</Badge></td>
      <td className="hint">{fmt(u.lastLogin)}</td>
      <td><div className="actions">
        <button type="button" className="btn ghost sm" data-act="copy" onClick={() => copy(credText(u))}>Copy login</button>
        <BusyButton className="btn ghost sm" data-act="newpw" action={newPassword}>New password</BusyButton>
        <BusyButton className="btn ghost sm" data-act="toggle" action={toggle}>{u.active ? "Disable" : "Enable"}</BusyButton>
        <BusyButton className="btn danger sm" data-act="del" action={remove}>Delete</BusyButton>
      </div></td>
    </tr>
  );
}

// type a number, then press Enter or click outside the box to save it
function CreditInput({ value, label, onSave }) {
  const [draft, setDraft] = useState(null); // null = not being edited, show the saved number

  async function save() {
    if (draft === null) return;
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
