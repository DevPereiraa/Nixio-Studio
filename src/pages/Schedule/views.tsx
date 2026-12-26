import { eachDayOfInterval, endOfMonth, endOfWeek, startOfWeek } from 'date-fns';
import { TriangleAlert } from 'lucide-react';
import type { DateKey, Employee } from '@/types';
import { Person } from '@/components/ui/Avatar';
import { Tooltip } from '@/components/ui/Tooltip';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import type { ScheduleConflict } from '@/services/workspaceView';
import { fromKey, toKey, weekKeys } from '@/utils/date';
import { clamp, cx } from '@/utils/misc';

interface ViewProps { people: Employee[]; conflicts: ScheduleConflict[]; onEdit: (employeeId: string, date: DateKey) => void }

/** What a person has on a date, described once for every calendar view. */
function useCell(conflicts: ScheduleConflict[]) {
  const { t, tx } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  return (employee: Employee, date: DateKey) => {
    const shifts = view.shiftsOn(employee, date);
    const leave = view.leaveOn(employee.id, date);
    const clash = conflicts.find((c) => c.employeeId === employee.id && c.date === date);
    const custom = view.isOverridden(employee.id, date);
    const text = leave ? t(`leaveKind.${leave.kind}`) : shifts.length ? shifts.map((s) => `${f.time(s.start)} – ${f.time(s.end)}`).join(', ') : t('schedule.off');
    const hint = [text, clash ? t(`schedule.${clash.kind}`) : custom ? t('schedule.custom') : null, ...shifts.map((s) => tx(s.note))].filter(Boolean).join(' · ');
    return { shifts, leave, clash, custom, text, hint, label: `${t('schedule.editCell', { name: employee.name, date: f.date(date, 'long') })}: ${hint}` };
  };
}

export function WeekView({ people, conflicts, onEdit, start }: ViewProps & { start: DateKey }) {
  const { t, tx } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  const cell = useCell(conflicts);
  const days = weekKeys(start);
  const short = (m: number) => f.time(m).replace(':00', '').replace(' AM', 'a').replace(' PM', 'p');
  return (
    <div className="week">
      <div className="week-row week-head">
        <span />
        {days.map((d) => <span key={d} className={cx('week-day', d === view.today && 'is-today')}><span>{f.date(d, 'weekday').replace('.', '')}</span><strong className="num">{f.date(d, 'day')}</strong></span>)}
      </div>
      {people.map((e) => (
        <div className="week-row" key={e.id}>
          <Person name={e.name} detail={tx(e.role)} size={34} />
          {days.map((d) => {
            const c = cell(e, d);
            return (
              <Tooltip key={d} label={c.hint}>
                <button type="button" aria-label={c.label} onClick={() => onEdit(e.id, d)}
                  className={cx('shift', c.leave && !c.clash ? 'is-leave hatch' : !c.shifts.length ? 'is-off' : c.custom && 'is-custom', c.clash && 'is-clash')}>
                  {c.clash && <TriangleAlert size={13} aria-hidden />}
                  {c.leave && !c.clash ? <span className="shift-text">{t('schedule.onLeave')}</span> : c.shifts.length ? c.shifts.map((s) => <span key={s.id + s.start} className="shift-text num">{short(s.start)}<i>–</i>{short(s.end)}</span>) : <span className="shift-text">{t('schedule.off')}</span>}
                </button>
              </Tooltip>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function DayView({ people, conflicts, onEdit, date }: ViewProps & { date: DateKey }) {
  const { t, tx } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  const cell = useCell(conflicts);
  const from = 360;
  const to = 1440;
  const pos = (m: number) => clamp(((m - from) / (to - from)) * 100, 0, 100);
  const order = [...people].sort((a, b) => (view.shiftsOn(a, date)[0]?.start ?? 9999) - (view.shiftsOn(b, date)[0]?.start ?? 9999));
  const showNow = date === view.today && view.nowMinutes > from;
  return (
    <div className="day-view">
      <div className="day-row day-head"><span /><div className="day-hours">{[6, 9, 12, 15, 18, 21].map((h) => <span key={h} className="num" style={{ left: `${pos(h * 60)}%` }}>{f.time(h * 60).replace(':00 ', ' ')}</span>)}</div></div>
      {order.map((e) => {
        const c = cell(e, date);
        return (
          <button key={e.id} type="button" className="day-row" aria-label={c.label} onClick={() => onEdit(e.id, date)}>
            <Person name={e.name} detail={tx(e.role)} size={34} />
            <span className="day-lane">
              {c.leave ? <span className="day-block is-leave hatch" style={{ left: 0, width: '100%' }}><b>{t(`leaveKind.${c.leave.kind}`)}</b></span>
                : c.shifts.length ? c.shifts.map((s, i) => (
                  <span key={i} className={cx('day-block', c.custom && 'is-custom', c.clash && 'is-clash')} style={{ left: `${pos(s.start)}%`, width: `${pos(s.end) - pos(s.start)}%` }}>
                    <b className="num">{f.time(s.start)} – {f.time(s.end)}</b>{s.note && <span className="truncate">{tx(s.note)}</span>}
                  </span>
                )) : <span className="day-off">{t('schedule.off')}</span>}
              {showNow && <i className="day-now" style={{ left: `${pos(view.nowMinutes)}%` }} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function MonthView({ people, conflicts, onEdit, month, onOpenDay }: ViewProps & { month: DateKey; onOpenDay: (date: DateKey) => void }) {
  const { t } = usePreferences();
  const { view } = useWorkspace();
  const f = useFormat();
  const cell = useCell(conflicts);
  const first = fromKey(month);
  const days = eachDayOfInterval({ start: startOfWeek(first, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(first), { weekStartsOn: 1 }) }).map(toKey);
  const names = f.weekdays('short');
  const single = people.length === 1 ? people[0] : null;
  return (
    <div className="month">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="month-name">{names[d].replace('.', '')}</span>)}
      {days.map((d) => {
        const outside = d.slice(0, 7) !== month.slice(0, 7);
        const onLeave = people.filter((e) => view.leaveOn(e.id, d)).length;
        const onShift = people.filter((e) => !view.leaveOn(e.id, d) && view.shiftsOn(e, d).length).length;
        const clashes = conflicts.filter((c) => c.date === d).length;
        return (
          <button key={d} type="button" className={cx('month-day', outside && 'is-outside', d === view.today && 'is-today')} aria-label={`${f.date(d, 'long')}: ${t('schedule.onShift', { n: onShift })}`} onClick={() => (single ? onEdit(single.id, d) : onOpenDay(d))}>
            <span className="row between"><strong className="num">{f.date(d, 'day')}</strong>{clashes > 0 && <TriangleAlert size={14} aria-hidden />}</span>
            {single ? <span className="month-text num">{cell(single, d).text}</span> : (
              <>
                <span className="month-text"><b className="num">{onShift}</b> <span className="hide-sm">{t('schedule.onShift', { n: '' }).trim()}</span></span>
                <span className="month-bar"><i style={{ width: `${(onShift / Math.max(1, people.length)) * 100}%` }} />{onLeave > 0 && <i className="hatch" style={{ width: `${(onLeave / people.length) * 100}%` }} />}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
