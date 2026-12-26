import { useState } from 'react';
import type { Project } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { DateField, Field, Input, Select, Textarea } from '../forms/fields';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

export function LogTimeForm({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const f = useFormat();
  const [employeeId, setEmployeeId] = useState(data.currentUserId);
  const [date, setDate] = useState(view.today);
  const [hours, setHours] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const found: Record<string, string> = {};
    const value = Number(hours.replace(',', '.'));
    if (!hours || !(value >= 0.25 && value <= 24)) found.hours = t('validation.number', { min: f.number(0.25, 2), max: 24 });
    if (!note.trim()) found.note = t('validation.required');
    setErrors(found);
    if (Object.keys(found).length) return;
    const minutes = Math.round(value * 60);
    actions.logProjectTime({ projectId: project.id, employeeId, date, minutes, note: note.trim() });
    toast(t('projects.entrySaved'), `${tx(project.name)}: ${f.duration(minutes)}`);
    onClose();
  };
  return (
    <Overlay title={t('projects.logTime')} subtitle={tx(project.name)} onClose={onClose} onSubmit={submit} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t('projects.logTime')}</Button></>}>
      <div className="form-grid">
        <Field span label={t('common.employee')}>{(p) => <Select {...p} value={employeeId} onChange={setEmployeeId} options={data.employees.map((e) => ({ value: e.id, label: e.name }))} />}</Field>
        <Field label={t('common.date')}>{(p) => <DateField {...p} value={date} max={view.today} onChange={setDate} />}</Field>
        <Field label={t('projects.duration')} error={errors.hours}>{(p) => <Input {...p} inputMode="decimal" placeholder={f.number(1.5, 1)} value={hours} onChange={(e) => setHours(e.target.value)} />}</Field>
        <Field span label={t('projects.what')} error={errors.note}>{(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      </div>
    </Overlay>
  );
}
