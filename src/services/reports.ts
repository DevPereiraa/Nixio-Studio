import type { DateKey, Employee } from '@/types';
import { rangeKeys, shiftKey, weekStartOf } from '@/utils/date';
import { groupBy, sum } from '@/utils/misc';
import type { DayEntry, PeriodTotals, WorkspaceView } from './workspaceView';

export type ReportPeriod = '7d' | '30d' | 'month' | '12w';
export interface Bucket extends PeriodTotals { from: DateKey; to: DateKey; onTime: number; late: number; absent: number; leave: number; expectedDays: number }
export interface PersonRow extends Bucket { employee: Employee }
export interface ReportData { from: DateKey; to: DateKey; weekly: boolean; total: Bucket; buckets: Bucket[]; people: PersonRow[] }

export function periodRange(period: ReportPeriod, today: DateKey): [DateKey, DateKey] {
  if (period === '7d') return [shiftKey(today, -6), today];
  if (period === '30d') return [shiftKey(today, -29), today];
  if (period === 'month') return [`${today.slice(0, 8)}01`, today];
  return [shiftKey(weekStartOf(today), -77), today];
}

function summarize(view: WorkspaceView, from: DateKey, to: DateKey, entries: DayEntry[]): Bucket {
  const count = (state: DayEntry['state']) => entries.filter((e) => e.state === state).length;
  const onTime = entries.filter((e) => e.state === 'present' && e.shifts.length).length;
  const late = count('late');
  const absent = count('absent');
  return { ...view.totals(entries), from, to, onTime, late, absent, leave: count('leave'), expectedDays: onTime + late + absent };
}

/** One dataset behind every report, bucketed by day or, for long periods, by week. */
export function buildReport(view: WorkspaceView, period: ReportPeriod, departmentId: string): ReportData {
  const [from, to] = periodRange(period, view.today);
  const weekly = period === '12w';
  const employees = view.data.employees.filter((e) => !departmentId || e.departmentId === departmentId);
  const dates = rangeKeys(from, to);
  const entries = employees.flatMap((e) => dates.map((d) => view.day(e, d)));
  const byBucket = groupBy(entries, (e) => (weekly ? weekStartOf(e.date) : e.date));
  const byPerson = groupBy(entries, (e) => e.employeeId);
  const keys = weekly ? [...new Set(dates.map(weekStartOf))] : dates;
  return {
    from, to, weekly,
    total: summarize(view, from, to, entries),
    buckets: keys.map((k) => summarize(view, k, weekly ? shiftKey(k, 6) : k, byBucket[k] ?? [])),
    people: employees.map((employee) => ({ employee, ...summarize(view, from, to, byPerson[employee.id] ?? []) })),
  };
}

export interface ProjectRow { projectId: string | null; minutes: number }
export function projectRows(view: WorkspaceView, report: ReportData): ProjectRow[] {
  const people = report.people.map((p) => p.employee.id);
  const rows: ProjectRow[] = view.data.projects.map((p) => ({
    projectId: p.id, minutes: people.length === view.data.employees.length ? view.projectMinutes(p.id, report.from, report.to) : sum(people.map((id) => view.projectMinutes(p.id, report.from, report.to, id))),
  }));
  const linked = sum(view.records.filter((r) => r.projectId && r.date >= report.from && r.date <= report.to && people.includes(r.employeeId)).map((r) => view.day(view.employee(r.employeeId)!, r.date).worked));
  rows.push({ projectId: null, minutes: Math.max(0, report.total.worked - linked) });
  return rows.filter((r) => r.minutes > 0).sort((a, b) => b.minutes - a.minutes);
}
