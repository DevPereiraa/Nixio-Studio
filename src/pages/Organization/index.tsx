import { useRef, useState, type ChangeEvent } from 'react';
import { ImageUp, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Department, Organization as Org } from '@/types';
import { Card, Stat, StatStrip } from '@/components/cards/Card';
import { Field, Input, TimeField, Toggle, WeekdayPicker } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { DepartmentForm, RemoveDepartment } from '@/components/modals/DepartmentForm';
import { LogoMark } from '@/components/navigation/Logo';
import { AvatarStack, Person } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { clock24, parseTime } from '@/utils/date';

const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

export default function Organization() {
  const { t, tx } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const [editing, setEditing] = useState<{ department?: Department } | null>(null);
  const [removing, setRemoving] = useState<Department | null>(null);
  const org = data.organization;
  const managers = data.employees.filter((e) => data.employees.some((x) => x.managerId === e.id));
  const weekly = view.plannedMinutes([{ id: '', start: org.start, end: org.end }]) * org.workDays.length;
  return (
    <>
      <PageHeader title={t('nav.organization')} description={t('organization.description')} />
      <StatStrip>
        <Stat label={t('common.employees')} value={data.employees.length} />
        <Stat label={t('organization.departments')} value={data.departments.length} />
        <Stat label={t('organization.managers')} value={managers.length} />
        <Stat label={t('organization.hours')} value={`${f.time(org.start)} – ${f.time(org.end)}`} />
        <Stat label={t('organization.weeklyHours')} value={f.duration(weekly)} />
      </StatStrip>
      <div className="split">
        <div className="stack lg">
          <CompanyCard org={org} />
          <Card title={t('organization.departments')} action={<Button size="sm" icon={Plus} onClick={() => setEditing({})}>{t('organization.addDepartment')}</Button>}>
            <ul className="list">
              {data.departments.map((d) => {
                const people = data.employees.filter((e) => e.departmentId === d.id);
                return (
                  <li key={d.id} className="list-row department">
                    <div className="stack grow" style={{ gap: 2 }}>
                      <span className="person-name">{tx(d.name)}</span>
                      <span className="person-detail">{tx(d.description)}</span>
                      <span className="person-detail">{view.employee(d.leadId)?.name ?? t('organization.noLead')} · {t('common.people', { n: people.length })}</span>
                    </div>
                    {people.length > 0 && <span className="hide-sm"><AvatarStack people={people} size={32} /></span>}
                    <span className="row" style={{ gap: 2 }}>
                      <IconButton icon={Pencil} size="sm" label={t('common.edit')} onClick={() => setEditing({ department: d })} />
                      <IconButton icon={Trash2} size="sm" label={data.departments.length > 1 ? t('common.remove') : t('organization.lastOne')} disabled={data.departments.length < 2} onClick={() => setRemoving(d)} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
        <div className="stack lg">
          <RulesCard org={org} />
          <Card title={t('organization.managers')}><ul className="list">{managers.map((m) => <li key={m.id} className="list-row"><span className="grow"><Person name={m.name} detail={tx(m.role)} /></span><span className="muted num">{t('common.people', { n: data.employees.filter((e) => e.managerId === m.id).length })}</span></li>)}</ul></Card>
        </div>
      </div>
      {editing && <DepartmentForm department={editing.department} onClose={() => setEditing(null)} />}
      {removing && <RemoveDepartment department={removing} onClose={() => setRemoving(null)} />}
    </>
  );
}

function CompanyCard({ org }: { org: Org }) {
  const { t, tx } = usePreferences();
  const { actions } = useWorkspace();
  const { toast } = useFeedback();
  const file = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Partial<Record<'name' | 'legalName' | 'industry' | 'website' | 'address', string>>>({});
  const [error, setError] = useState('');
  const value = (key: keyof typeof draft) => draft[key] ?? tx(org[key]);
  const change = (key: keyof typeof draft) => (e: ChangeEvent<HTMLInputElement>) => { setDraft({ ...draft, [key]: e.target.value }); setError(''); };
  const save = () => {
    if (value('name').trim().length < 2) { setError(t('validation.minLength', { n: 2 })); return; }
    // Only edited fields are stored, so untouched translated text keeps following the language.
    actions.saveOrganization(Object.fromEntries(Object.entries(draft).filter(([k, v]) => v !== tx(org[k as keyof typeof draft])).map(([k, v]) => [k, v.trim()])));
    setDraft({});
    toast(t('common.saved'), value('name').trim());
  };
  const upload = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    if (!LOGO_TYPES.includes(picked.type) || picked.size > 300 * 1024) { toast(t('organization.logoError'), t('organization.logoHint'), 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => { actions.saveOrganization({ logo: String(reader.result) }); toast(t('organization.logoSaved')); };
    reader.onerror = () => toast(t('organization.logoError'), t('organization.logoHint'), 'error');
    reader.readAsDataURL(picked);
  };
  return (
    <Card title={t('organization.company')}>
      <div className="row wrap org-logo">
        <span className="org-logo-box">{org.logo ? <img src={org.logo} alt={org.name} /> : <LogoMark size={32} />}</span>
        <div className="stack grow"><span className="person-name">{t('organization.logo')}</span><span className="person-detail">{t('organization.logoHint')}</span></div>
        <span className="row">
          {org.logo && <Button size="sm" variant="ghost" onClick={() => actions.saveOrganization({ logo: null })}>{t('common.remove')}</Button>}
          <Button size="sm" icon={ImageUp} onClick={() => file.current?.click()}>{t(org.logo ? 'organization.replace' : 'organization.upload')}</Button>
        </span>
        <input ref={file} type="file" accept={LOGO_TYPES.join(',')} hidden onChange={upload} aria-label={t('organization.upload')} />
      </div>
      <form className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label={t('organization.name')} error={error}>{(p) => <Input {...p} value={value('name')} onChange={change('name')} />}</Field>
        <Field label={t('organization.legalName')}>{(p) => <Input {...p} value={value('legalName')} onChange={change('legalName')} />}</Field>
        <Field label={t('organization.industry')}>{(p) => <Input {...p} value={value('industry')} onChange={change('industry')} />}</Field>
        <Field label={t('organization.website')}>{(p) => <Input {...p} value={value('website')} onChange={change('website')} />}</Field>
        <Field span label={t('organization.address')}>{(p) => <Input {...p} value={value('address')} onChange={change('address')} />}</Field>
        <div className="is-span form-actions"><Button type="submit" variant="primary" disabled={!Object.keys(draft).length}>{t('common.save')}</Button></div>
      </form>
    </Card>
  );
}

type NumberRule = 'breakMinutes' | 'toleranceMinutes' | 'maxDailyHours' | 'minRestHours';
const LIMITS: Record<NumberRule, [number, number]> = { breakMinutes: [0, 180], toleranceMinutes: [0, 60], maxDailyHours: [4, 16], minRestHours: [6, 24] };
const LABELS = { breakMinutes: 'organization.breakMinutes', toleranceMinutes: 'organization.tolerance', maxDailyHours: 'organization.maxDaily', minRestHours: 'organization.minRest' } as const;

function RulesCard({ org }: { org: Org }) {
  const { t } = usePreferences();
  const { actions } = useWorkspace();
  const { toast } = useFeedback();
  const [start, setStart] = useState(clock24(org.start));
  const [end, setEnd] = useState(clock24(org.end));
  const [workDays, setWorkDays] = useState(org.workDays);
  const [rules, setRules] = useState<Record<NumberRule, string>>({ breakMinutes: String(org.rules.breakMinutes), toleranceMinutes: String(org.rules.toleranceMinutes), maxDailyHours: String(org.rules.maxDailyHours), minRestHours: String(org.rules.minRestHours) });
  const [overtimeApproval, setOvertimeApproval] = useState(org.rules.overtimeApproval);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const found: Record<string, string> = {};
    const from = parseTime(start);
    const to = parseTime(end);
    if (from === null) found.start = t('validation.time');
    if (to === null) found.end = t('validation.time');
    else if (from !== null && to <= from) found.end = t('validation.timeOrder');
    if (!workDays.length) found.workDays = t('validation.workDays');
    for (const key of Object.keys(LIMITS) as NumberRule[]) {
      const [min, max] = LIMITS[key];
      const n = Number(rules[key]);
      if (!rules[key] || n < min || n > max) found[key] = t('validation.number', { min, max });
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    actions.saveOrganization({ start: from!, end: to!, workDays, rules: { breakMinutes: Number(rules.breakMinutes), toleranceMinutes: Number(rules.toleranceMinutes), maxDailyHours: Number(rules.maxDailyHours), minRestHours: Number(rules.minRestHours), overtimeApproval } });
    toast(t('common.saved'), t('organization.rules'));
  };
  return (
    <Card title={t('organization.rules')} subtitle={t('organization.rulesSub')}>
      <form className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="is-span"><span className="person-name">{t('organization.hours')}</span><p className="person-detail">{t('organization.hoursSub')}</p></div>
        <Field label={t('team.start')} error={errors.start}>{(p) => <TimeField {...p} value={start} onChange={setStart} />}</Field>
        <Field label={t('team.end')} error={errors.end}>{(p) => <TimeField {...p} value={end} onChange={setEnd} />}</Field>
        <div className={`field is-span${errors.workDays ? ' has-error' : ''}`}><WeekdayPicker label={t('team.workDays')} value={workDays} onChange={setWorkDays} />{errors.workDays && <span className="field-note" role="alert">{errors.workDays}</span>}</div>
        {(Object.keys(LIMITS) as NumberRule[]).map((key) => <Field key={key} label={t(LABELS[key])} error={errors[key]}>{(p) => <Input {...p} inputMode="numeric" value={rules[key]} onChange={(e) => setRules({ ...rules, [key]: e.target.value.replace(/\D/g, '') })} />}</Field>)}
        <div className="is-span"><Toggle checked={overtimeApproval} onChange={setOvertimeApproval} label={t('organization.overtimeApproval')} hint={t('organization.overtimeApprovalHint')} /></div>
        <div className="is-span form-actions"><Button type="submit" variant="primary">{t('common.save')}</Button></div>
      </form>
    </Card>
  );
}
