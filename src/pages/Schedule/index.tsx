import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addMonths, endOfMonth, startOfMonth } from 'date-fns';
import { CircleCheck, Plus, TriangleAlert } from 'lucide-react';
import { Card, Stat, StatStrip } from '@/components/cards/Card';
import { Select } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { ShiftForm, type ShiftTarget } from '@/components/modals/ShiftForm';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { DateNavigator } from '@/components/ui/DateNavigator';
import { EmptyState, SkeletonRows } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { useSimulatedLoad } from '@/hooks/useSimulatedLoad';
import { fromKey, rangeKeys, shiftKey, toKey, weekStartOf } from '@/utils/date';
import { DayView, MonthView, WeekView } from './views';

type Mode = 'day' | 'week' | 'month';

export default function Schedule() {
  const { t, tx } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const [params, setParams] = useSearchParams();
  const loading = useSimulatedLoad();
  const [mode, setMode] = useState<Mode>('week');
  const [date, setDate] = useState(view.today);
  const [department, setDepartment] = useState('');
  const [target, setTarget] = useState<ShiftTarget | null>(null);
  const person = params.get('person') ?? '';
  const setPerson = (id: string) => setParams(id ? { person: id } : {}, { replace: true });

  const [from, to] = useMemo<[string, string]>(() => {
    if (mode === 'day') return [date, date];
    if (mode === 'week') return [weekStartOf(date), shiftKey(weekStartOf(date), 6)];
    return [toKey(startOfMonth(fromKey(date))), toKey(endOfMonth(fromKey(date)))];
  }, [mode, date]);
  const people = useMemo(() => data.employees.filter((e) => (!department || e.departmentId === department) && (!person || e.id === person)).sort((a, b) => a.name.localeCompare(b.name)), [data.employees, department, person]);
  const conflicts = useMemo(() => view.conflicts(from, to, people), [view, from, to, people]);
  const stats = useMemo(() => {
    const result = { shifts: 0, minutes: 0, off: 0, leave: 0 };
    for (const day of rangeKeys(from, to)) for (const e of people) {
      const shifts = view.shiftsOn(e, day);
      if (view.leaveOn(e.id, day)) result.leave++;
      else if (shifts.length) { result.shifts++; result.minutes += view.plannedMinutes(shifts); } else result.off++;
    }
    return result;
  }, [view, from, to, people]);

  const move = (step: number) => setDate(mode === 'day' ? shiftKey(date, step) : mode === 'week' ? shiftKey(date, step * 7) : toKey(addMonths(fromKey(date), step)));
  const label = mode === 'day' ? f.date(date, 'weekdayDay') : mode === 'week' ? f.range(from, to) : f.date(date, 'month');
  const props = { people, conflicts, onEdit: (employeeId: string, day: string) => setTarget({ employeeId, date: day }) };

  return (
    <>
      <PageHeader title={t('nav.schedule')} description={t('schedule.description')}>
        <DateNavigator label={label} onPrevious={() => move(-1)} onNext={() => move(1)} onToday={() => setDate(view.today)} />
        <Button variant="primary" icon={Plus} onClick={() => setTarget({ date: date >= view.today ? date : view.today })}>{t('schedule.newShift')}</Button>
      </PageHeader>
      <StatStrip>
        <Stat label={t('schedule.scheduled')} value={f.number(stats.shifts)} />
        <Stat label={t('schedule.plannedHours')} value={f.hours(stats.minutes)} />
        <Stat label={t('schedule.offCount')} value={f.number(stats.off)} />
        <Stat label={t('schedule.onLeave')} value={f.number(stats.leave)} />
        <Stat label={t('schedule.conflicts')} value={f.number(conflicts.length)} />
      </StatStrip>
      <div className="schedule-layout">
        <Card>
          <div className="toolbar">
            <Tabs label={t('schedule.view')} value={mode} onChange={setMode} items={[{ value: 'day', label: t('schedule.day') }, { value: 'week', label: t('schedule.week') }, { value: 'month', label: t('schedule.month') }]} />
            <Select label={t('common.department')} value={department} onChange={setDepartment} options={[{ value: '', label: t('common.allDepartments') }, ...data.departments.map((d) => ({ value: d.id, label: tx(d.name) }))]} />
            <Select label={t('common.employee')} value={person} onChange={setPerson} options={[{ value: '', label: t('common.allEmployees') }, ...data.employees.map((e) => ({ value: e.id, label: e.name }))]} />
          </div>
          {loading ? <SkeletonRows rows={8} /> : !people.length ? <EmptyState title={t('common.emptyTitle')} body={t('common.emptyBody')} action={<Button onClick={() => { setDepartment(''); setPerson(''); }}>{t('common.clearFilters')}</Button>} />
            : mode === 'week' ? <WeekView {...props} start={from} />
              : mode === 'day' ? <DayView {...props} date={date} />
                : <MonthView {...props} month={from} onOpenDay={(d) => { setDate(d); setMode('day'); }} />}
        </Card>
        <Card tone="soft" className="conflict-card" title={t('schedule.conflicts')}>
          {conflicts.length ? (
            <ul className="stack" style={{ gap: 6 }}>
              {conflicts.map((c) => {
                const employee = view.employee(c.employeeId)!;
                return (
                  <li key={c.id}>
                    <button type="button" className="conflict" onClick={() => setTarget({ employeeId: c.employeeId, date: c.date })}>
                      <Avatar name={employee.name} size={34} />
                      <span className="stack grow" style={{ gap: 1 }}><span className="person-name truncate">{employee.name}</span><span className="person-detail">{t(`schedule.${c.kind}`)}</span><span className="person-detail">{f.date(c.date, 'weekdayDay')}</span></span>
                      <TriangleAlert size={16} strokeWidth={1.75} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="row muted"><CircleCheck size={18} strokeWidth={1.6} aria-hidden />{t('schedule.noConflicts')}</p>}
        </Card>
      </div>
      {target && <ShiftForm target={target} onClose={() => setTarget(null)} />}
    </>
  );
}
