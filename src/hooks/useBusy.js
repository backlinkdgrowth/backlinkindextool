import { useCallback, useState } from "react";

// const [busy, run] = useBusy(); run(() => request) keeps busy true until the request ends
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async fn => {
    setBusy(true);
    try { return await fn(); } finally { setBusy(false); }
  }, []);
  return [busy, run];
}
