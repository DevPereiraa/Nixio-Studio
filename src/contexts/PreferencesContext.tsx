import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import type { Preferences } from '@/types';
import { LANGS, localize, translate, type MessageKey, type Params } from '@/i18n';
import { storage, STORAGE_KEYS } from '@/services/storage';
import type { LText } from '@/types';

export const defaultPreferences: Preferences = {
  theme: 'system',
  language: 'en',
  timeFormat: 'auto',
  density: 'comfortable',
  startPage: '/',
  teamView: 'table',
  projectView: 'cards',
  notifications: { approvals: true, attendance: true, schedule: true, projects: true, timesheets: true, digest: false },
  tracking: { confirmClockOut: true, showSeconds: true, breakReminder: true, breakReminderAfter: 4, defaultProjectId: null },
  account: { username: 'helena.duarte', twoFactor: true, sessionTimeout: '8h' },
};

function load(): Preferences {
  const saved = storage.read<Partial<Preferences>>(STORAGE_KEYS.preferences);
  return {
    ...defaultPreferences, ...saved,
    notifications: { ...defaultPreferences.notifications, ...saved?.notifications },
    tracking: { ...defaultPreferences.tracking, ...saved?.tracking },
    account: { ...defaultPreferences.account, ...saved?.account },
  };
}

interface PreferencesValue {
  prefs: Preferences;
  update: (patch: Partial<Preferences>) => void;
  reset: () => void;
  resolvedTheme: 'light' | 'dark';
  t: (key: MessageKey, params?: Params) => string;
  tx: (text: LText | undefined | null) => string;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);
const darkQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState(load);
  const [systemDark, setSystemDark] = useState(darkQuery?.matches ?? false);
  const resolvedTheme = prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;
  const lang = prefs.language;

  useEffect(() => {
    if (!darkQuery) return;
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    darkQuery.addEventListener('change', listener);
    return () => darkQuery.removeEventListener('change', listener);
  }, []);

  useEffect(() => storage.subscribe<Preferences>(STORAGE_KEYS.preferences, () => setPrefs(load())), []);
  useEffect(() => { storage.write(STORAGE_KEYS.preferences, prefs); }, [prefs]);
  useLayoutEffect(() => { document.documentElement.dataset.theme = resolvedTheme; }, [resolvedTheme]);
  useLayoutEffect(() => {
    document.documentElement.lang = LANGS.find((l) => l.code === lang)!.tag;
    document.documentElement.dataset.density = prefs.density;
  }, [lang, prefs.density]);

  const update = useCallback((patch: Partial<Preferences>) => setPrefs((current) => ({ ...current, ...patch })), []);
  const reset = useCallback(() => setPrefs((current) => ({ ...defaultPreferences, language: current.language, theme: current.theme })), []);

  const value = useMemo<PreferencesValue>(() => ({
    prefs, update, reset, resolvedTheme,
    t: (key, params) => translate(lang, key, params),
    tx: (text) => localize(lang, text),
  }), [prefs, update, reset, resolvedTheme, lang]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider');
  return value;
}
export const useT = () => usePreferences().t;
