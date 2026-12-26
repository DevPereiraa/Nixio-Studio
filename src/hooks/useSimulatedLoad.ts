import { useEffect, useState } from 'react';

/** Short loading state on mount and whenever `key` changes, standing in for a request. */
export function useSimulatedLoad(key: string | number = '', delay = 380): boolean {
  const [ready, setReady] = useState<string | number | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setReady(key), delay);
    return () => clearTimeout(timer);
  }, [key, delay]);
  return ready !== key;
}
