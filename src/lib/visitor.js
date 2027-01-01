/* What the admin sees about a sign-in: the device, the IP address and the approximate location.
   The Google Script cannot see a visitor's IP address, so the page asks a public lookup service. */

const first = (ua, list) => list.find(([, test]) => test.test(ua))?.[0] || "";

const BROWSERS = [["Edge", /Edg(e|A|iOS)?\//], ["Opera", /OPR\/|Opera/], ["Samsung Internet", /SamsungBrowser/], ["Firefox", /Firefox\/|FxiOS/],
  ["Chrome", /Chrome\/|CriOS/], ["Safari", /Safari\//]];
const SYSTEMS = [["Windows", /Windows/], ["Android", /Android/], ["iOS", /iPhone|iPod/], ["iPadOS", /iPad/], ["ChromeOS", /CrOS/], ["macOS", /Macintosh/], ["Linux", /Linux/]];

// gives { device: "Mobile (Pixel 8)", os: "Android 15", browser: "Chrome" }
export async function deviceInfo() {
  const ua = navigator.userAgent;
  let os = first(ua, SYSTEMS), model = "", version = "";
  if (os === "macOS" && navigator.maxTouchPoints > 1) os = "iPadOS"; // an iPad says it is a Mac
  try { // Chrome and Edge only tell the phone model and the Windows version when asked
    const more = await navigator.userAgentData?.getHighEntropyValues(["model", "platformVersion"]);
    model = more?.model || "";
    const major = parseInt(more?.platformVersion, 10) || 0;
    if (os === "Windows") version = major >= 13 ? "11" : major > 0 ? "10" : "";
    else if (major && os === "Android") version = String(major);
  } catch { /* the basic details are enough */ }
  if (!version && os === "Android") version = ua.match(/Android (\d+)/)?.[1] || "";
  if (!version && /^(iOS|iPadOS)$/.test(os)) version = ua.match(/OS (\d+)_/)?.[1] || "";
  if (!model && /iPhone|iPad/.test(ua)) model = ua.match(/iPhone|iPad/)[0];

  const tablet = os === "iPadOS" || (os === "Android" && !/Mobile/.test(ua));
  const type = tablet ? "Tablet" : /Mobi|iPhone|iPod/.test(ua) ? "Mobile" : "Computer";
  return { device: model ? `${type} (${model})` : type, os: [os, version].filter(Boolean).join(" "), browser: first(ua, BROWSERS) };
}

// tried in this order until one answers
const LOOKUPS = [
  ["https://ipwho.is/", j => j.success !== false && { ip: j.ip, city: j.city, region: j.region, country: j.country, isp: j.connection?.isp }],
  ["https://get.geojs.io/v1/ip/geo.json", j => ({ ip: j.ip, city: j.city, region: j.region, country: j.country, isp: j.organization_name })]
];

// gives { ip, city, region, country, isp }, or null when every service is blocked or down
export async function ipInfo() {
  for (const [url, read] of LOOKUPS) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer", credentials: "omit" });
      const info = res.ok && read(await res.json());
      if (info && info.ip) return info;
    } catch { /* try the next one */ }
  }
  return null;
}
