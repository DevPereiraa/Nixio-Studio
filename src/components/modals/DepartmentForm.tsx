import { useState } from 'react';
import type { Department } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { normalize, uid } from '@/utils/misc';
import { Field, Input, Select, Textarea } from '../forms/fields';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

export function DepartmentForm({ department, onClose }: { department?: Department; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data, actions } = useWorkspace();
  const { toast } = useFeedback();
  const [name, setName] = useState(tx(department?.name));
  const [description, setDescription] = useState(tx(department?.description));
  const [leadId, setLeadId] = useState(department?.leadId ?? '');
  const [error, setError] = useState('');
  const submit = () => {
    if (name.trim().length < 2) { setError(t('validation.minLength', { n: 2 })); return; }
    if (data.departments.some((d) => d.id !== department?.id && normalize(tx(d.name)) === normalize(name))) { setError(t('validation.nameTaken')); return; }
    actions.saveDepartment({
      id: department?.id ?? uid('d'), leadId: leadId || null,
      name: department && tx(department.name) === name.trim() ? department.name : name.trim(),
      description: department && tx(department.description) === description.trim() ? department.description : description.trim(),
    });
    toast(t('organization.departmentSaved'), name.trim());
    onClose();
  };
  return (
    <Overlay title={t(department ? 'organization.editDepartment' : 'organization.addDepartment')} onClose={onClose} onSubmit={submit} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t(department ? 'common.save' : 'common.create')}</Button></>}>
      <div className="form-grid">
        <Field span label={t('organization.departmentName')} error={error}>{(p) => <Input {...p} value={name} onChange={(e) => { setName(e.target.value); setError(''); }} />}</Field>
        <Field span label={t('organization.lead')}>{(p) => <Select {...p} value={leadId} onChange={setLeadId} options={[{ value: '', label: t('organization.noLead') }, ...data.employees.map((e) => ({ value: e.id, label: e.name }))]} />}</Field>
        <Field span optional label={t('organization.departmentDescription')}>{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      </div>
    </Overlay>
  );
}

/** Removal never leaves people without a department. */
export function RemoveDepartment({ department, onClose }: { department: Department; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data, actions } = useWorkspace();
  const { toast } = useFeedback();
  const [moveTo, setMoveTo] = useState('');
  const [error, setError] = useState('');
  const count = data.employees.filter((e) => e.departmentId === department.id).length;
  const submit = () => {
    if (count && !moveTo) { setError(t('validation.required')); return; }
    actions.removeDepartment(department.id, moveTo || null);
    toast(t('organization.removed'), tx(department.name), 'info');
    onClose();
  };
  return (
    <Overlay size="sm" title={t('organization.removeTitle', { name: tx(department.name) })} onClose={onClose} onSubmit={submit} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t('common.remove')}</Button></>}>
      <p className="muted" style={{ marginBottom: count ? 18 : 0 }}>{count ? t('organization.removeMove', { n: count }) : t('organization.removeEmpty')}</p>
      {count > 0 && <Field label={t('organization.moveTo')} error={error}>{(p) => <Select {...p} value={moveTo} placeholder={t('common.department')} onChange={(v) => { setMoveTo(v); setError(''); }} options={data.departments.filter((d) => d.id !== department.id).map((d) => ({ value: d.id, label: tx(d.name) }))} />}</Field>}
    </Overlay>
  );
}
