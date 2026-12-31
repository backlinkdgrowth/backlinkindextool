export const PAGE_SIZE = 100; // links per page in both dashboards
export const STATUSES = ["Pending", "Submitted", "Indexed", "Failed"];

// http/https, www, capital letters and a slash at the end do not matter
const plainUrl = s => String(s || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");

// Google search that shows the page only when Google has indexed it
export const googleCheckUrl = url => "https://www.google.com/search?q=" + encodeURIComponent("site:" + url);

// links that contain the search text; an exact match comes first
export function searchLinks(list, query) {
  const q = plainUrl(query);
  if (!q) return list;
  const exact = [], rest = [];
  list.forEach(s => {
    const u = plainUrl(s.url);
    if (u === q) exact.push(s); else if (u.includes(q)) rest.push(s);
  });
  return exact.concat(rest);
}

// cuts one page out of the list; a page number that no longer exists becomes the last page
export function pageOf(list, page) {
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  page = Math.max(1, Math.min(pages, page));
  const start = (page - 1) * PAGE_SIZE;
  return { page, pages, start, total: list.length, rows: list.slice(start, start + PAGE_SIZE) };
}
