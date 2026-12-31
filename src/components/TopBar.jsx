import { BusyButton } from "./ui.jsx";

export function TopBar({ logo, name, refreshId, onRefresh, onLogout, children }) {
  return (
    <header className="topbar"><div className="in">
      <div className="brand"><div className="logo">{logo}</div><div>Link Indexing<small>{name}</small></div></div>
      <div className="spacer" />
      {children}
      <span className="hint" style={{ fontWeight: 600 }} title="This page checks for changes every 2 seconds and updates by itself">● Live</span>
      <BusyButton id={refreshId} className="btn ghost sm" action={onRefresh}>Refresh</BusyButton>
      <BusyButton id="logoutBtn" className="btn ghost sm" waitText="Logging out..." action={() => onLogout()}>Log out</BusyButton>
    </div></header>
  );
}
