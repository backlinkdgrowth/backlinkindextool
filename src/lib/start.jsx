import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "../components/ErrorBoundary.jsx";
import { takeMessage, watchSignOut } from "./session.js";
import { watchVersion } from "./version.js";
import "../styles.css";

export function start(role, App) {
  watchSignOut(role);
  watchVersion();
  const notice = takeMessage();
  createRoot(document.getElementById("root")).render(<StrictMode><ErrorBoundary><App notice={notice} /></ErrorBoundary></StrictMode>);
}
