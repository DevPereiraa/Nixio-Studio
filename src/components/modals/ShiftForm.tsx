import { useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import type { DateKey, Shift } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { WorkspaceView } from '@/services/workspaceView';
import { clock24, fromKey, parseTime, rangeKeys, shiftKey, weekStartOf } from '@/utils/date';
import { DateField, Field, Input, Select, Toggle, TimeField } from '../forms/fields';
import { Button, IconButton } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

interface Draft { start: string; end: string; note: string; source?: Shift }
type Repeat = 'day' | 'week' | 'month';
export interface ShiftTarget { employeeId?: string; date: DateKey }

export function ShiftForm({ target, onClose }: { target: ShiftTarget; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const f = useFormat();
  const isNew = !target.employeeId;
  const [employeeId, setEmployeeId] = useState(target.employeeId ?? '');
  const [date, setDate] = useState(target.date);
  const [repeat, setRepeat] = useState<Repeat>('day');
  const [error, setError] = useState<{ person?: string; shifts?: string }>({});
  const draftsFor = (id: string, day: DateKey): Draft[] => {
    const employee = view.employee(id);
    const shifts = employee ? view.shiftsOn(employee, day) : [];
    return shifts.map((s) => ({ start: clock24(s.start), end: s.end === 1440 ? '24:00' : clock24(s.end), note: tx(s.note), source: s }));
  };
  const blank = (id: string): Draft => { const e = view.employee(id); return { start: clock24(e?.start ?? data.organization.start), end: clock24(e?.end ?? data.organization.end), note: '' }; };
  const [drafts, setDrafts] = useState<Draft[]>(() => { const d = draftsFor(employeeId, date); return d.length || !isNew ? d : [blank('')]; });
  const employee = view.employee(employeeId);
  const leave = employee && view.leaveOn(employee.id, date);
  const overridden = employee ? view.isOverridden(employee.id, date) : false;

  const reload = (id: string, day: DateKey) => { const d = draftsFor(id, day); setDrafts(d.length || !isNew ? d : [blank(id)]); setError({}); };
  const dates = (): DateKey[] => {
    if (repeat === 'week' && employee) return rangeKeys(date, shiftKey(weekStartOf(date), 6)).filter((d) => d === date || employee.workDays.includes(fromKey(d).getDay()));
    if (repeat === 'month') return [0, 7, 14, 21].map((n) => shiftKey(date, n));
    return [date];
  };
  const submit = () => {
    if (!employee) { setError({ person: t('validation.required') }); return; }
    const shifts: Shift[] = [];
    for (const d of drafts) {
      const start = parseTime(d.start);
      const end = parseTime(d.end);
      if (start === null || end === null) { setError({ shifts: t('validation.time') }); return; }
      if (end <= start) { setError({ shifts: t('validation.timeOrder') }); return; }
      shifts.push({ id: '', start, end, note: d.source && tx(d.source.note) === d.note ? d.source.note : d.note.trim() || undefined });
    }
    const days = dates();
    actions.saveShifts(employee.id, days, shifts);
    const next = { ...data, shiftOverrides: { ...data.shiftOverrides, ...Object.fromEntries(days.map((d) => [`${employee.id}|${d}`, shifts])) } };
    const conflicts = new WorkspaceView(next, new Date()).conflicts(days[0], shiftKey(days[days.length - 1], 1), [employee]);
    if (conflicts.length) toast(t('schedule.savedConflict'), t('schedule.savedConflictBody'), 'error');
    else toast(t('schedule.saved'), t('schedule.savedBody', { name: employee.name, n: days.length }));
    onClose();
  };
  const restore = () => {
    if (!employee) return;
    actions.saveShifts(employee.id, [date], null);
    toast(t('schedule.saved'), t('schedule.savedBody', { name: employee.name, n: 1 }));
    onClose();
  };
  const patch = (i: number, change: Partial<Draft>) => { setDrafts(drafts.map((d, n) => (n === i ? { ...d, ...change } : d))); setError({}); };

  return (
    <Overlay title={t(isNew ? 'schedule.newShift' : 'schedule.editShift')} subtitle={isNew ? undefined : `${employee?.name}, ${f.date(date, 'long')}`} onClose={onClose} onSubmit={submit}
      footer={<>{overridden && !isNew && <Button variant="ghost" icon={RotateCcw} onClick={restore} style={{ marginRight: 'auto' }}>{t('schedule.restore')}</Button>}<Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t(isNew ? 'common.create' : 'common.save')}</Button></>}>
      <div className="form-grid">
        {isNew && (
          <>
            <Field label={t('common.employee')} error={error.person}>{(p) => <Select {...p} value={employeeId} placeholder={t('common.employee')} onChange={(id) => { setEmployeeId(id); reload(id, date); }} options={data.employees.map((e) => ({ value: e.id, label: e.name }))} />}</Field>
            <Field label={t('common.date')}>{(p) => <DateField {...p} value={date} onChange={(d) => { setDate(d); reload(employeeId, d); }} />}</Field>
          </>
        )}
        {leave && <p className="note-box is-span">{t('schedule.leaveInfo', { kind: t(`leaveKind.${leave.kind}`) })}</p>}
        <div className="is-span"><Toggle checked={!drafts.length} label={t('schedule.markOff')} hint={drafts.length ? undefined : t('schedule.dayOffHint')} onChange={(off) => { setDrafts(off ? [] : [blank(employeeId)]); setError({}); }} /></div>
        {drafts.map((d, i) => (
          <div key={i} className="is-span shift-draft">
            <Field label={t('team.start')}>{(p) => <TimeField {...p} value={d.start} onChange={(start) => patch(i, { start })} />}</Field>
            <Field label={t('team.end')}>{(p) => <TimeField {...p} value={d.end} onChange={(end) => patch(i, { end })} />}</Field>
            <Field label={t('schedule.noteLabel')} optional>{(p) => <Input {...p} value={d.note} onChange={(e) => patch(i, { note: e.target.value })} />}</Field>
            {drafts.length > 1 && <IconButton icon={X} size="sm" label={t('schedule.removeShift')} onClick={() => setDrafts(drafts.filter((_, n) => n !== i))} />}
          </div>
        ))}
        {error.shifts && <div className="field has-error is-span"><span className="field-note" role="alert">{error.shifts}</span></div>}
        {drafts.length > 0 && <div className="is-span"><Button size="sm" icon={Plus} onClick={() => setDrafts([...drafts, { start: drafts[drafts.length - 1].end, end: '', note: '' }])}>{t('schedule.addShift')}</Button></div>}
        <Field span label={t('schedule.repeat')}>{(p) => <Select {...p} value={repeat} onChange={(v) => setRepeat(v as Repeat)} options={[{ value: 'day', label: t('schedule.onlyDay') }, { value: 'week', label: t('schedule.weekRest') }, { value: 'month', label: t('schedule.fourWeeks') }]} />}</Field>
      </div>
    </Overlay>
  );
}
