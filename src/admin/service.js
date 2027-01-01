/* The two indexing services and the rules for sending a link */
export const ENGINES = [["bing", "Bing"], ["yandex", "Yandex"], ["duckduckgo", "DuckDuckGo"]];
export const viaName = v => (v === "indica" ? "Indica" : "Apex");
export const viaFullName = v => (v === "indica" ? "Indica" : "Apex Indexer");

// the deployed Google Script must be the latest Code.gs, or features are missing
// before version 13 the script gave the credit back when a link that was never sent was deleted
export const refundsCredits = s => Number(s.version) < 13;

// version 14 records the IP address, device and location of every user login
export const recordsLogins = s => Number(s.version) >= 14;

export const isOldScript = s => !s.version || Number(s.version) < 11 || !s.apex || !s.indica;

export const withDefaults = s => ({
  ...s,
  oldScript: isOldScript(s),
  apex: s.apex || { hasKey: false },
  indica: s.indica || { hasKey: false, engines: [], perLink: 1 }
});

// the service the Submit buttons use right now (chosen under Settings > Indexing service)
export function currentService(state) {
  const id = state.indexer === "indica" ? "indica" : "apex";
  return { ...state[id], id, name: viaName(id), full: viaFullName(id), perLink: id === "indica" ? state.indica.perLink || 1 : 1, auto: !!state.apex.auto };
}

// any link can be sent again and again, 5 seconds after its last submit (the server checks this too).
// clockOffset = server time minus this computer's time
export function secondsToWait(link, state) {
  const readyAt = (Number(link.lastSentAt) || 0) + (state.resubmitGap || 5000);
  return Math.max(0, Math.ceil((readyAt - (Date.now() + state.clockOffset)) / 1000));
}
