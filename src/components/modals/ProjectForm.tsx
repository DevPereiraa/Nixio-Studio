import { useState } from 'react';
import type { Project, ProjectStatus } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { shiftKey } from '@/utils/date';
import { normalize, uid } from '@/utils/misc';
import { DateField, Field, Input, PeoplePicker, Select, Textarea } from '../forms/fields';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

export const PROJECT_STATUSES: ProjectStatus[] = ['planning', 'active', 'onHold', 'completed'];

export function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const [form, setForm] = useState({
    name: tx(project?.name), description: tx(project?.description), leadId: project?.leadId ?? data.currentUserId, memberIds: project?.memberIds ?? [],
    startDate: project?.startDate ?? view.today, dueDate: project?.dueDate ?? shiftKey(view.today, 60), status: project?.status ?? ('planning' as ProjectStatus), planned: String(project?.plannedHours ?? ''),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => { setForm((c) => ({ ...c, [key]: value })); setErrors(({ [key as string]: _, ...rest }) => rest); };
  const people = data.employees.map((e) => ({ value: e.id, label: e.name }));

  const submit = () => {
    const found: Record<string, string> = {};
    const planned = Number(form.planned);
    if (form.name.trim().length < 3) found.name = t('validation.minLength', { n: 3 });
    else if (data.projects.some((p) => p.id !== project?.id && normalize(tx(p.name)) === normalize(form.name))) found.name = t('validation.nameTaken');
    if (!form.description.trim()) found.description = t('validation.required');
    if (form.dueDate <= form.startDate) found.dueDate = t('validation.dateOrder');
    if (!Number.isInteger(planned) || planned < 1 || planned > 100000) found.planned = t('validation.number', { min: 1, max: '100000' });
    if (!form.memberIds.length) found.memberIds = t('projects.noMembers');
    setErrors(found);
    if (Object.keys(found).length) return;
    const keep = (text: string, original: Project['name'] | undefined) => (original && tx(original) === text ? original : text);
    actions.saveProject({
      ...(project ?? { id: uid('p'), carriedHours: 0, code: normalize(form.name).replace(/[^a-z]/g, '').slice(0, 3).toUpperCase() || 'PRJ' }),
      name: keep(form.name.trim(), project?.name), description: keep(form.description.trim(), project?.description), leadId: form.leadId, memberIds: form.memberIds,
      startDate: form.startDate, dueDate: form.dueDate, status: form.status, plannedHours: planned,
    });
    toast(t(project ? 'common.saved' : 'projects.created'), form.name.trim());
    onClose();
  };
  return (
    <Overlay size="lg" title={t(project ? 'projects.editTitle' : 'projects.add')} onClose={onClose} onSubmit={submit} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t(project ? 'common.save' : 'common.create')}</Button></>}>
      <div className="form-grid">
        <Field span label={t('projects.name')} error={errors.name}>{(p) => <Input {...p} value={form.name} onChange={(e) => set('name', e.target.value)} />}</Field>
        <Field span label={t('projects.descriptionLabel')} error={errors.description}>{(p) => <Textarea {...p} value={form.description} onChange={(e) => set('description', e.target.value)} />}</Field>
        <Field label={t('projects.lead')}>{(p) => <Select {...p} value={form.leadId} onChange={(v) => set('leadId', v)} options={people} />}</Field>
        <Field label={t('common.status')}>{(p) => <Select {...p} value={form.status} onChange={(v) => set('status', v as ProjectStatus)} options={PROJECT_STATUSES.map((s) => ({ value: s, label: t(`projectStatus.${s}`) }))} />}</Field>
        <Field label={t('projects.start')}>{(p) => <DateField {...p} value={form.startDate} onChange={(v) => set('startDate', v)} />}</Field>
        <Field label={t('projects.due')} error={errors.dueDate}>{(p) => <DateField {...p} value={form.dueDate} onChange={(v) => set('dueDate', v)} />}</Field>
        <Field span label={t('projects.planned')} error={errors.planned}>{(p) => <Input {...p} inputMode="numeric" value={form.planned} onChange={(e) => set('planned', e.target.value.replace(/\D/g, ''))} />}</Field>
        <div className={`field is-span${errors.memberIds ? ' has-error' : ''}`}>
          <span className="field-label">{t('projects.members')} ({form.memberIds.length})</span>
          <PeoplePicker label={t('projects.members')} value={form.memberIds} onChange={(v) => set('memberIds', v)} options={people} />
          {errors.memberIds && <span className="field-note" role="alert">{errors.memberIds}</span>}
        </div>
      </div>
    </Overlay>
  );
}
