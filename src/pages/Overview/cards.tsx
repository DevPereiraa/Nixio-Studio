import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import type { Employee, PresenceStatus } from '@/types';
import { Card } from '@/components/cards/Card';
import { RequestRow } from '@/components/cards/RequestRow';
import { Avatar, Person } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/States';
import { PresenceBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { activityFeed, type AttendanceSummary } from '@/services/insights';
import type { MessageKey } from '@/i18n';

type Group = 'working' | 'break' | 'away';
const groupOf = (s: PresenceStatus): Group | null => (s === 'working' ? 'working' : s === 'break' ? 'break' : s === 'absent' || s === 'late' || s === 'leave' ? 'away' : null);

export function TeamActivityCard({ statuses }: { statuses: { employee: Employee; status: PresenceStatus }[] }) {
  const { t, tx } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  const [group, setGroup] = useState<Group>('working');
  const of = (g: Group) => statuses.filter((s) => groupOf(s.status) === g);
  const rows = of(group);
  const detail = (employee: Employee, status: PresenceStatus) => {
    const open = view.openRecord(employee.id);
    if (status === 'break') return t('overview.since', { time: f.time(open?.breaks.find((b) => b.end === null)?.start) });
    if (status === 'working') return t('overview.since', { time: f.time(open?.in) });
    const shift = view.day(employee, view.today).shifts[0];
    return status !== 'leave' && shift ? t('overview.shiftAt', { from: f.time(shift.start), to: f.time(shift.end) }) : '';
  };
  return (
    <Card className="ov-team" title={t('overview.teamActivity')} action={<Link className="link" to="/team">{t('common.viewAll')}</Link>}>
      <Tabs label={t('overview.teamActivity')} value={group} onChange={setGroup} items={[
        { value: 'working', label: t('overview.tabWorking'), count: of('working').length },
        { value: 'break', label: t('overview.tabBreak'), count: of('break').length },
        { value: 'away', label: t('overview.tabAway'), count: of('away').length },
      ]} />
      {rows.length ? (
        <ul className="list scroll-list">
          {rows.map(({ employee, status }) => (
            <li key={employee.id}>
              <Link className="list-row" to={`/team/${employee.id}`}>
                <span className="grow"><Person name={employee.name} detail={tx(employee.role)} /></span>
                <span className="muted num hide-sm">{detail(employee, status)}</span>
                <PresenceBadge status={status} />
              </Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState title={t(group === 'working' ? 'overview.emptyWorking' : group === 'break' ? 'overview.emptyBreak' : 'overview.emptyAway')} />}
    </Card>
  );
}

export function AttendanceCard({ summary }: { summary: AttendanceSummary }) {
  const { t } = usePreferences();
  const parts = [
    { key: 'onTime', value: summary.onTime, className: 'seg-1' },
    { key: 'late', value: summary.late, className: 'seg-2' },
    { key: 'absent', value: summary.absent, className: 'seg-3' },
    { key: 'vacation', value: summary.leave, className: 'hatch seg-4' },
  ] as const;
  return (
    <Card className="ov-attendance" title={t('overview.attendance')} subtitle={t('overview.attendanceSub')}>
      <div className="segments" aria-hidden>{parts.filter((p) => p.value).map((p) => <i key={p.key} className={p.className} style={{ flexGrow: p.value }} />)}{parts.every((p) => !p.value) && <i className="seg-empty" style={{ flexGrow: 1 }} />}</div>
      <dl className="segment-list">
        {parts.map((p) => <div key={p.key}><dt><i className={`swatch ${p.className}`} />{t(`overview.${p.key}`)}</dt><dd className="num">{p.value}</dd></div>)}
      </dl>
      {summary.upcoming > 0 && <p className="muted" style={{ marginTop: 14 }}>{t('overview.notStarted', { n: summary.upcoming })}</p>}
    </Card>
  );
}

export function ApprovalsCard() {
  const { t } = usePreferences();
  const { data } = useWorkspace();
  const pending = data.requests.filter((r) => r.status === 'pending').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Card className="ov-approvals" title={`${t('overview.approvals')} (${pending.length})`} action={<Link className="link" to="/timesheets?tab=requests">{t('common.viewAll')}</Link>}>
      {pending.length ? <ul className="list">{pending.slice(0, 8).map((r) => <RequestRow key={r.id} request={r} compact />)}</ul>
        : <EmptyState icon={CheckCheck} title={t('overview.noApprovals')} body={t('overview.noApprovalsBody')} />}
    </Card>
  );
}

export function ActivityCard() {
  const { t, tx } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  return (
    <Card className="ov-activity" title={t('overview.recent')}>
      <ol className="feed">
        {activityFeed(view, 10).map((a) => {
          const name = view.employee(a.employeeId)!.name;
          return (
            <li key={a.id}>
              <Avatar name={name} size={32} />
              <p className="grow"><strong>{name}</strong> {t(`activity.${a.type}` as MessageKey, { target: tx(a.target) })}</p>
              <time className="muted num">{f.relative(a.at, view.now)}</time>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
