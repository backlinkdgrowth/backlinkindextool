import { downloadCsv } from "../lib/csv.js";
import { viaName } from "./service.js";

const HEADINGS = ["User", "URL", "Date", "Time", "Status", "Times submitted for indexing", "Last sent with", "Indexing status", "Indexed status", "Apex tracking ID"];

export function downloadLinks(links, today) {
  downloadCsv("submitted-links-" + today + ".csv", HEADINGS, links.map(s => [
    s.username, s.url, s.date, new Date(Number(s.ts)).toLocaleTimeString(), s.status, s.submitCount || 0,
    s.sentVia ? viaName(s.sentVia) : "", s.apexStatus || "", s.indexedStatus || "", s.trackingId || ""
  ]));
}
