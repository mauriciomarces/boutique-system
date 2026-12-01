import { useCallback, useRef, useState } from "react";

export default function useSubmitGuard() {
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const run = useCallback(async (
    operation: () => Promise<void>,
  ) => {
    if (inFlight.current) return false;

    inFlight.current = true;
    setSubmitting(true);

    try {
      await operation();
      return true;
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }, []);

  return { run, submitting };
}
