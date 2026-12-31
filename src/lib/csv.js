import { download } from "./browser.js";

const cell = v => '"' + String(v).replace(/"/g, '""') + '"';

// \ufeff makes Excel read the file as UTF-8
export function downloadCsv(name, headings, rows) {
  download(name, "\ufeff" + [headings.join(","), ...rows.map(r => r.map(cell).join(","))].join("\r\n"), "text/csv");
}
