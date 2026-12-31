import { Component } from "react";
import { forgetSavedState } from "../hooks/useSavedState.js";

// Without this, one unexpected error would leave a blank white page
export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  reload = () => {
    forgetSavedState(); // in case a saved tab or filter caused it
    location.reload();
  };
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div id="errorView" className="login-wrap">
        <div className="login-card" role="alert">
          <h1>Something went wrong</h1>
          <p>The page could not be shown. Your links and credits are safe, and you are still signed in.</p>
          <button type="button" id="reloadBtn" className="btn block" onClick={this.reload}>Reload the page</button>
        </div>
      </div>
    );
  }
}
