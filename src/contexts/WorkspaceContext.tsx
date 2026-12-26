import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { WorkspaceData } from '@/types';
import { buildSeed } from '@/mocks/seed';
import { storage, STORAGE_KEYS } from '@/services/storage';
import { createActions, type WorkspaceActions } from '@/services/workspaceActions';
import { catchUp, loadWorkspace, saveWorkspace } from '@/services/workspaceStore';
import { WorkspaceView } from '@/services/workspaceView';
import { useNow } from '@/hooks/useNow';
import { toKey } from '@/utils/date';
import { usePreferences } from './PreferencesContext';

interface WorkspaceValue {
  data: WorkspaceData;
  view: WorkspaceView;
  actions: WorkspaceActions;
  resetData: () => void;
}
const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { prefs } = usePreferences();
  const [data, setData] = useState(loadWorkspace);
  const minute = useNow(30_000);
  const channels = useRef(prefs.notifications);
  channels.current = prefs.notifications;

  // Values received from another tab must not be written straight back.
  const external = useRef<WorkspaceData | null>(null);
  useEffect(() => { if (external.current !== data) saveWorkspace(data); }, [data]);
  useEffect(() => storage.subscribe<WorkspaceData>(STORAGE_KEYS.workspace, (value) => {
    external.current = value;
    setData(value);
  }), []);

  const today = toKey(minute);
  useEffect(() => { setData((current) => catchUp(current, new Date())); }, [today]);

  const actions = useMemo(() => createActions(setData, (type) => channels.current[type]), []);
  const resetData = useCallback(() => setData(buildSeed(new Date())), []);
  // A fresh instant on every data change keeps new punches from landing in the future.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => new WorkspaceView(data, new Date()), [data, minute]);
  const value = useMemo(() => ({ data, view, actions, resetData }), [data, view, actions, resetData]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return value;
}
