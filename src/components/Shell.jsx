import { BootCard, LoginView } from "./LoginView.jsx";
import { hiddenIf, Toasts } from "./ui.jsx";

// The three screens of a dashboard: "login", "boot" (loading a saved sign-in) and "app"
export function Shell({ screen, logo, title, bootMsg, login, children }) {
  return (
    <>
      <div id="loginView" className={hiddenIf(screen !== "login", "login-wrap")}>
        {screen === "login" && <LoginView logo={logo} title={title} {...login} />}
      </div>
      <div id="bootView" className={hiddenIf(screen !== "boot", "login-wrap")}>
        {screen === "boot" && <BootCard logo={logo} title={title} message={bootMsg} />}
      </div>
      <div id="appView" className={hiddenIf(screen !== "app")}>{screen === "app" && children}</div>
      <Toasts />
    </>
  );
}
