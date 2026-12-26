import type {
  DateKey, DayState, Department, Employee, Leave, PresenceStatus, Project, RecordStatus, Shift, TimeRecord, TimesheetStatus, WorkspaceData,
} from '@/types';
import { daysBetween, fromKey, minutesSince, shiftKey, toKey, weekKeys, weekStartOf } from '@/utils/date';
import { sum } from '@/utils/misc';

/** An open record older than this is treated as a forgotten clock-out. */
const OPEN_LIMIT = 16 * 60;

export interface DayEntry {
  employeeId: string;
  date: DateKey;
  record: TimeRecord | null;
  status: RecordStatus | null;
  shifts: Shift[];
  leave: Leave | null;
  state: DayState;
  expected: number;
  worked: number;
  breakMinutes: number;
  /** Null while the day is unresolved: still open or missing a punch. */
  balance: number | null;
  overtime: number;
  deficit: number;
  absence: number;
}

export interface PeriodTotals {
  worked: number;
  expected: number;
  regular: number;
  overtime: number;
  deficit: number;
  absence: number;
  balance: number;
  incomplete: number;
}

export type ConflictKind = 'overlap' | 'leave' | 'tooLong' | 'shortRest';
export interface ScheduleConflict {
  id: string;
  kind: ConflictKind;
  employeeId: string;
  date: DateKey;
}

export const breakTotal = (record: TimeRecord, nowMinutes: number): number =>
  sum(record.breaks.map((b) => Math.max(0, (b.end ?? record.out ?? nowMinutes) - b.start)));

export const workedTotal = (record: TimeRecord, nowMinutes: number | null): number => {
  if (record.in === null) return 0;
  const end = record.out ?? nowMinutes;
  if (end === null) return 0;
  return Math.max(0, end - record.in - breakTotal(record, end));
};

export const recordKey = (employeeId: string, date: DateKey): string => `${employeeId}|${date}`;

/** Hides the part of a generated day that has not happened yet. */
function reveal(record: TimeRecord, today: DateKey, nowMinutes: number): TimeRecord | null {
  if (!record.simulated || record.date < today) return record;
  if (record.date > today) return null;
  if (record.in === null || record.in > nowMinutes) return null;
  return {
    ...record,
    out: record.out !== null && record.out <= nowMinutes ? record.out : null,
    breaks: record.breaks
      .filter((b) => b.start <= nowMinutes)
      .map((b) => ({ start: b.start, end: b.end !== null && b.end <= nowMinutes ? b.end : null })),
  };
}

/**
 * Read model over the stored data at one instant. Every page derives presence, hours and
 * conflicts from here, so the same person can never look different in two places.
 */
export class WorkspaceView {
  readonly today: DateKey;
  readonly nowMinutes: number;
  readonly records: TimeRecord[];
  private recordIndex = new Map<string, TimeRecord>();
  private employeeIndex = new Map<string, Employee>();
  private departmentIndex = new Map<string, Department>();
  private projectIndex = new Map<string, Project>();
  private leaveIndex = new Map<string, Leave[]>();
  private reviewIndex = new Set<string>();
  private dayCache = new Map<string, DayEntry>();

  readonly data: WorkspaceData;
  readonly now: Date;

  constructor(data: WorkspaceData, now: Date) {
    this.data = data;
    this.now = now;
    this.today = toKey(now);
    this.nowMinutes = minutesSince(this.today, now);
    this.records = [];
    for (const raw of data.records) {
      const record = reveal(raw, this.today, this.nowMinutes);
      if (!record) continue;
      this.records.push(record);
      this.recordIndex.set(recordKey(record.employeeId, record.date), record);
    }
    data.employees.forEach((e) => this.employeeIndex.set(e.id, e));
    data.departments.forEach((d) => this.departmentIndex.set(d.id, d));
    data.projects.forEach((p) => this.projectIndex.set(p.id, p));
    data.leaves.forEach((l) => this.leaveIndex.set(l.employeeId, [...(this.leaveIndex.get(l.employeeId) ?? []), l]));
    data.requests.forEach((r) => {
      if (r.kind === 'adjustment' && r.status === 'pending' && r.date) this.reviewIndex.add(recordKey(r.employeeId, r.date));
    });
  }

  get me(): Employee {
    return this.employeeIndex.get(this.data.currentUserId) ?? this.data.employees[0];
  }
  employee(id: string | null | undefined): Employee | undefined {
    return id ? this.employeeIndex.get(id) : undefined;
  }
  department(id: string | null | undefined): Department | undefined {
    return id ? this.departmentIndex.get(id) : undefined;
  }
  project(id: string | null | undefined): Project | undefined {
    return id ? this.projectIndex.get(id) : undefined;
  }
  record(employeeId: string, date: DateKey): TimeRecord | null {
    return this.recordIndex.get(recordKey(employeeId, date)) ?? null;
  }

  leaveOn(employeeId: string, date: DateKey): Leave | null {
    return this.leaveIndex.get(employeeId)?.find((l) => l.from <= date && l.to >= date) ?? null;
  }

  shiftsOn(employee: Employee, date: DateKey): Shift[] {
    const override = this.data.shiftOverrides[recordKey(employee.id, date)];
    if (override) return override;
    if (date < employee.hireDate || (employee.addedOn && date <= employee.addedOn)) return [];
    if (!employee.workDays.includes(fromKey(date).getDay())) return [];
    return [{ id: 'pattern', start: employee.start, end: employee.end }];
  }

  isOverridden(employeeId: string, date: DateKey): boolean {
    return recordKey(employeeId, date) in this.data.shiftOverrides;
  }

  plannedMinutes(shifts: Shift[]): number {
    const pause = this.data.organization.rules.breakMinutes;
    return sum(shifts.map((s) => s.end - s.start - (s.end - s.start > 360 ? pause : 0)));
  }

  recordStatus(record: TimeRecord): RecordStatus {
    if (record.flagged || this.reviewIndex.has(recordKey(record.employeeId, record.date))) {
      if (record.in !== null && record.out !== null) return 'pendingReview';
    }
    if (record.in === null) return 'missingEntry';
    if (record.out !== null) return 'completed';
    if (record.simulated) return record.date < this.today ? 'missingExit' : 'inProgress';
    return minutesSince(record.date, this.now) - record.in < OPEN_LIMIT ? 'inProgress' : 'missingExit';
  }

  /** The record a person is currently clocked in to, including one opened before midnight. */
  openRecord(employeeId: string): TimeRecord | null {
    for (const date of [this.today, shiftKey(this.today, -1)]) {
      const record = this.record(employeeId, date);
      if (record && record.out === null && record.in !== null && this.isLive(record)) return record;
    }
    return null;
  }
  private isLive(record: TimeRecord): boolean {
    if (record.simulated) return record.date === this.today;
    return record.in !== null && minutesSince(record.date, this.now) - record.in < OPEN_LIMIT;
  }

  day(employee: Employee, date: DateKey): DayEntry {
    const key = recordKey(employee.id, date);
    const cached = this.dayCache.get(key);
    if (cached) return cached;

    const record = this.record(employee.id, date);
    const shifts = this.shiftsOn(employee, date);
    const leave = this.leaveOn(employee.id, date);
    const status = record ? this.recordStatus(record) : null;
    const planned = this.plannedMinutes(shifts);
    const expected = leave ? 0 : planned;
    const live = record !== null && record.out === null && this.isLive(record);
    const clock = live && record ? minutesSince(record.date, this.now) : null;
    const worked = record ? workedTotal(record, clock) : 0;
    const tolerance = this.data.organization.rules.toleranceMinutes;
    const start = shifts.length ? Math.min(...shifts.map((s) => s.start)) : 0;
    const end = shifts.length ? Math.max(...shifts.map((s) => s.end)) : 0;

    let state: DayState;
    if (record) state = shifts.length && record.in !== null && record.in > start + tolerance ? 'late' : 'present';
    else if (leave) state = 'leave';
    else if (!shifts.length) state = 'off';
    else if (date > this.today) state = 'upcoming';
    else if (date === this.today) {
      if (this.nowMinutes <= start + tolerance) state = 'upcoming';
      else state = this.nowMinutes < Math.min(start + 120, end) ? 'late' : 'absent';
    } else state = 'absent';

    const settled = record !== null && record.in !== null && record.out !== null;
    const balance = settled ? worked - expected : null;
    const entry: DayEntry = {
      employeeId: employee.id, date, record, status, shifts, leave, state, expected, worked,
      breakMinutes: record ? breakTotal(record, clock ?? record.out ?? record.in ?? 0) : 0,
      balance,
      overtime: Math.max(0, balance ?? 0),
      deficit: Math.max(0, -(balance ?? 0)),
      absence: state === 'absent' ? expected : leave && leave.kind !== 'vacation' && !record ? planned : 0,
    };
    this.dayCache.set(key, entry);
    return entry;
  }

  presence(employee: Employee): PresenceStatus {
    const open = this.openRecord(employee.id);
    if (open) return open.breaks.some((b) => b.end === null) ? 'break' : 'working';
    const today = this.day(employee, this.today);
    if (today.record) return 'finished';
    if (today.state === 'upcoming') return 'scheduled';
    if (today.state === 'present') return 'finished';
    return today.state;
  }

  totals(entries: DayEntry[]): PeriodTotals {
    const worked = sum(entries.map((e) => e.worked));
    const overtime = sum(entries.map((e) => e.overtime));
    const deficit = sum(entries.map((e) => e.deficit));
    const absence = sum(entries.map((e) => e.absence));
    return {
      worked, overtime, deficit, absence,
      expected: sum(entries.map((e) => e.expected)),
      regular: worked - overtime,
      balance: overtime - deficit,
      incomplete: entries.filter((e) => e.status === 'missingEntry' || e.status === 'missingExit').length,
    };
  }

  week(employee: Employee, weekStart: DateKey): DayEntry[] {
    return weekKeys(weekStart).map((date) => this.day(employee, date));
  }

  weekWorked(employee: Employee): number {
    return this.totals(this.week(employee, weekStartOf(this.today))).worked;
  }

  timesheetStatus(employeeId: string, weekStart: DateKey): TimesheetStatus {
    if (shiftKey(weekStart, 6) >= this.today) return 'open';
    return this.data.timesheets[recordKey(employeeId, weekStart)]?.status ?? 'pending';
  }

  /** Closed weeks still waiting for a decision, limited to the last four. */
  pendingTimesheets(): { employee: Employee; weekStart: DateKey; worked: number }[] {
    const thisWeek = weekStartOf(this.today);
    const list: { employee: Employee; weekStart: DateKey; worked: number }[] = [];
    for (let i = 1; i <= 4; i++) {
      const weekStart = shiftKey(thisWeek, -7 * i);
      for (const employee of this.data.employees) {
        if (this.timesheetStatus(employee.id, weekStart) !== 'pending') continue;
        const totals = this.totals(this.week(employee, weekStart));
        if (totals.worked || totals.expected) list.push({ employee, weekStart, worked: totals.worked });
      }
    }
    return list;
  }

  projectMinutes(projectId: string, from?: DateKey, to?: DateKey, employeeId?: string): number {
    const inRange = (date: DateKey) => (!from || date >= from) && (!to || date <= to);
    let total = 0;
    for (const record of this.records) {
      if (record.projectId !== projectId || !inRange(record.date)) continue;
      if (employeeId && record.employeeId !== employeeId) continue;
      const employee = this.employee(record.employeeId);
      if (employee) total += this.day(employee, record.date).worked;
    }
    for (const entry of this.data.projectEntries) {
      if (entry.projectId === projectId && inRange(entry.date) && (!employeeId || entry.employeeId === employeeId)) total += entry.minutes;
    }
    return total;
  }

  projectLogged(project: Project): number {
    return project.carriedHours * 60 + this.projectMinutes(project.id);
  }

  conflicts(from: DateKey, to: DateKey, employees = this.data.employees): ScheduleConflict[] {
    const { maxDailyHours, minRestHours } = this.data.organization.rules;
    const found: ScheduleConflict[] = [];
    const add = (kind: ConflictKind, employeeId: string, date: DateKey) =>
      found.push({ id: `${employeeId}|${date}|${kind}`, kind, employeeId, date });
    const span = daysBetween(from, to);
    for (const employee of employees) {
      for (let i = 0; i <= span; i++) {
        const date = shiftKey(from, i);
        const shifts = [...this.shiftsOn(employee, date)].sort((a, b) => a.start - b.start);
        if (!shifts.length) continue;
        if (this.leaveOn(employee.id, date)) {
          // A regular pattern under a leave is simply covered; only an explicit shift clashes.
          if (this.isOverridden(employee.id, date)) add('leave', employee.id, date);
          continue;
        }
        if (shifts.some((s, n) => n > 0 && s.start < shifts[n - 1].end)) add('overlap', employee.id, date);
        else if (this.plannedMinutes(shifts) > maxDailyHours * 60) add('tooLong', employee.id, date);
        const previousDate = shiftKey(date, -1);
        const previous = this.leaveOn(employee.id, previousDate) ? [] : this.shiftsOn(employee, previousDate);
        if (previous.length) {
          const rest = 1440 - Math.max(...previous.map((s) => s.end)) + shifts[0].start;
          if (rest < minRestHours * 60) add('shortRest', employee.id, date);
        }
      }
    }
    return found;
  }
}
