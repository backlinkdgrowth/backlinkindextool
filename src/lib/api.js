/* All data lives in the Google Sheet. The pages talk to it through the
   Apps Script Web App URL set in public/config.js. */

let dataRev = null;
// the newest version of the data this page has received
export const currentRev = () => dataRev;

const problem = (message, code) => Object.assign(new Error(message), { code });

export async function api(action, data, token) {
  const url = window.LIX_API_URL;
  if (!url) throw problem("The Google Sheet is not connected yet. Add the Web App URL to config.js.", "setup");
  let res;
  try {
    // text/plain keeps this a "simple" request, which Apps Script accepts from any site
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, token: token || "", ...data })
    });
  } catch {
    throw problem("Could not reach the Google Sheet. Check your internet connection.", "net");
  }
  let json;
  try { json = await res.json(); } catch {
    throw problem("The Google Sheet sent an unexpected reply. Check the Web App URL and that access is set to Anyone.", "net");
  }
  if (!json.ok) throw problem(json.error || "Something went wrong.", json.code || "");
  if (action !== "rev" && json.rev) dataRev = json.rev;
  return json;
}
