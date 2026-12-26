/** Single gateway to LocalStorage. Every persisted value goes through here. */
const PREFIX = 'nixio:';
export const STORAGE_KEYS = { preferences: 'preferences', workspace: 'workspace' } as const;
type Key = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

type FailureListener = () => void;
let onFailure: FailureListener | null = null;

export const storage = {
  read<T>(key: Key): T | null {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  write<T>(key: Key, value: T): boolean {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      onFailure?.();
      return false;
    }
  },
  /** Keeps other open tabs in step with this one. */
  subscribe<T>(key: Key, listener: (value: T) => void): () => void {
    const handler = (event: StorageEvent) => {
      if (event.key !== PREFIX + key || !event.newValue) return;
      try {
        listener(JSON.parse(event.newValue) as T);
      } catch {
        /* ignore malformed values written by something else */
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },
  onFailure(listener: FailureListener | null): void {
    onFailure = listener;
  },
};
