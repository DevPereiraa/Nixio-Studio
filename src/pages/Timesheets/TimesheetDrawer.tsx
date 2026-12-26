import { useState } from 'react';
import { Check, RotateCcw, TriangleAlert } from 'lucide-react';
import type { DateKey } from '@/types';
import { Stat } from '@/components/cards/Card';
import { RecordDrawer } from '@/components/modals/RecordDrawer';
import { RejectDialog } from '@/components/modals/RejectDialog';
import { Person } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Overlay } from '@/components/ui/Overlay';
import { DayBadge, DecisionBadge, RecordBadge } from '@/components/ui/StatusBadge';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { shiftKey } from '@/utils/date';

/** One person's week: totals, daily records and the approval decision. */
export function TimesheetDrawer({ employeeId, week, onClose }: { employeeId: string; week: DateKey; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { view, data, actions } = useWorkspace();
  const { toast } = useFeedback();
  const f = useFormat();
  const [rejecting, setRejecting] = useState(false);
  const [day, setDay] = useState<DateKey | null>(null);
  const employee = view.employee(employeeId);
  if (!employee) return null;
  const entries = view.week(employee, week);
  const totals = view.totals(entries);
  const status = view.timesheetStatus(employeeId, week);
  const decision = data.timesheets[`${employeeId}|${week}`];
  const item = [{ employeeId, weekStart: week }];
  const period = f.range(week, shiftKey(week, 6));
  return (
    <>
      <Overlay variant="drawer" title={period} onClose={onClose} subtitle={<span className="row" style={{ marginTop: 6 }}><DecisionBadge status={status} /></span>}
        footer={status === 'pending' ? (
          <><Button onClick={() => setRejecting(true)}>{t('common.reject')}</Button><Button variant="primary" icon={Check} disabled={totals.incomplete > 0} onClick={() => { actions.decideTimesheets(item, 'approved'); toast(t('timesheets.approved'), `${employee.name}, ${period}`); onClose(); }}>{t('common.approve')}</Button></>
        ) : status !== 'open' ? <Button icon={RotateCcw} onClick={() => { actions.decideTimesheets(item, 'pending'); toast(t('timesheets.reopened'), employee.name, 'info'); }}>{t('timesheets.reopen')}</Button> : undefined}>
        <div className="stack" style={{ gap: 22 }}>
          <Person name={employee.name} detail={tx(employee.role)} size={42} />
          <div className="figures is-3">
            {(['worked', 'expected', 'regular', 'overtime', 'deficit', 'absence'] as const).map((k) => <Stat key={k} size="sm" label={t(k === 'worked' ? 'timesheets.total' : `timesheets.${k}`)} value={f.duration(totals[k])} />)}
          </div>
          {status === 'open' && <p className="note-box">{t('timesheets.openNotice')}</p>}
          {totals.incomplete > 0 && <p className="note-box row"><TriangleAlert size={17} strokeWidth={1.75} aria-hidden />{t('timesheets.incompleteNotice', { n: totals.incomplete })}</p>}
          {decision?.decidedAt && <div className="note-box"><span className="muted">{t('timesheets.decidedOn', { date: f.dateTime(decision.decidedAt) })}</span>{decision.note && <p style={{ marginTop: 4 }}>{tx(decision.note)}</p>}</div>}
          <section>
            <h3 className="section-title" style={{ margin: '0 0 4px' }}>{t('timesheets.days')}</h3>
            <ul className="list">
              {entries.map((d) => (
                <li key={d.date}>
                  <button type="button" className="list-row sheet-day" disabled={!d.record && d.state !== 'absent'} onClick={() => setDay(d.date)}>
                    <span className="stack grow" style={{ gap: 0 }}><span className="person-name">{f.date(d.date, 'weekdayDay')}</span><span className="person-detail num">{d.record ? `${f.time(d.record.in)} – ${f.time(d.record.out)}` : '—'}</span></span>
                    <span className="num">{d.record ? f.duration(d.worked) : ''}</span>
                    {d.status ? <RecordBadge status={d.status} /> : <DayBadge state={d.state} />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Overlay>
      {day && <RecordDrawer mode="manager" employeeId={employeeId} date={day} onClose={() => setDay(null)} />}
      {rejecting && <RejectDialog subject={`${employee.name}, ${period}`} onClose={() => setRejecting(false)} onReject={(note) => { actions.decideTimesheets(item, 'rejected', note); toast(t('timesheets.rejected'), employee.name, 'info'); }} />}
    </>
  );
}
