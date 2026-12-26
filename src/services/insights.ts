import type { Activity, DateKey, Employee } from '@/types';
import { fromKey, shiftKey } from '@/utils/date';
import type { DayEntry, WorkspaceView } from './workspaceView';

export type IssueKind = 'missingEntry' | 'missingExit' | 'noBreak' | 'longDay' | 'lateEntry' | 'offSchedule';
export interface Issue { kind: IssueKind; minutes?: number }

export function findIssues(view: WorkspaceView, entry: DayEntry): Issue[] {
  const { record } = entry;
  if (!record) return [];
  const issues: Issue[] = [];
  if (entry.status === 'missingEntry' || record.in === null) issues.push({ kind: 'missingEntry' });
  if (entry.status === 'missingExit') issues.push({ kind: 'missingExit' });
  if (entry.worked > 360 && !record.breaks.length) issues.push({ kind: 'noBreak' });
  if (entry.worked > view.data.organization.rules.maxDailyHours * 60) issues.push({ kind: 'longDay' });
  if (!entry.shifts.length) issues.push({ kind: 'offSchedule' });
  if (entry.state === 'late' && record.in !== null) issues.push({ kind: 'lateEntry', minutes: record.in - Math.min(...entry.shifts.map((s) => s.start)) });
  return issues;
}

const atMinute = (date: DateKey, minutes: number): string => new Date(fromKey(date).getTime() + minutes * 60_000).toISOString();

/** Punches from the last two days merged with logged management events, newest first. */
export function activityFeed(view: WorkspaceView, limit: number): Activity[] {
  const from = shiftKey(view.today, -1);
  const events: Activity[] = view.data.activities.filter((a) => view.employee(a.employeeId));
  for (const record of view.records) {
    if (record.date < from || !view.employee(record.employeeId)) continue;
    const push = (type: Activity['type'], minutes: number | null, suffix = '') => {
      if (minutes !== null) events.push({ id: `${record.id}${type}${suffix}`, type, at: atMinute(record.date, minutes), employeeId: record.employeeId });
    };
    push('clockIn', record.in);
    push('clockOut', record.out);
    record.breaks.forEach((b, i) => push('breakStart', b.start, String(i)));
  }
  const now = view.now.toISOString();
  return events.filter((e) => e.at <= now).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export interface AttendanceSummary { onTime: number; late: number; absent: number; leave: number; upcoming: number; scheduled: number; rate: number | null }

/** Today's attendance. People whose shift has not started are counted apart from the rate. */
export function attendanceToday(view: WorkspaceView): AttendanceSummary {
  const summary = { onTime: 0, late: 0, absent: 0, leave: 0, upcoming: 0, scheduled: 0 };
  let present = 0;
  for (const employee of view.data.employees) {
    const day = view.day(employee, view.today);
    if (day.state === 'leave') { summary.leave++; continue; }
    if (day.state === 'off' || !day.shifts.length) continue;
    summary.scheduled++;
    if (day.state === 'present') { summary.onTime++; present++; }
    if (day.state === 'late') { summary.late++; if (day.record) present++; }
    if (day.state === 'absent') summary.absent++;
    if (day.state === 'upcoming') summary.upcoming++;
  }
  const started = summary.scheduled - summary.upcoming;
  return { ...summary, rate: started ? present / started : null };
}

export interface PersonIndicators { attendance: number | null; punctuality: number | null; average: number; balance: number }

export function personIndicators(view: WorkspaceView, employee: Employee, days = 30): PersonIndicators {
  const entries: DayEntry[] = [];
  for (let i = 1; i <= days; i++) entries.push(view.day(employee, shiftKey(view.today, -i)));
  const expected = entries.filter((e) => e.shifts.length && !e.leave);
  const present = expected.filter((e) => e.record);
  const totals = view.totals(entries);
  const settled = entries.filter((e) => e.worked > 0);
  return {
    attendance: expected.length ? present.length / expected.length : null,
    punctuality: present.length ? present.filter((e) => e.state !== 'late').length / present.length : null,
    average: settled.length ? totals.worked / settled.length : 0,
    balance: totals.balance,
  };
}

/** People who report to `id`, directly or not. Used to prevent circular management lines. */
export function descendants(employees: Employee[], id: string): Set<string> {
  const found = new Set<string>();
  const walk = (managerId: string) => {
    for (const e of employees) if (e.managerId === managerId && !found.has(e.id)) { found.add(e.id); walk(e.id); }
  };
  walk(id);
  return found;
}

/** Minutes registered this week and in the previous one up to the same weekday and time. */
export function weekComparison(view: WorkspaceView, weekStart: DateKey): { current: number; previous: number } {
  let current = 0;
  let previous = 0;
  for (const record of view.records) {
    const employee = view.employee(record.employeeId);
    if (!employee) continue;
    if (record.date >= weekStart && record.date <= view.today) current += view.day(employee, record.date).worked;
    const mirrored = shiftKey(record.date, 7);
    if (mirrored >= weekStart && mirrored < view.today) previous += view.day(employee, record.date).worked;
    else if (mirrored === view.today && record.in !== null && record.out !== null) {
      const cut = Math.min(record.out, view.nowMinutes);
      const pauses = record.breaks.reduce((total, b) => total + Math.max(0, Math.min(b.end ?? cut, cut) - b.start), 0);
      previous += Math.max(0, cut - record.in - pauses);
    }
  }
  return { current, previous };
}
