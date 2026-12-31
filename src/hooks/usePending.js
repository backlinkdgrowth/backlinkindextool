import { useCallback, useState } from "react";

// Shows the new choice (dropdown, radio, tick box) straight away while it is being saved,
// then goes back to the value from the server.
export function usePending(serverValue) {
  const [pending, setPending] = useState(null);
  const save = useCallback(async (value, request) => {
    const mine = { value };
    setPending(mine);
    try { return await request(); } finally { setPending(p => (p === mine ? null : p)); }
  }, []);
  return [pending ? pending.value : serverValue, save];
}
