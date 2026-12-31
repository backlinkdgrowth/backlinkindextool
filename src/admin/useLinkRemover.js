import { useRef, useState } from "react";
import { plural } from "../lib/format.js";
import { toast } from "../lib/toast.js";

const gone = err => err.message === "Link not found."; // already deleted, for example in another tab
const pause = ms => new Promise(r => setTimeout(r, ms));

// Deletes many links, one request after the other: the sheet saves a copy of each link and gives
// back its credit. If something goes wrong halfway, the links that are left stay in the list, still ticked.
export function useLinkRemover({ call, load }) {
  const [progress, setProgress] = useState(null); // { done, total, stopping } while it runs
  const stopped = useRef(false);

  const removeOne = id => call("deleteLink", { id }).catch(err => {
    if (gone(err)) return {};
    throw err;
  });

  async function remove(ids) {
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
      + (refunds ? ", " + plural(refunds, "credit") + " given back" : "");
    if (failure) toast(result + ". Stopped: " + failure.message, "err"); else toast(result);
  }

  const stop = () => {
    stopped.current = true;
    setProgress(p => p && { ...p, stopping: true });
  };
  return { progress, remove, stop };
}
