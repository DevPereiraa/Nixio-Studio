import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, ChartNoAxesColumn, Clock3, UsersRound } from 'lucide-react';
import { Card, Stat } from '@/components/cards/Card';
import { HourBars } from '@/components/charts/HourBars';
import { PageHeader } from '@/components/layout/PageHeader';
import { AvatarStack } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { StatusMark } from '@/components/ui/StatusBadge';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { useMyShift } from '@/hooks/useMyShift';
import { useNow } from '@/hooks/useNow';
import { attendanceToday, weekComparison } from '@/services/insights';
import { daysBetween, minutesSince, rangeKeys, shiftKey, weekStartOf } from '@/utils/date';
import { sum } from '@/utils/misc';
import { ActivityCard, ApprovalsCard, AttendanceCard, TeamActivityCard } from './cards';

export default function Overview() {
  const { t } = usePreferences();
  const { view, data } = useWorkspace();
  const f = useFormat();
  const hour = view.now.getHours();
  const greeting = hour < 5 || hour >= 18 ? 'overview.evening' : hour < 12 ? 'overview.morning' : 'overview.afternoon';

  const attendance = attendanceToday(view);
  const statuses = data.employees.map((employee) => ({ employee, status: view.presence(employee) }));
  const working = statuses.filter((s) => s.status === 'working');
  const onBreak = statuses.filter((s) => s.status === 'break');
  const onShift = working.length + onBreak.length;
  const rosterSize = Math.max(attendance.scheduled, onShift);

  const { current, previous } = weekComparison(view, weekStartOf(view.today));
  const bars = rangeKeys(shiftKey(view.today, -13), view.today).map((date) => {
    const totals = view.totals(data.employees.map((e) => view.day(e, date)));
    return {
      key: date, value: totals.worked, planned: totals.expected, current: date === view.today, label: f.date(date, 'day'),
      hint: `${f.date(date, 'weekdayDay')}: ${f.duration(totals.worked)} / ${f.duration(totals.expected)}`,
    };
  });

  const pendingSheets = view.pendingTimesheets();
  const activeProjects = data.projects.filter((p) => p.status === 'active');
  const dueSoon = activeProjects.filter((p) => daysBetween(view.today, p.dueDate) <= 30).length;

  return (
    <>
      <PageHeader title={t(greeting, { name: view.me.name.split(' ')[0] })} description={f.date(view.today, 'long')}><QuickClock /></PageHeader>
      <div className="overview">
        <Card className="ov-hours" title={t('overview.workingHours')} subtitle={t('overview.last14')} action={<Link className="link" to="/reports">{t('common.details')}<ArrowUpRight size={15} /></Link>}>
          <Stat size="lg" label={t('overview.hoursWeek')} value={f.hours(current)} note={previous ? t('overview.vsPrevious', { value: f.duration(current - previous, true) }) : undefined} />
          <div className="grow" />
          <HourBars bars={bars} label={t('overview.workingHours')} height={200} />
          <ul className="legend" style={{ marginTop: 14 }}>
            <li><i className="swatch" style={{ background: 'var(--c1)' }} />{t('overview.registered')}</li>
            <li><i className="swatch hatch" />{t('overview.planned')}</li>
          </ul>
        </Card>

        <Card tone="ink" className="ov-now" title={t('overview.workingNow')} action={<Link className="link" to="/team" aria-label={t('nav.team')}><ArrowUpRight size={18} /></Link>}>
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div className="row" style={{ alignItems: 'baseline' }}>
              <strong className="figure-xl num">{working.length}</strong>
              <span className="muted">{t('overview.ofScheduled', { n: attendance.scheduled })}</span>
            </div>
            {working.length > 0 && <AvatarStack people={working.map((w) => w.employee)} max={4} size={34} />}
          </div>
          <div className="grow" />
          <div className="ticks" aria-hidden>
            {Array.from({ length: Math.max(1, rosterSize) }, (_, i) => <i key={i} className={i < working.length ? 'is-full' : i < onShift ? 'is-half' : undefined} />)}
          </div>
          <div className="row between muted" style={{ marginTop: 12 }}>
            {onShift ? <><span className="row"><StatusMark mark="solid" pulse />{t('presence.working')} {working.length}</span><span className="row"><StatusMark mark="half" />{t('presence.break')} {onBreak.length}</span></> : <span>{t('overview.nobodyWorking')}</span>}
          </div>
        </Card>

        <Card tone="soft" className="ov-rate" title={t('overview.attendanceRate')}>
          <strong className="figure-xl num">{attendance.rate === null ? '—' : f.percent(attendance.rate)}</strong>
          <div className="grow" />
          <Dial value={attendance.rate ?? 0} />
          <p className="muted" style={{ marginTop: 12 }}>
            {attendance.rate === null ? t('overview.attendanceEarly') : t('overview.attendanceNote', { present: Math.round(attendance.rate * (attendance.scheduled - attendance.upcoming)), total: attendance.scheduled - attendance.upcoming })}
          </p>
        </Card>

        <Link to="/timesheets" className="card ov-small ov-pending"><Stat label={t('overview.pendingHours')} value={f.hours(sum(pendingSheets.map((p) => p.worked)))} note={t('overview.inTimesheets', { n: pendingSheets.length })} /></Link>
        <Link to="/team" className="card ov-small ov-people"><Stat label={t('overview.activeEmployees')} value={data.employees.length} note={t('overview.inDepartments', { n: data.departments.length })} /></Link>
        <Link to="/projects" className="card ov-small ov-projects"><Stat label={t('overview.activeProjects')} value={activeProjects.length} note={t('overview.dueSoon', { n: dueSoon })} /></Link>

        <TeamActivityCard statuses={statuses} />
        <AttendanceCard summary={attendance} />
        <ApprovalsCard />
        <ActivityCard />
        <Card className="ov-quick" title={t('overview.quickAccess')}>
          <div className="quick">
            {([['/my-time', 'goClock', Clock3], ['/team', 'goTeam', UsersRound], ['/reports', 'goReports', ChartNoAxesColumn], ['/schedule', 'goSchedule', CalendarDays]] as const).map(([to, label, Icon]) => (
              <Link key={to} to={to}><Icon size={20} strokeWidth={1.6} aria-hidden /><span>{t(`overview.${label}`)}</span><ArrowUpRight size={16} className="quick-arrow" aria-hidden /></Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

/** Live clock with the next step of the signed-in person's day. */
function QuickClock() {
  const { t } = usePreferences();
  const f = useFormat();
  const now = useNow(1000);
  const { view } = useWorkspace();
  const shift = useMyShift(now);
  return (
    <div className="quick-clock">
      <div className="stack" style={{ gap: 0 }}>
        <strong className="num">{f.time(minutesSince(view.today, now))}</strong>
        <span className="muted">{shift.record ? `${t('myTime.workedToday')}: ${f.duration(shift.worked)}` : t('myTime.phaseIdle')}</span>
      </div>
      <Button variant="primary" icon={shift.primary.icon} onClick={shift.primary.run}>{t(`myTime.${shift.primary.key}`)}</Button>
    </div>
  );
}

function Dial({ value }: { value: number }) {
  const total = 32;
  return <div className="dial" aria-hidden>{Array.from({ length: total }, (_, i) => <i key={i} className={i < Math.round(value * total) ? 'is-on' : undefined} />)}</div>;
}
