import { useState } from 'react';
import { Clock3, Coffee, Plus } from 'lucide-react';
import { Card, Stat } from '@/components/cards/Card';
import { PunchList } from '@/components/cards/PunchList';
import { DayBar } from '@/components/charts/DayBar';
import { HourBars } from '@/components/charts/HourBars';
import { Select } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { RecordDrawer } from '@/components/modals/RecordDrawer';
import { RequestForm } from '@/components/modals/RequestForm';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { EmptyState, Progress } from '@/components/ui/States';
import { RecordBadge, DayBadge, StatusMark } from '@/components/ui/StatusBadge';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { useMyShift } from '@/hooks/useMyShift';
import { useNow } from '@/hooks/useNow';
import type { DayEntry } from '@/services/workspaceView';
import { minutesSince, shiftKey, weekStartOf } from '@/utils/date';

export default function MyTime() {
  const { t } = usePreferences();
  const [requesting, setRequesting] = useState(false);
  return (
    <>
      <PageHeader title={t('myTime.title')} description={t('myTime.description')}><Button icon={Plus} onClick={() => setRequesting(true)}>{t('myTime.newRequest')}</Button></PageHeader>
      <div className="my-time"><ShiftCards /><WeeklySummary /><History /></div>
      {requesting && <RequestForm onClose={() => setRequesting(false)} />}
    </>
  );
}

function ShiftCards() {
  const { t, tx, prefs } = usePreferences();
  const { view, data, actions } = useWorkspace();
  const f = useFormat();
  const now = useNow(1000);
  const shift = useMyShift(now);
  const { record, phase, worked, expected, day } = shift;
  const live = phase === 'working' || phase === 'break';
  const [clock, suffix] = f.time(minutesSince(view.today, now)).split(' ');
  const balance = worked - expected;
  const remaining = expected - worked;
  const seconds = String(Math.floor((worked * 60) % 60)).padStart(2, '0');
  const { breakReminder, breakReminderAfter, showSeconds } = prefs.tracking;
  const projects = data.projects.filter((p) => p.status !== 'completed');
  const planned = day.shifts[0];

  return (
    <>
      <Card className="mt-clock">
        <div className="row between wrap">
          <span className="row mt-phase"><StatusMark mark={phase === 'working' ? 'solid' : phase === 'break' ? 'half' : phase === 'done' ? 'faint' : 'ring'} pulse={phase === 'working'} />
            {t(phase === 'idle' ? 'myTime.phaseIdle' : phase === 'working' ? 'myTime.phaseWorking' : phase === 'break' ? 'myTime.phaseBreak' : 'myTime.phaseDone')}</span>
          <span className="muted">{planned ? t('myTime.plannedShift', { from: f.time(planned.start), to: f.time(day.shifts[day.shifts.length - 1].end) }) : t('myTime.dayOff')}</span>
        </div>
        <div className="mt-time num" role="timer" aria-label={f.time(minutesSince(view.today, now))}>
          {clock}{showSeconds && <span>:{String(now.getSeconds()).padStart(2, '0')}</span>}{suffix && <small>{suffix}</small>}
        </div>
        <DayBar record={record} shifts={day.shifts} now={live ? shift.clock : null} label={t('myTime.timeline')} />
        {breakReminder && shift.stretch >= breakReminderAfter * 60 && <p className="note-box row" style={{ marginTop: 18 }}><Coffee size={17} strokeWidth={1.75} aria-hidden />{t('myTime.reminder', { time: f.duration(shift.stretch) })}</p>}
        <div className="mt-actions">
          <Button size="lg" variant="primary" icon={shift.primary.icon} onClick={shift.primary.run}>{t(`myTime.${shift.primary.key}`)}</Button>
          {shift.secondary && <Button size="lg" icon={shift.secondary.icon} onClick={shift.secondary.run}>{t(`myTime.${shift.secondary.key}`)}</Button>}
          {live && (
            <Select className="mt-project" label={t('common.project')} value={record?.projectId ?? ''} onChange={(id) => actions.setTodayProject(id || null)}
              options={[{ value: '', label: t('common.noProject') }, ...projects.map((p) => ({ value: p.id, label: tx(p.name) }))]} />
          )}
        </div>
      </Card>

      <Card tone="ink" className="mt-today">
        <span className="stat-label">{t('myTime.workedToday')}</span>
        <strong className="figure-xl num">{f.duration(worked)}{live && showSeconds && <small>{seconds}s</small>}</strong>
        <Progress tone="onInk" value={expected ? worked / expected : worked ? 1 : 0} label={t('myTime.workedToday')} />
        <p className="muted" style={{ marginTop: 10 }}>
          {expected > 0 && remaining <= 0 ? t('myTime.goalReached') : live && expected > 0 ? t('myTime.estimated', { time: f.time(shift.clock + remaining + Math.max(0, phase === 'working' && !record?.breaks.length ? data.organization.rules.breakMinutes : 0)) }) : `${t('myTime.expected')}: ${f.duration(expected)}`}
        </p>
        <div className="grow" />
        <dl className="mt-facts">
          <div><dt>{t('myTime.entry')}</dt><dd className="num">{f.time(record?.in)}</dd></div>
          <div><dt>{t('myTime.exit')}</dt><dd className="num">{f.time(record?.out)}</dd></div>
          <div><dt>{t('myTime.breakTime')}</dt><dd className="num">{f.duration(shift.breakMinutes)}</dd></div>
          <div><dt>{t('myTime.dailyBalance')}</dt><dd className="num">{record ? f.duration(balance, true) : '—'}</dd></div>
        </dl>
      </Card>

      <Card className="mt-timeline" title={t('myTime.timeline')}>
        {record ? <PunchList record={record} live={live} /> : <EmptyState icon={Clock3} title={t('myTime.timelineEmpty')} body={t('myTime.timelineEmptyBody')} />}
      </Card>
    </>
  );
}

function WeeklySummary() {
  const { t } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  const start = weekStartOf(view.today);
  const week = view.week(view.me, start);
  const totals = view.totals(week);
  return (
    <Card className="mt-week" title={t('myTime.weekly')} subtitle={f.range(start, shiftKey(start, 6))}>
      <div className="mt-week-body">
        <HourBars height={190} label={t('myTime.weekly')} bars={week.map((d) => ({
          key: d.date, value: d.worked, planned: d.expected, current: d.date === view.today, label: f.date(d.date, 'weekday').replace('.', ''),
          hint: `${f.date(d.date, 'weekdayDay')}: ${f.duration(d.worked)} / ${f.duration(d.expected)}`,
        }))} />
        <div className="figures">
          <Stat label={t('myTime.worked')} value={f.duration(totals.worked)} />
          <Stat label={t('myTime.expectedHours')} value={f.duration(totals.expected)} />
          <Stat label={t('myTime.overtime')} value={f.duration(totals.overtime)} />
          <Stat label={t('myTime.deficit')} value={f.duration(totals.deficit)} />
        </div>
      </div>
    </Card>
  );
}

function History() {
  const { t } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  const [selected, setSelected] = useState<string | null>(null);
  const rows: DayEntry[] = Array.from({ length: 31 }, (_, i) => view.day(view.me, shiftKey(view.today, -i))).filter((d) => d.record || d.state === 'absent' || d.state === 'leave');
  const columns: Column<DayEntry>[] = [
    { key: 'date', header: t('common.date'), primary: true, sort: (d) => d.date, render: (d) => <strong className="person-name">{f.date(d.date, 'weekdayDay')}</strong> },
    { key: 'in', header: t('myTime.entry'), render: (d) => <span className="num">{f.time(d.record?.in)}</span> },
    { key: 'out', header: t('myTime.exit'), render: (d) => <span className="num">{f.time(d.record?.out)}</span> },
    { key: 'break', header: t('myTime.breakTime'), secondary: true, render: (d) => <span className="num">{f.duration(d.breakMinutes)}</span> },
    { key: 'total', header: t('myTime.total'), align: 'end', sort: (d) => d.worked, render: (d) => f.duration(d.worked) },
    { key: 'balance', header: t('myTime.balance'), align: 'end', sort: (d) => d.balance ?? 0, render: (d) => f.duration(d.balance, true) },
    { key: 'status', header: t('common.status'), align: 'end', render: (d) => (d.status ? <RecordBadge status={d.status} /> : <DayBadge state={d.state} />) },
  ];
  return (
    <Card className="mt-history" title={t('myTime.history')} subtitle={t('myTime.historySub')}>
      <DataTable label={t('myTime.history')} rows={rows} columns={columns} rowKey={(d) => d.date} pageSize={8} onRowClick={(d) => setSelected(d.date)} initialSort={{ key: 'date', desc: true }}
        empty={<EmptyState title={t('team.noRecords')} body={t('team.noRecordsBody')} />} />
      {selected && <RecordDrawer mode="self" employeeId={view.me.id} date={selected} onClose={() => setSelected(null)} />}
    </Card>
  );
}
