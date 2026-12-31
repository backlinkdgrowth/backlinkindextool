import { viaName } from "./service.js";

const HEAD = "User,URL,Date,Time,Status,Times submitted for indexing,Last sent with,Indexing status,Indexed status,Apex tracking ID";
const cell = v => '"' + String(v).replace(/"/g, '""') + '"';

export function linksCsv(links) {
  return [HEAD, ...links.map(s => [
    s.username, s.url, s.date, new Date(Number(s.ts)).toLocaleTimeString(), s.status, s.submitCount || 0,
    s.sentVia ? viaName(s.sentVia) : "", s.apexStatus || "", s.indexedStatus || "", s.trackingId || ""
  ].map(cell).join(","))].join("\r\n");
}
