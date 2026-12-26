import type { Decision, DayState, PresenceStatus, ProjectStatus, RecordStatus, TimesheetStatus } from '@/types';
import { useT } from '@/contexts/PreferencesContext';
import type { MessageKey } from '@/i18n';

/** Without colour, state is carried by shape: solid, half, ring, hatched or crossed marks. */
export type Mark = 'solid' | 'half' | 'ring' | 'hatch' | 'cross' | 'dash' | 'faint';

export function StatusMark({ mark, pulse }: { mark: Mark; pulse?: boolean }) {
  return <i className={`mark mark-${mark}${pulse ? ' is-live' : ''}`} aria-hidden />;
}
export function Badge({ mark, label, strong, pulse }: { mark: Mark; label: string; strong?: boolean; pulse?: boolean }) {
  return <span className={`badge${strong ? ' is-strong' : ''}`}><StatusMark mark={mark} pulse={pulse} />{label}</span>;
}

export const presenceMark: Record<PresenceStatus, Mark> = { working: 'solid', break: 'half', finished: 'faint', scheduled: 'ring', late: 'dash', absent: 'cross', leave: 'hatch', off: 'faint' };
const dayMark: Record<DayState, Mark> = { present: 'solid', late: 'dash', absent: 'cross', leave: 'hatch', off: 'faint', upcoming: 'ring' };
const recordMark: Record<RecordStatus, Mark> = { completed: 'solid', inProgress: 'half', missingEntry: 'cross', missingExit: 'cross', pendingReview: 'ring' };
const decisionMark: Record<TimesheetStatus, Mark> = { pending: 'ring', approved: 'solid', rejected: 'cross', open: 'half' };
const projectMark: Record<ProjectStatus, Mark> = { planning: 'ring', active: 'half', onHold: 'hatch', completed: 'solid' };

export function PresenceBadge({ status }: { status: PresenceStatus }) {
  const t = useT();
  return <Badge mark={presenceMark[status]} label={t(`presence.${status}`)} pulse={status === 'working'} strong={status === 'absent' || status === 'late'} />;
}
export function DayBadge({ state }: { state: DayState }) {
  const t = useT();
  return <Badge mark={dayMark[state]} label={t(`dayState.${state}`)} strong={state === 'absent'} />;
}
export function RecordBadge({ status }: { status: RecordStatus }) {
  const t = useT();
  return <Badge mark={recordMark[status]} label={t(`recordStatus.${status}` as MessageKey)} strong={status === 'missingEntry' || status === 'missingExit'} />;
}
export function DecisionBadge({ status }: { status: TimesheetStatus | Decision }) {
  const t = useT();
  return <Badge mark={decisionMark[status]} label={t(`decision.${status}`)} strong={status === 'rejected'} />;
}
export function ProjectBadge({ status }: { status: ProjectStatus }) {
  const t = useT();
  return <Badge mark={projectMark[status]} label={t(`projectStatus.${status}`)} />;
}
