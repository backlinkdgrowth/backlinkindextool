import { useEffect, useState } from "react";

// Page refresh with a saved sign-in: load the data. A network problem must not log you out:
// keep the sign-in and try again by itself.
export function useBoot(on, load) {
  const [message, setMessage] = useState("Loading your dashboard...");
  useEffect(() => {
    if (!on) return;
    let stopped = false, timer;
    const attempt = () => load().catch(err => {
      if (stopped || err.code === "auth") return;
      setMessage(err.message + " You are still signed in. Trying again...");
      timer = setTimeout(attempt, 3000);
    });
    attempt();
    return () => { stopped = true; clearTimeout(timer); };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return message;
}
