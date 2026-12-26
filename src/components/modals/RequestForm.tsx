import { useState } from 'react';
import type { LeaveKind } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { parseTime, shiftKey } from '@/utils/date';
import { DateField, Field, Select, Textarea, TimeField } from '../forms/fields';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

/** Overtime or leave request made by the signed-in person. */
export function RequestForm({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const tomorrow = shiftKey(view.today, 1);
  const [kind, setKind] = useState<'overtime' | 'leave'>('leave');
  const [leaveKind, setLeaveKind] = useState<LeaveKind>('vacation');
  const [from, setFrom] = useState(tomorrow);
  const [to, setTo] = useState(tomorrow);
  const [extra, setExtra] = useState('01:00');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const found: Record<string, string> = {};
    const minutes = parseTime(extra);
    if (kind === 'leave' && to < from) found.to = t('validation.dateOrder');
    if (kind === 'overtime' && (minutes === null || minutes < 15 || minutes > 240)) found.extra = t('myTime.overtimeError');
    if (reason.trim().length < 5) found.reason = t('validation.minLength', { n: 5 });
    setErrors(found);
    if (Object.keys(found).length) return;
    const base = { employeeId: view.me.id, reason: reason.trim() };
    if (kind === 'leave') actions.submitRequest({ ...base, kind, leaveKind, from, to });
    else actions.submitRequest({ ...base, kind, date: from, minutes: minutes! });
    toast(t('record.requestSent'), t(kind === 'overtime' && !data.organization.rules.overtimeApproval ? 'myTime.autoApproved' : 'record.requestSentBody'));
    onClose();
  };
  return (
    <Overlay title={t('myTime.newRequest')} onClose={onClose} onSubmit={submit} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t('record.requestSend')}</Button></>}>
      <div className="form-grid">
        <Field label={t('myTime.requestType')} span={kind === 'overtime'}>{(p) => <Select {...p} value={kind} onChange={(v) => setKind(v as typeof kind)} options={(['leave', 'overtime'] as const).map((k) => ({ value: k, label: t(`requestKind.${k}`) }))} />}</Field>
        {kind === 'leave' && <Field label={t('myTime.leaveType')}>{(p) => <Select {...p} value={leaveKind} onChange={(v) => setLeaveKind(v as LeaveKind)} options={(['vacation', 'sick', 'personal'] as const).map((k) => ({ value: k, label: t(`leaveKind.${k}`) }))} />}</Field>}
        <Field label={t(kind === 'leave' ? 'common.from' : 'common.date')}>{(p) => <DateField {...p} value={from} min={view.today} onChange={(v) => { setFrom(v); if (to < v) setTo(v); }} />}</Field>
        {kind === 'leave' ? <Field label={t('common.to')} error={errors.to}>{(p) => <DateField {...p} value={to} min={from} onChange={setTo} />}</Field>
          : <Field label={t('myTime.overtimeMinutes')} error={errors.extra}>{(p) => <TimeField {...p} value={extra} onChange={setExtra} />}</Field>}
        <Field span label={t('common.reason')} error={errors.reason}>{(p) => <Textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
      </div>
    </Overlay>
  );
}
