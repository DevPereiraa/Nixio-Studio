import type { WorkspaceData } from '@/types';
import { buildSeed, DATA_VERSION } from '@/mocks/seed';
import { generateDay } from '@/mocks/records';
import { rangeKeys, shiftKey, toKey } from '@/utils/date';
import { storage, STORAGE_KEYS } from './storage';

const KEEP_DAYS = 120;
const MAX_CATCH_UP = 84;

/** Extends generated attendance up to today when the app is reopened on a later date. */
export function catchUp(data: WorkspaceData, now: Date): WorkspaceData {
  const today = toKey(now);
  if (data.generatedThrough >= today) return data;
  const next = { ...data, records: [...data.records] };
  const earliest = shiftKey(today, -MAX_CATCH_UP);
  const from = shiftKey(data.generatedThrough, 1);
  const known = new Set(next.records.map((r) => r.id));
  for (const date of rangeKeys(from > earliest ? from : earliest, today)) {
    const day = generateDay(next, date, date === today ? [data.currentUserId] : []);
    next.records.push(...day.filter((r) => !known.has(r.id) && !next.records.some((x) => x.employeeId === r.employeeId && x.date === r.date)));
  }
  next.records = next.records.filter((r) => r.date >= shiftKey(today, -KEEP_DAYS));
  next.generatedThrough = today;
  return next;
}

export function loadWorkspace(): WorkspaceData {
  const now = new Date();
  const saved = storage.read<WorkspaceData>(STORAGE_KEYS.workspace);
  if (!saved || saved.version !== DATA_VERSION || !Array.isArray(saved.employees) || !saved.employees.length) return buildSeed(now);
  return catchUp(saved, now);
}

export const saveWorkspace = (data: WorkspaceData): boolean => storage.write(STORAGE_KEYS.workspace, data);
