import { useRef, useState } from "react";
import { plural } from "../lib/format.js";
import { toast } from "../lib/toast.js";

const gone = err => err.message === "Link not found."; // already deleted, for example in another tab
const creditText = n => (n ? ", " + plural(n, "credit") + " given back" : "");
const pause = ms => new Promise(r => setTimeout(r, ms));

// Deletes many links. The sheet saves a copy of each link. (Code.gs 12 and older also gave credits back.)
// Code.gs 12 and newer does it in one step. With an older script there is one request per link:
// if something goes wrong halfway, the links that are left stay in the list, still ticked.
export function useLinkRemover({ state, call, load }) {
  const [progress, setProgress] = useState(null); // { total, done, stopping } while it runs; no "done" in one step
  const stopped = useRef(false);

  const removeOne = id => call("deleteLink", { id }).catch(err => {
    if (gone(err)) return {};
    throw err;
  });

  const remove = ids => (Number(state.version) >= 12 ? removeTogether(ids) : removeOneByOne(ids));

  async function removeTogether(ids) {
    setProgress({ total: ids.length });
    let reply = null, failure = null, newest = null;
    try { reply = await call("deleteLinks", { ids }); } catch (err) { failure = err; }
    try { newest = await load(); } catch { /* the live refresh tries again */ }
    setProgress(null);
    if (reply) return toast(plural(ids.length, "link") + " deleted" + creditText(reply.refunded));
    // the answer can get lost although the links were deleted, so look at the list itself
    const wanted = new Set(ids), left = newest?.links.filter(s => wanted.has(s.id)).length;
    if (left === 0) toast(plural(ids.length, "link") + " deleted"); else toast("Not deleted: " + failure.message, "err");
  }

  async function removeOneByOne(ids) {
    let done = 0, refunds = 0, failure = null;
    stopped.current = false;
    setProgress({ done, total: ids.length });
    for (const id of ids) {
      if (stopped.current) break;
      try {
        const r = await removeOne(id).catch(err => {
          if (err.code === "auth") throw err;
          return pause(1500).then(() => removeOne(id)); // the sheet may be busy: try once more
        });
        if (r.refunded) refunds++;
        done++;
        setProgress(p => ({ ...p, done }));
      } catch (err) { failure = err; break; }
    }
    try { await load(); } catch { /* the live refresh tries again */ }
    setProgress(null);

    const result = (failure || stopped.current ? done + " of " + plural(ids.length, "link") : plural(done, "link")) + " deleted"
      + creditText(refunds);
    if (failure) toast(result + ". Stopped: " + failure.message, "err"); else toast(result);
  }

  const stop = () => {
    stopped.current = true;
    setProgress(p => p && { ...p, stopping: true });
  };
  return { progress, remove, stop };
}
