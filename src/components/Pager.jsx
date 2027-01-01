import { Fragment } from "react";
import { num } from "../lib/format.js";

// "Showing 1-100 of 250 links" (or another word) and the page buttons (buttons only when there is more than one page)
export function Pager({ id, view, onPage, word = "link" }) {
  const { page, pages, start, total, rows } = view;
  const go = (to, text, label, off) => (
    <button type="button" className="btn ghost sm" aria-label={label} disabled={off} onClick={() => onPage(to)}>{text}</button>
  );
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter(x => x >= 1 && x <= pages).sort((a, b) => a - b);
  return (
    <div id={id} className="pager">
      {total > 0 && <span className="hint">{`Showing ${num(start + 1)}-${num(start + rows.length)} of ${num(total)} ${word}${total === 1 ? "" : "s"}`}</span>}
      {pages > 1 && (
        <nav className="pages" aria-label="Pages">
          {go(page - 1, "Previous", "Previous page", page === 1)}
          {shown.map((x, i) => (
            <Fragment key={x}>
              {i > 0 && x - shown[i - 1] > 1 && <span className="hint">...</span>}
              {x === page ? <span className="page-now" aria-current="page">{num(x)}</span> : go(x, num(x), "Page " + x)}
            </Fragment>
          ))}
          {go(page + 1, "Next", "Next page", page === pages)}
        </nav>
      )}
    </div>
  );
}
