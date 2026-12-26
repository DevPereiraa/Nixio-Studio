import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from 'date-fns';
import type { DateKey, Minutes } from '@/types';

export const toKey = (date: Date): DateKey => format(date, 'yyyy-MM-dd');
export const fromKey = (key: DateKey): Date => parseISO(key);
export const shiftKey = (key: DateKey, days: number): DateKey => toKey(addDays(fromKey(key), days));
export const daysBetween = (from: DateKey, to: DateKey): number => differenceInCalendarDays(fromKey(to), fromKey(from));

/** The working week always runs Monday to Sunday, in every locale. */
export const weekStartOf = (key: DateKey): DateKey => toKey(startOfWeek(fromKey(key), { weekStartsOn: 1 }));

export function rangeKeys(from: DateKey, to: DateKey): DateKey[] {
  const total = daysBetween(from, to);
  return Array.from({ length: Math.max(0, total + 1) }, (_, i) => shiftKey(from, i));
}

export const weekKeys = (start: DateKey): DateKey[] => rangeKeys(start, shiftKey(start, 6));

/** Minutes elapsed since midnight of `key`, with sub-minute precision. May exceed 1440. */
export function minutesSince(key: DateKey, now: Date): Minutes {
  const clock = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  return daysBetween(key, toKey(now)) * 1440 + clock;
}

export function parseTime(value: string): Minutes | null {
  const match = /^\s*(\d{1,2})(?::|h|\.)?(\d{2})?\s*$/i.exec(value);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2] ?? 0);
  if (hours === 24 && mins === 0) hours = 24;
  else if (hours > 23 || mins > 59) return null;
  return hours * 60 + mins;
}

export function clock24(minutes: Minutes): string {
  const total = Math.floor(minutes) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
