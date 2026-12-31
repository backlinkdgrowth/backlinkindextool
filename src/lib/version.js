/* A tab that stays open, or a page the browser saved, moves to the newest build by itself.
   It never reloads while you are typing, ticking links or reading a popup. */
const myVersion = Number(document.querySelector("meta[name=app-version]")?.content) || 0;

function inUse() {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) ||
    [...document.querySelectorAll("textarea, input[type=password]")].some(x => x.value);
  const working = document.querySelector(".modal:not(.hidden), tr.picked") ||
    [...document.querySelectorAll("button, .badge")].some(x => /^(Submitting|Please wait)/.test(x.textContent));
  return typing || !!working;
}

async function checkVersion() {
  try {
    const html = await (await fetch(location.pathname + "?t=" + Date.now(), { cache: "no-store" })).text();
    const newest = Number(html.match(/name="app-version" content="(\d+)"/)?.[1]) || 0;
    if (newest <= myVersion || inUse() || sessionStorage.getItem("lix_ver") === String(newest)) return;
    sessionStorage.setItem("lix_ver", String(newest)); // try each version once, never in a loop
    location.replace(location.pathname + "?v=" + newest);
  } catch { /* offline: try again later */ }
}

export function watchVersion() {
  if (!myVersion) return; // npm run dev
  setTimeout(checkVersion, 1500);
  setInterval(checkVersion, 5 * 60000);
}
