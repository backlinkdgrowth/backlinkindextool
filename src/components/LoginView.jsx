import { useState } from "react";
import { BusyButton, Field, Notice } from "./ui.jsx";
import { useBusy } from "../hooks/useBusy.js";

// ids: the ids of the two boxes. onLogin(username, password) returns a promise.
export function LoginView({ logo, title, intro, userLabel, placeholder, ids, setupText, notice, footNote, onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(notice);
  const [busy, run] = useBusy();

  function submit(e) {
    e.preventDefault();
    setError("");
    run(() => onLogin(username.trim(), password)).catch(err => setError(err.message));
  }

  return (
    <form id="loginForm" className="login-card" autoComplete="off" onSubmit={submit}>
      <div className="logo">{logo}</div>
      <h1>{title}</h1>
      <p>{intro}</p>
      <Field label={userLabel} id={ids[0]}>
        <input id={ids[0]} className="input" placeholder={placeholder} value={username} onChange={e => setUsername(e.target.value)} required />
      </Field>
      <Field label="Password" id={ids[1]}>
        <input id={ids[1]} className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
      </Field>
      <div id="loginErr" className="form-error">{error}</div>
      {!window.LIX_API_URL && <Notice type="warn" id="setupNote">{setupText}</Notice>}
      <BusyButton type="submit" className="btn block" busy={busy}>Sign in</BusyButton>
      {footNote && <div id="loginFoot" className="hint" style={{ marginTop: 14 }}>{footNote}</div>}
    </form>
  );
}

// Shown on page refresh while a saved sign-in loads (never the login form)
export function BootCard({ logo, title, message }) {
  return (
    <div className="login-card" style={{ textAlign: "center" }}>
      <div className="logo">{logo}</div>
      <h1>{title}</h1>
      <p id="bootMsg">{message}</p>
    </div>
  );
}
