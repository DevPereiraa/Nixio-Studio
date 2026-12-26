import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { NotificationType, Preferences } from '@/types';
import { Field, Input, Select, Textarea, TimeField, Toggle, WeekdayPicker } from '@/components/forms/fields';
import { routes } from '@/components/navigation/routes';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { LANGS } from '@/i18n';
import { clock24, parseTime } from '@/utils/date';

export function ProfileSection() {
  const { t, tx } = usePreferences();
  const { view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const me = view.me;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const value = (key: 'name' | 'role' | 'phone' | 'location' | 'bio') => draft[key] ?? tx(me[key]);
  const change = (key: string) => (e: { target: { value: string } }) => { setDraft({ ...draft, [key]: e.target.value }); setError(''); };
  const submit = () => {
    if (value('name').trim().length < 3) { setError(t('validation.minLength', { n: 3 })); return; }
    const changed = Object.fromEntries(Object.entries(draft).filter(([k, v]) => v !== tx(me[k as 'bio'])).map(([k, v]) => [k, v.trim()]));
    actions.saveEmployee({ ...me, ...changed });
    setDraft({});
    toast(t('common.saved'), t('settings.profile'));
  };
  return (
    <form className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="is-span row" style={{ gap: 16 }}><Avatar name={value('name') || '?'} size={68} /><div className="stack" style={{ gap: 0 }}><span className="person-name">{value('name')}</span><span className="person-detail">{tx(view.department(me.departmentId)?.name)}</span></div></div>
      <Field label={t('team.name')} error={error}>{(p) => <Input {...p} value={value('name')} onChange={change('name')} />}</Field>
      <Field label={t('team.role')}>{(p) => <Input {...p} value={value('role')} onChange={change('role')} />}</Field>
      <Field label={t('team.phone')}>{(p) => <Input {...p} type="tel" value={value('phone')} onChange={change('phone')} />}</Field>
      <Field label={t('team.location')}>{(p) => <Input {...p} value={value('location')} onChange={change('location')} />}</Field>
      <Field span optional label={t('settings.bio')}>{(p) => <Textarea {...p} value={value('bio')} onChange={change('bio')} />}</Field>
      <div className="is-span form-actions"><Button type="submit" variant="primary" disabled={!Object.keys(draft).length}>{t('common.save')}</Button></div>
    </form>
  );
}

export function AccountSection() {
  const { t, prefs, update } = usePreferences();
  const { view, data, actions } = useWorkspace();
  const { toast } = useFeedback();
  const [email, setEmail] = useState(view.me.email);
  const [account, setAccount] = useState(prefs.account);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const found: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) found.email = t('validation.email');
    else if (data.employees.some((e) => e.id !== view.me.id && e.email.toLowerCase() === email.trim().toLowerCase())) found.email = t('validation.emailTaken');
    if (!/^[\w.-]{3,}$/.test(account.username)) found.username = t('settings.usernameError');
    setErrors(found);
    if (Object.keys(found).length) return;
    actions.saveEmployee({ ...view.me, email: email.trim() });
    update({ account });
    toast(t('common.saved'), t('settings.account'));
  };
  return (
    <form className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Field label={t('team.email')} error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
      <Field label={t('settings.username')} error={errors.username}>{(p) => <Input {...p} value={account.username} onChange={(e) => setAccount({ ...account, username: e.target.value })} />}</Field>
      <Field span label={t('settings.sessionTimeout')}>{(p) => <Select {...p} value={account.sessionTimeout} onChange={(sessionTimeout) => setAccount({ ...account, sessionTimeout })} options={[{ value: '1h', label: t('settings.timeout1h') }, { value: '8h', label: t('settings.timeout8h') }, { value: 'never', label: t('settings.timeoutNever') }]} />}</Field>
      <div className="is-span"><Toggle checked={account.twoFactor} onChange={(twoFactor) => setAccount({ ...account, twoFactor })} label={t('settings.twoFactor')} hint={t('settings.twoFactorHint')} /></div>
      <p className="note-box is-span muted">{t('settings.accountNote')}</p>
      <div className="is-span form-actions"><Button type="submit" variant="primary">{t('common.save')}</Button></div>
    </form>
  );
}

export function NotificationsSection() {
  const { t, prefs, update } = usePreferences();
  const items: [NotificationType, Parameters<typeof t>[0], Parameters<typeof t>[0]][] = [
    ['approvals', 'settings.nApprovals', 'settings.nApprovalsHint'], ['attendance', 'settings.nAttendance', 'settings.nAttendanceHint'],
    ['schedule', 'settings.nSchedule', 'settings.nScheduleHint'], ['projects', 'settings.nProjects', 'settings.nProjectsHint'],
  ];
  return <div>{items.map(([key, label, hint]) => <Toggle key={key} label={t(label)} hint={t(hint)} checked={prefs.notifications[key]} onChange={(on) => update({ notifications: { ...prefs.notifications, [key]: on } })} />)}</div>;
}

export function WorkingHoursSection() {
  const { t } = usePreferences();
  const { view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const [start, setStart] = useState(clock24(view.me.start));
  const [end, setEnd] = useState(clock24(view.me.end));
  const [workDays, setWorkDays] = useState(view.me.workDays);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const found: Record<string, string> = {};
    const from = parseTime(start);
    const to = parseTime(end);
    if (from === null) found.start = t('validation.time');
    if (to === null) found.end = t('validation.time');
    else if (from !== null && to <= from) found.end = t('validation.timeOrder');
    if (!workDays.length) found.days = t('validation.workDays');
    setErrors(found);
    if (Object.keys(found).length) return;
    actions.saveEmployee({ ...view.me, start: from!, end: to!, workDays });
    toast(t('common.saved'), t('settings.workingHours'));
  };
  return (
    <form className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Field label={t('team.start')} error={errors.start}>{(p) => <TimeField {...p} value={start} onChange={setStart} />}</Field>
      <Field label={t('team.end')} error={errors.end}>{(p) => <TimeField {...p} value={end} onChange={setEnd} />}</Field>
      <div className={`field is-span${errors.days ? ' has-error' : ''}`}><span className="field-label">{t('team.workDays')}</span><WeekdayPicker label={t('team.workDays')} value={workDays} onChange={setWorkDays} />{errors.days && <span className="field-note" role="alert">{errors.days}</span>}</div>
      <div className="is-span form-actions"><Button type="submit" variant="primary">{t('common.save')}</Button></div>
    </form>
  );
}

export function TrackingSection() {
  const { t, tx, prefs, update } = usePreferences();
  const { data } = useWorkspace();
  const { tracking } = prefs;
  const set = (patch: Partial<Preferences['tracking']>) => update({ tracking: { ...tracking, ...patch } });
  return (
    <div>
      <Toggle checked={tracking.confirmClockOut} onChange={(confirmClockOut) => set({ confirmClockOut })} label={t('settings.confirmOut')} hint={t('settings.confirmOutHint')} />
      <Toggle checked={tracking.showSeconds} onChange={(showSeconds) => set({ showSeconds })} label={t('settings.showSeconds')} />
      <Toggle checked={tracking.breakReminder} onChange={(breakReminder) => set({ breakReminder })} label={t('settings.breakReminder')} hint={t('settings.breakReminderHint')} />
      <div className="form-grid" style={{ marginTop: 14 }}>
        <Field label={t('settings.remindAfter')}>{(p) => <Select {...p} value={String(tracking.breakReminderAfter)} onChange={(v) => set({ breakReminderAfter: Number(v) })} options={[2, 3, 4, 5].map((n) => ({ value: String(n), label: t('settings.nHours', { n }) }))} />}</Field>
        <Field label={t('settings.defaultProject')} hint={t('settings.defaultProjectHint')}>{(p) => <Select {...p} value={tracking.defaultProjectId ?? ''} onChange={(v) => set({ defaultProjectId: v || null })} options={[{ value: '', label: t('common.noProject') }, ...data.projects.filter((x) => x.status !== 'completed').map((x) => ({ value: x.id, label: tx(x.name) }))]} />}</Field>
      </div>
    </div>
  );
}

export function PreferencesSection() {
  const { t, prefs, update } = usePreferences();
  const { resetData } = useWorkspace();
  const { confirm, toast } = useFeedback();
  const reset = async () => {
    if (!(await confirm({ title: t('settings.resetTitle'), body: t('settings.resetBody'), confirmLabel: t('settings.resetData') }))) return;
    resetData();
    toast(t('settings.resetDone'));
  };
  return (
    <div>
      <div className="setting-row"><span className="toggle-label">{t('settings.theme')}</span><Tabs label={t('settings.theme')} value={prefs.theme} onChange={(theme) => update({ theme })} items={[{ value: 'system', label: t('settings.themeSystem') }, { value: 'light', label: t('settings.themeLight') }, { value: 'dark', label: t('settings.themeDark') }]} /></div>
      <div className="setting-row"><span className="toggle-label">{t('nav.language')}</span><Tabs label={t('nav.language')} value={prefs.language} onChange={(language) => update({ language })} items={LANGS.map((l) => ({ value: l.code, label: l.label }))} /></div>
      <div className="setting-row"><span className="toggle-label">{t('settings.timeFormat')}</span><Tabs label={t('settings.timeFormat')} value={prefs.timeFormat} onChange={(timeFormat) => update({ timeFormat })} items={[{ value: 'auto', label: t('settings.formatAuto') }, { value: '12h', label: t('settings.format12') }, { value: '24h', label: t('settings.format24') }]} /></div>
      <div className="setting-row"><span className="toggle-label">{t('settings.density')}</span><Tabs label={t('settings.density')} value={prefs.density} onChange={(density) => update({ density })} items={[{ value: 'comfortable', label: t('settings.comfortable') }, { value: 'compact', label: t('settings.compact') }]} /></div>
      <div className="setting-row"><div className="stack grow"><span className="toggle-label">{t('settings.startPage')}</span><span className="muted">{t('settings.startPageHint')}</span></div><Select className="setting-select" label={t('settings.startPage')} value={prefs.startPage} onChange={(startPage) => update({ startPage })} options={routes.map((r) => ({ value: r.path, label: t(r.label) }))} /></div>
      <div className="setting-row"><div className="stack grow"><span className="toggle-label">{t('settings.data')}</span><span className="muted">{t('settings.dataSub')}</span></div><Button icon={RotateCcw} onClick={reset}>{t('settings.resetData')}</Button></div>
    </div>
  );
}
