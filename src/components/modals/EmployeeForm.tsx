import { useState } from 'react';
import type { Contract, Employee } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { descendants } from '@/services/insights';
import { clock24, parseTime } from '@/utils/date';
import { uid } from '@/utils/misc';
import { DateField, Field, Input, Select, TimeField, WeekdayPicker } from '../forms/fields';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function EmployeeForm({ employee, onClose }: { employee?: Employee; onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const org = data.organization;
  const [form, setForm] = useState({
    name: employee?.name ?? '', email: employee?.email ?? '', phone: employee?.phone ?? '', role: tx(employee?.role),
    departmentId: employee?.departmentId ?? '', managerId: employee ? employee.managerId ?? '' : data.currentUserId,
    location: employee?.location ?? '', birthDate: employee?.birthDate ?? '', hireDate: employee?.hireDate ?? view.today,
    contract: employee?.contract ?? ('fullTime' as Contract), start: clock24(employee?.start ?? org.start), end: clock24(employee?.end ?? org.end),
    workDays: employee?.workDays ?? org.workDays,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => {
    setForm((c) => ({ ...c, [key]: value }));
    setErrors(({ [key as string]: _, ...rest }) => rest);
  };
  const blocked = employee ? descendants(data.employees, employee.id) : new Set<string>();

  const submit = () => {
    const found: Record<string, string> = {};
    if (form.name.trim().length < 3) found.name = t('validation.minLength', { n: 3 });
    if (!EMAIL.test(form.email.trim())) found.email = t('validation.email');
    else if (data.employees.some((e) => e.id !== employee?.id && e.email.toLowerCase() === form.email.trim().toLowerCase())) found.email = t('validation.emailTaken');
    if (!form.role.trim()) found.role = t('validation.required');
    if (!form.departmentId) found.departmentId = t('validation.required');
    if (form.birthDate && form.birthDate >= view.today) found.birthDate = t('validation.future');
    const start = parseTime(form.start);
    const end = parseTime(form.end);
    if (start === null) found.start = t('validation.time');
    if (end === null) found.end = t('validation.time');
    if (start !== null && end !== null && end <= start) found.end = t('validation.timeOrder');
    if (!form.workDays.length) found.workDays = t('validation.workDays');
    setErrors(found);
    if (Object.keys(found).length) { toast(t('validation.fix'), undefined, 'error'); return; }
    actions.saveEmployee({
      ...(employee ?? { id: uid('e'), addedOn: view.today }),
      name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), location: form.location.trim(),
      // Seeded roles are translated; keep them that way unless the text really changed.
      role: employee && tx(employee.role) === form.role.trim() ? employee.role : form.role.trim(),
      departmentId: form.departmentId, managerId: form.managerId || null, birthDate: form.birthDate, hireDate: form.hireDate,
      contract: form.contract, start: start!, end: end!, workDays: form.workDays,
    });
    if (employee) toast(t('common.saved'), form.name.trim());
    else toast(t('team.added', { name: form.name.trim() }), t('team.addedBody'));
    onClose();
  };
  return (
    <Overlay size="lg" title={t(employee ? 'team.editTitle' : 'team.add')} subtitle={employee?.name} onClose={onClose} onSubmit={submit}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t(employee ? 'common.save' : 'team.add')}</Button></>}>
      <div className="form-grid">
        <Field label={t('team.name')} error={errors.name}>{(p) => <Input {...p} value={form.name} onChange={(e) => set('name')(e.target.value)} />}</Field>
        <Field label={t('team.email')} error={errors.email}>{(p) => <Input {...p} type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} />}</Field>
        <Field label={t('team.role')} error={errors.role}>{(p) => <Input {...p} value={form.role} onChange={(e) => set('role')(e.target.value)} />}</Field>
        <Field label={t('common.department')} error={errors.departmentId}>{(p) => <Select {...p} value={form.departmentId} placeholder={t('common.department')} onChange={set('departmentId')} options={data.departments.map((d) => ({ value: d.id, label: tx(d.name) }))} />}</Field>
        <Field label={t('team.manager')}>{(p) => <Select {...p} value={form.managerId} onChange={set('managerId')} options={[{ value: '', label: t('common.noManager') }, ...data.employees.filter((e) => e.id !== employee?.id && !blocked.has(e.id)).map((e) => ({ value: e.id, label: e.name }))]} />}</Field>
        <Field label={t('team.contract')}>{(p) => <Select {...p} value={form.contract} onChange={(v) => set('contract')(v as Contract)} options={(['fullTime', 'partTime', 'contractor'] as const).map((c) => ({ value: c, label: t(`contract.${c}`) }))} />}</Field>
        <Field label={t('team.phone')} optional>{(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} />}</Field>
        <Field label={t('team.location')} optional>{(p) => <Input {...p} value={form.location} onChange={(e) => set('location')(e.target.value)} />}</Field>
        <Field label={t('team.birthDate')} optional error={errors.birthDate}>{(p) => <DateField {...p} value={form.birthDate} max={view.today} clearable placeholder={t('team.selectDate')} onChange={set('birthDate')} />}</Field>
        <Field label={t('team.hireDate')}>{(p) => <DateField {...p} value={form.hireDate} onChange={set('hireDate')} />}</Field>
        <Field label={t('team.start')} error={errors.start}>{(p) => <TimeField {...p} value={form.start} onChange={set('start')} />}</Field>
        <Field label={t('team.end')} error={errors.end}>{(p) => <TimeField {...p} value={form.end} onChange={set('end')} />}</Field>
        <div className={`field is-span${errors.workDays ? ' has-error' : ''}`}>
          <span className="field-label">{t('team.workDays')}</span>
          <WeekdayPicker label={t('team.workDays')} value={form.workDays} onChange={set('workDays')} />
          {errors.workDays && <span className="field-note" role="alert">{errors.workDays}</span>}
        </div>
      </div>
    </Overlay>
  );
}
