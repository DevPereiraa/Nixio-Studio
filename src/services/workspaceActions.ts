import type {
  Activity, AppNotification, ApprovalRequest, DateKey, Decision, Department, Employee, LText, NotificationType, Organization, Project, ProjectEntry, Shift, TimeRecord, WorkspaceData,
} from '@/types';
import { minutesSince, toKey, weekStartOf } from '@/utils/date';
import { uid } from '@/utils/misc';
import { recordKey, WorkspaceView } from './workspaceView';

type Mutate = (recipe: (data: WorkspaceData) => WorkspaceData) => void;
type Allowed = (type: NotificationType) => boolean;

const nowIso = () => new Date().toISOString();

const log = (data: WorkspaceData, type: Activity['type'], target?: LText, employeeId = data.currentUserId): WorkspaceData => ({
  ...data,
  activities: [{ id: uid('a'), type, at: nowIso(), employeeId, target }, ...data.activities].slice(0, 200),
});

/** A changed punch reopens the approval of the week it belongs to. */
const reopenWeek = (data: WorkspaceData, employeeId: string, date: DateKey): WorkspaceData => {
  const key = recordKey(employeeId, weekStartOf(date));
  if (!data.timesheets[key]) return data;
  return { ...data, timesheets: { ...data.timesheets, [key]: { status: 'pending' } } };
};

const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

/** Records a decision and carries out what an approval implies. */
function applyDecision(data: WorkspaceData, id: string, status: Exclude<Decision, 'pending'>, note?: string): WorkspaceData {
  const request = data.requests.find((r) => r.id === id);
  if (!request || request.status !== 'pending') return data;
  const name = data.employees.find((e) => e.id === request.employeeId)?.name ?? '';
  let next: WorkspaceData = {
    ...data,
    requests: data.requests.map((r) => (r.id === id ? { ...r, status, decisionNote: note, decidedAt: nowIso() } : r)),
  };
  if (status === 'approved') {
    if (request.kind === 'adjustment' && request.date) {
      const current = data.records.find((r) => r.employeeId === request.employeeId && r.date === request.date);
      const start = request.in ?? current?.in ?? null;
      const end = request.out ?? current?.out ?? null;
      const record: TimeRecord = {
        ...(current ?? { id: uid('r'), employeeId: request.employeeId, date: request.date, breaks: [], projectId: null }),
        in: start, out: end, simulated: false, flagged: false,
        breaks: (current?.breaks ?? []).filter((b) => (start === null || b.start >= start) && (end === null || (b.end ?? b.start) <= end)),
      };
      next = reopenWeek({ ...next, records: upsert(next.records, record) }, request.employeeId, request.date);
    }
    if (request.kind === 'leave' && request.from && request.to) {
      next = { ...next, leaves: [...next.leaves, { id: uid('l'), employeeId: request.employeeId, from: request.from, to: request.to, kind: request.leaveKind ?? 'vacation' }] };
    }
    if (request.kind === 'overtime' && request.date && request.minutes) {
      // Approved overtime extends the planned shift for that day.
      const person = data.employees.find((e) => e.id === request.employeeId);
      const shifts = person ? new WorkspaceView(data, new Date()).shiftsOn(person, request.date) : [];
      if (shifts.length) {
        const last = shifts[shifts.length - 1];
        const extended = [...shifts.slice(0, -1), { ...last, id: uid('s'), end: Math.min(1440, last.end + request.minutes), note: request.reason }];
        next = { ...next, shiftOverrides: { ...next.shiftOverrides, [recordKey(request.employeeId, request.date)]: extended } };
      }
    }
  }
  return log(next, status === 'approved' ? 'requestApproved' : 'requestRejected', name);
}

export function createActions(mutate: Mutate, allowed: Allowed) {
  const notify = (data: WorkspaceData, item: Omit<AppNotification, 'id' | 'at' | 'read'>): WorkspaceData =>
    allowed(item.type)
      ? { ...data, notifications: [{ ...item, id: uid('n'), at: nowIso(), read: false }, ...data.notifications].slice(0, 50) }
      : data;

  /** Applies a change to the signed-in person's open record. */
  const punch = (change: (record: TimeRecord, minute: number) => TimeRecord) =>
    mutate((data) => {
      const now = new Date();
      const view = new WorkspaceView(data, now);
      const record = view.openRecord(data.currentUserId);
      if (!record) return data;
      const next = change(record, minutesSince(record.date, now));
      return { ...data, records: upsert(data.records, next) };
    });

  return {
    clockIn(projectId: string | null) {
      mutate((data) => {
        const now = new Date();
        const today = toKey(now);
        const minute = minutesSince(today, now);
        const view = new WorkspaceView(data, now);
        if (view.openRecord(data.currentUserId)) return data;
        const existing = view.record(data.currentUserId, today);
        // Returning after clocking out turns the gap into a break, keeping one record per day.
        const record: TimeRecord = existing && existing.in !== null && existing.out !== null
          ? { ...existing, breaks: [...existing.breaks, { start: existing.out, end: minute }], out: null, projectId: projectId ?? existing.projectId }
          : { id: existing?.id ?? uid('r'), employeeId: data.currentUserId, date: today, in: minute, out: null, breaks: [], projectId };
        return { ...data, records: upsert(data.records, record) };
      });
    },
    startBreak: () => punch((r, minute) => (r.breaks.some((b) => b.end === null) ? r : { ...r, breaks: [...r.breaks, { start: minute, end: null }] })),
    endBreak: () => punch((r, minute) => ({ ...r, breaks: r.breaks.map((b) => (b.end === null ? { ...b, end: minute } : b)) })),
    clockOut: () => punch((r, minute) => ({ ...r, out: minute, breaks: r.breaks.map((b) => (b.end === null ? { ...b, end: minute } : b)) })),
    setTodayProject: (projectId: string | null) => punch((r) => ({ ...r, projectId })),

    saveRecord(record: TimeRecord) {
      mutate((data) => {
        const name = data.employees.find((e) => e.id === record.employeeId)?.name;
        const next = { ...data, records: upsert(data.records, { ...record, simulated: false }) };
        return log(reopenWeek(next, record.employeeId, record.date), 'recordEdited', name);
      });
    },
    toggleFlag(recordId: string) {
      mutate((data) => ({ ...data, records: data.records.map((r) => (r.id === recordId ? { ...r, flagged: !r.flagged } : r)) }));
    },

    submitRequest(request: Omit<ApprovalRequest, 'id' | 'createdAt' | 'status'>) {
      mutate((data) => {
        const name = data.employees.find((e) => e.id === request.employeeId)?.name ?? '';
        const id = uid('q');
        const next: WorkspaceData = { ...data, requests: [{ ...request, id, createdAt: nowIso(), status: 'pending' }, ...data.requests] };
        const type = ({ adjustment: 'adjustmentRequested', overtime: 'overtimeRequested', leave: 'leaveRequested' } as const)[request.kind];
        const logged = log(next, type, undefined, request.employeeId);
        if (request.kind === 'overtime' && !data.organization.rules.overtimeApproval) return applyDecision(logged, id, 'approved');
        return notify(logged, { type: 'approvals', message: 'requestReceived', target: name, link: '/timesheets?tab=requests' });
      });
    },
    decideRequest(id: string, status: Exclude<Decision, 'pending'>, note?: string) {
      mutate((data) => applyDecision(data, id, status, note));
    },
    decideTimesheets(items: { employeeId: string; weekStart: DateKey }[], status: Decision, note?: string) {
      mutate((data) => {
        let next: WorkspaceData = { ...data, timesheets: { ...data.timesheets } };
        for (const { employeeId, weekStart } of items) {
          next.timesheets[recordKey(employeeId, weekStart)] = { status, note, decidedAt: status === 'pending' ? undefined : nowIso() };
          if (status !== 'pending') next = log(next, status === 'approved' ? 'timesheetApproved' : 'timesheetRejected', data.employees.find((e) => e.id === employeeId)?.name);
        }
        return next;
      });
    },

    saveEmployee(employee: Employee) {
      mutate((data) => {
        const isNew = !data.employees.some((e) => e.id === employee.id);
        const next = { ...data, employees: upsert(data.employees, employee) };
        if (!isNew) return next;
        return notify(log(next, 'employeeAdded', employee.name), { type: 'attendance', message: 'memberAdded', target: employee.name, link: `/team/${employee.id}` });
      });
    },
    removeEmployee(id: string) {
      mutate((data) => {
        const gone = data.employees.find((e) => e.id === id);
        if (!gone || id === data.currentUserId) return data;
        const drop = <T,>(map: Record<string, T>) => Object.fromEntries(Object.entries(map).filter(([key]) => !key.startsWith(`${id}|`)));
        return log({
          ...data,
          employees: data.employees.filter((e) => e.id !== id).map((e) => (e.managerId === id ? { ...e, managerId: gone.managerId } : e)),
          records: data.records.filter((r) => r.employeeId !== id),
          leaves: data.leaves.filter((l) => l.employeeId !== id),
          requests: data.requests.filter((r) => r.employeeId !== id),
          activities: data.activities.filter((a) => a.employeeId !== id),
          shiftOverrides: drop(data.shiftOverrides),
          timesheets: drop(data.timesheets),
          departments: data.departments.map((d) => (d.leadId === id ? { ...d, leadId: null } : d)),
          projects: data.projects.map((p) => ({ ...p, leadId: p.leadId === id ? data.currentUserId : p.leadId, memberIds: p.memberIds.filter((m) => m !== id) })),
          // Hours already logged stay on the project through its carried total.
          projectEntries: data.projectEntries.filter((e) => e.employeeId !== id),
        }, 'employeeRemoved', gone.name);
      });
    },

    /** `null` restores the person's regular pattern for that date. */
    saveShifts(employeeId: string, dates: DateKey[], shifts: Shift[] | null) {
      mutate((data) => {
        const overrides = { ...data.shiftOverrides };
        for (const date of dates) {
          if (shifts) overrides[recordKey(employeeId, date)] = shifts.map((s) => ({ ...s, id: uid('s') }));
          else delete overrides[recordKey(employeeId, date)];
        }
        const name = data.employees.find((e) => e.id === employeeId)?.name ?? '';
        return notify(log({ ...data, shiftOverrides: overrides }, 'scheduleUpdated', name), { type: 'schedule', message: 'scheduleChanged', target: name, link: '/schedule' });
      });
    },

    saveProject(project: Project) {
      mutate((data) => {
        const isNew = !data.projects.some((p) => p.id === project.id);
        const next = log({ ...data, projects: upsert(data.projects, project) }, isNew ? 'projectCreated' : 'projectUpdated', project.name);
        return isNew ? notify(next, { type: 'projects', message: 'projectCreated', target: project.name, link: `/projects/${project.id}` }) : next;
      });
    },
    removeProject(id: string) {
      mutate((data) => ({
        ...data,
        projects: data.projects.filter((p) => p.id !== id),
        projectEntries: data.projectEntries.filter((e) => e.projectId !== id),
        records: data.records.map((r) => (r.projectId === id ? { ...r, projectId: null } : r)),
      }));
    },
    logProjectTime(entry: Omit<ProjectEntry, 'id'>) {
      mutate((data) => ({ ...data, projectEntries: [{ ...entry, id: uid('pe') }, ...data.projectEntries] }));
    },
    removeProjectEntry(id: string) {
      mutate((data) => ({ ...data, projectEntries: data.projectEntries.filter((e) => e.id !== id) }));
    },

    saveDepartment(department: Department) {
      mutate((data) => ({ ...data, departments: upsert(data.departments, department) }));
    },
    removeDepartment(id: string, moveTo: string | null) {
      mutate((data) => ({
        ...data,
        departments: data.departments.filter((d) => d.id !== id),
        employees: moveTo ? data.employees.map((e) => (e.departmentId === id ? { ...e, departmentId: moveTo } : e)) : data.employees,
      }));
    },
    saveOrganization(patch: Partial<Organization>) {
      mutate((data) => ({ ...data, organization: { ...data.organization, ...patch } }));
    },

    readNotification(id: string) {
      mutate((data) => ({ ...data, notifications: data.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
    },
    readAllNotifications() {
      mutate((data) => ({ ...data, notifications: data.notifications.map((n) => ({ ...n, read: true })) }));
    },
    clearNotifications() {
      mutate((data) => ({ ...data, notifications: [] }));
    },
  };
}
export type WorkspaceActions = ReturnType<typeof createActions>;
