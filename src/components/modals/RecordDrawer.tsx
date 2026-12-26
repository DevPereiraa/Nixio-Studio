import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, Flag, Pencil, Plus, X } from 'lucide-react';
import type { DateKey, TimeRecord } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { findIssues } from '@/services/insights';
import { clock24, minutesSince, parseTime } from '@/utils/date';
import { Stat } from '../cards/Card';
import { DayBar } from '../charts/DayBar';
import { Field, Textarea, TimeField } from '../forms/fields';
import { Person } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { Overlay } from '../ui/Overlay';
import { EmptyState } from '../ui/States';
import { DayBadge, RecordBadge } from '../ui/StatusBadge';
import { PunchList } from '../cards/PunchList';

interface Props { employeeId: string; date: DateKey; onClose: () => void; /** `self` can ask for a correction; `manager` can make one. */ mode: 'self' | 'manager' }

export function RecordDrawer({ employeeId, date, onClose, mode }: Props) {
  const { t, tx } = usePreferences();
  const { view, data, actions } = useWorkspace();
  const f = useFormat();
  const [editing, setEditing] = useState(false);
  const employee = view.employee(employeeId);
  if (!employee) return null;
  const day = view.day(employee, date);
  const { record } = day;
  const issues = findIssues(view, day);
  const pending = data.requests.find((r) => r.kind === 'adjustment' && r.status === 'pending' && r.employeeId === employeeId && r.date === date);
  const live = day.status === 'inProgress';
  const now = live ? minutesSince(date, view.now) : null;

  if (editing) return <RecordForm record={record} employeeId={employeeId} date={date} mode={mode} onDone={() => setEditing(false)} onClose={onClose} />;
  return (
    <Overlay variant="drawer" title={f.date(date, 'long')} onClose={onClose}
      subtitle={<span className="row" style={{ marginTop: 6 }}>{day.status ? <RecordBadge status={day.status} /> : <DayBadge state={day.state} />}</span>}
      footer={
        <>
          {mode === 'manager' && record && <Button icon={Flag} onClick={() => actions.toggleFlag(record.id)}>{t(record.flagged ? 'record.unflag' : 'record.flag')}</Button>}
          {(mode === 'manager' || !pending) && !(mode === 'self' && live) && <Button variant="primary" icon={Pencil} onClick={() => setEditing(true)}>{t(mode === 'manager' ? 'record.editTitle' : 'record.requestTitle')}</Button>}
        </>
      }>
      <div className="stack" style={{ gap: 22 }}>
        <div className="row between"><Person name={employee.name} detail={tx(employee.role)} size={42} /><Link className="link" to={`/team/${employee.id}`} onClick={onClose}>{t('record.viewPerson')}</Link></div>
        <DayBar record={record} shifts={day.shifts} now={now} label={f.date(date, 'long')} />
        <div className="figures">
          <Stat size="sm" label={t('myTime.total')} value={f.duration(day.worked)} />
          <Stat size="sm" label={t('myTime.expected')} value={f.duration(day.expected)} />
          <Stat size="sm" label={t('myTime.breakTime')} value={f.duration(day.breakMinutes)} />
          <Stat size="sm" label={t('myTime.balance')} value={f.duration(day.balance, true)} />
        </div>
        {pending && <p className="note-box">{t('record.requestPending')}<br /><span className="muted">“{tx(pending.reason)}”</span></p>}
        {record ? (
          <>
            <section>
              <h3 className="section-title" style={{ marginTop: 0 }}>{t('record.issues')}</h3>
              {issues.length ? (
                <ul className="stack md">{issues.map((i) => <li key={i.kind} className="row"><CircleAlert size={17} strokeWidth={1.75} aria-hidden />{t(`record.${i.kind}`, { n: data.organization.rules.maxDailyHours, time: f.duration(i.minutes ?? 0) })}</li>)}</ul>
              ) : <p className="muted">{t('record.noIssues')}</p>}
            </section>
            <section><h3 className="section-title" style={{ marginTop: 0 }}>{t('record.punches')}</h3><PunchList record={record} live={live} /></section>
            {record.projectId && view.project(record.projectId) && <div><span className="muted">{t('common.project')}</span><p>{tx(view.project(record.projectId)!.name)}</p></div>}
            {record.note && <div><span className="muted">{t('common.notes')}</span><p>{tx(record.note)}</p></div>}
          </>
        ) : <EmptyState title={t('record.noRecord')} />}
      </div>
    </Overlay>
  );
}

interface BreakDraft { start: string; end: string }
const text = (m: number | null | undefined) => (m === null || m === undefined ? '' : clock24(m));

function RecordForm({ record, employeeId, date, mode, onDone, onClose }: { record: TimeRecord | null; employeeId: string; date: DateKey; mode: Props['mode']; onDone: () => void; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { actions, view } = useWorkspace();
  const { toast } = useFeedback();
  const f = useFormat();
  const self = mode === 'self';
  const live = record ? view.recordStatus(record) === 'inProgress' : false;
  const [entry, setEntry] = useState(text(record?.in));
  const [exit, setExit] = useState(text(record?.out));
  const [breaks, setBreaks] = useState<BreakDraft[]>(record?.breaks.map((b) => ({ start: text(b.start), end: text(b.end) })) ?? []);
  const [note, setNote] = useState(self ? '' : tx(record?.note));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const found: Record<string, string> = {};
    const start = parseTime(entry);
    let end = exit.trim() ? parseTime(exit) : null;
    if (start === null) found.entry = t('validation.time');
    if (end === null && (exit.trim() || !live)) found.exit = t('validation.time');
    // Shifts that begin in the evening may finish after midnight.
    const overnight = start !== null && start >= 1080;
    if (start !== null && end !== null && end <= start) { if (overnight) end += 1440; else found.exit = t('validation.timeOrder'); }
    const spans = breaks.map((b) => {
      const fix = (m: number | null) => (m !== null && start !== null && overnight && m < start ? m + 1440 : m);
      return { start: fix(parseTime(b.start)), end: fix(parseTime(b.end)) };
    });
    if (!self) {
      let cursor = start ?? 0;
      spans.forEach((b, i) => {
        const openBreak = live && i === spans.length - 1 && !breaks[i].end.trim();
        if (b.start === null || (b.end === null && !openBreak) || b.start < cursor || (b.end !== null && b.end <= b.start) || (end !== null && (b.end ?? b.start) > end)) found.breaks = t('validation.breakOutside');
        cursor = b.end ?? cursor;
      });
    }
    if (self && note.trim().length < 5) found.note = t('validation.minLength', { n: 5 });
    setErrors(found);
    if (Object.keys(found).length || start === null) return;
    if (self) {
      actions.submitRequest({ kind: 'adjustment', employeeId, date, in: start, out: end ?? undefined, reason: note.trim() });
      toast(t('record.requestSent'), t('record.requestSentBody'));
      onClose();
      return;
    }
    actions.saveRecord({
      ...(record ?? { id: `r_${employeeId}_${date}`, employeeId, date, projectId: null }),
      in: start, out: end, breaks: spans.map((b) => ({ start: b.start!, end: b.end })), flagged: false,
      note: note === tx(record?.note) ? record?.note : note.trim() || undefined,
    });
    toast(t('record.updated'), f.date(date, 'long'));
    onDone();
  };
  return (
    <Overlay variant="drawer" title={t(self ? 'record.requestTitle' : 'record.editTitle')} subtitle={f.date(date, 'long')} onClose={onClose} onSubmit={submit}
      footer={<><Button onClick={onDone}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t(self ? 'record.requestSend' : 'common.save')}</Button></>}>
      <div className="form-grid">
        <Field label={t('myTime.entry')} error={errors.entry}>{(p) => <TimeField {...p} value={entry} onChange={setEntry} />}</Field>
        <Field label={t('myTime.exit')} error={errors.exit} optional={live}>{(p) => <TimeField {...p} value={exit} onChange={setExit} />}</Field>
        {!self && (
          <div className={`field is-span${errors.breaks ? ' has-error' : ''}`}>
            <span className="field-label">{t('myTime.breakTime')}</span>
            {breaks.map((b, i) => (
              <div className="row" key={i}>
                <TimeField aria-label={t('record.breakStart')} value={b.start} onChange={(v) => setBreaks(breaks.map((x, n) => (n === i ? { ...x, start: v } : x)))} />
                <span className="muted">–</span>
                <TimeField aria-label={t('record.breakEnd')} value={b.end} onChange={(v) => setBreaks(breaks.map((x, n) => (n === i ? { ...x, end: v } : x)))} />
                <IconButton icon={X} size="sm" label={t('record.removeBreak')} onClick={() => setBreaks(breaks.filter((_, n) => n !== i))} />
              </div>
            ))}
            {errors.breaks && <span className="field-note" role="alert">{errors.breaks}</span>}
            <div><Button size="sm" icon={Plus} onClick={() => setBreaks([...breaks, { start: '', end: '' }])}>{t('record.addBreak')}</Button></div>
          </div>
        )}
        <Field span label={t(self ? 'common.reason' : 'common.notes')} optional={!self} error={errors.note} hint={self ? undefined : t('record.editHint')}>
          {(p) => <Textarea {...p} value={note} placeholder={self ? t('record.reasonPlaceholder') : undefined} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      </div>
    </Overlay>
  );
}
