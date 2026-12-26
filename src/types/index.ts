export type Lang = 'en' | 'pt' | 'es';
/** Text that is either user-authored (plain) or seeded in every language. */
export type LText = string | Record<Lang, string>;

/** All times of day are minutes from midnight; dates are `yyyy-MM-dd` keys. */
export type Minutes = number;
export type DateKey = string;

export type Contract = 'fullTime' | 'partTime' | 'contractor';

export interface Employee {
  id: string;
  name: string;
  role: LText;
  departmentId: string;
  managerId: string | null;
  email: string;
  phone: string;
  location: string;
  birthDate: DateKey;
  hireDate: DateKey;
  contract: Contract;
  start: Minutes;
  end: Minutes;
  workDays: number[];
  bio?: LText;
  /** Set for people created in the app: they are expected from the following day. */
  addedOn?: DateKey;
}

export interface Department {
  id: string;
  name: LText;
  description: LText;
  leadId: string | null;
}

export interface BreakSpan {
  start: Minutes;
  end: Minutes | null;
}

export interface TimeRecord {
  id: string;
  employeeId: string;
  date: DateKey;
  in: Minutes | null;
  out: Minutes | null;
  breaks: BreakSpan[];
  projectId?: string | null;
  note?: LText;
  /** Generated records hold the full planned day and are revealed as the clock advances. */
  simulated?: boolean;
  /** Flagged by a manager for a second look. */
  flagged?: boolean;
}

export type RecordStatus = 'completed' | 'inProgress' | 'missingEntry' | 'missingExit' | 'pendingReview';
export type PresenceStatus = 'working' | 'break' | 'finished' | 'scheduled' | 'late' | 'absent' | 'leave' | 'off';
export type DayState = 'present' | 'late' | 'absent' | 'leave' | 'off' | 'upcoming';

export type LeaveKind = 'vacation' | 'sick' | 'personal';
export interface Leave {
  id: string;
  employeeId: string;
  from: DateKey;
  to: DateKey;
  kind: LeaveKind;
}

export interface Shift {
  id: string;
  start: Minutes;
  end: Minutes;
  note?: LText;
}

export type Decision = 'pending' | 'approved' | 'rejected';

export type RequestKind = 'adjustment' | 'overtime' | 'leave';
export interface ApprovalRequest {
  id: string;
  kind: RequestKind;
  employeeId: string;
  createdAt: string;
  status: Decision;
  reason: LText;
  date?: DateKey;
  in?: Minutes;
  out?: Minutes;
  minutes?: number;
  from?: DateKey;
  to?: DateKey;
  leaveKind?: LeaveKind;
  decisionNote?: LText;
  decidedAt?: string;
}

export type TimesheetStatus = Decision | 'open';
export interface TimesheetDecision {
  status: Decision;
  note?: LText;
  decidedAt?: string;
}

export type ProjectStatus = 'planning' | 'active' | 'onHold' | 'completed';
export interface Project {
  id: string;
  code: string;
  name: LText;
  description: LText;
  leadId: string;
  memberIds: string[];
  startDate: DateKey;
  dueDate: DateKey;
  status: ProjectStatus;
  plannedHours: number;
  /** Hours logged before the period covered by the stored records. */
  carriedHours: number;
}

export interface ProjectEntry {
  id: string;
  projectId: string;
  employeeId: string;
  date: DateKey;
  minutes: number;
  note: LText;
}

export type ActivityType =
  | 'clockIn' | 'clockOut' | 'breakStart' | 'breakEnd'
  | 'adjustmentRequested' | 'overtimeRequested' | 'leaveRequested'
  | 'requestApproved' | 'requestRejected'
  | 'timesheetApproved' | 'timesheetRejected'
  | 'employeeAdded' | 'employeeRemoved' | 'scheduleUpdated' | 'projectCreated' | 'projectUpdated' | 'recordEdited';

export interface Activity {
  id: string;
  type: ActivityType;
  at: string;
  employeeId: string;
  target?: LText;
}

export type NotificationType = 'approvals' | 'attendance' | 'schedule' | 'projects' | 'timesheets';
export interface AppNotification {
  id: string;
  type: NotificationType;
  /** Key inside the `notify` dictionary. */
  message: 'requestReceived' | 'missingExit' | 'timesheetsReady' | 'conflict' | 'deadline' | 'decision' | 'memberAdded' | 'scheduleChanged' | 'projectCreated';
  target: LText;
  at: string;
  read: boolean;
  link: string;
}

export interface Organization {
  name: string;
  legalName: string;
  industry: LText;
  website: string;
  address: string;
  logo: string | null;
  start: Minutes;
  end: Minutes;
  workDays: number[];
  rules: {
    breakMinutes: number;
    toleranceMinutes: number;
    maxDailyHours: number;
    minRestHours: number;
    overtimeApproval: boolean;
  };
}

export interface WorkspaceData {
  version: number;
  generatedThrough: DateKey;
  currentUserId: string;
  organization: Organization;
  departments: Department[];
  employees: Employee[];
  records: TimeRecord[];
  leaves: Leave[];
  /** Explicit shifts by `employeeId|date`; an empty list is a day off. */
  shiftOverrides: Record<string, Shift[]>;
  requests: ApprovalRequest[];
  /** Decisions by `employeeId|weekStart`. */
  timesheets: Record<string, TimesheetDecision>;
  projects: Project[];
  projectEntries: ProjectEntry[];
  activities: Activity[];
  notifications: AppNotification[];
}

export type ThemeChoice = 'system' | 'light' | 'dark';
export interface Preferences {
  theme: ThemeChoice;
  language: Lang;
  timeFormat: 'auto' | '12h' | '24h';
  density: 'comfortable' | 'compact';
  startPage: string;
  teamView: 'table' | 'cards';
  projectView: 'table' | 'cards';
  notifications: Record<NotificationType, boolean> & { digest: boolean };
  tracking: {
    confirmClockOut: boolean;
    showSeconds: boolean;
    breakReminder: boolean;
    breakReminderAfter: number;
    defaultProjectId: string | null;
  };
  account: { username: string; twoFactor: boolean; sessionTimeout: string };
}
