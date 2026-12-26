import { useMemo, useState } from 'react';
import { Download, SearchX, TriangleAlert } from 'lucide-react';
import type { Employee, RecordStatus } from '@/types';
import { Card, Stat, StatStrip } from '@/components/cards/Card';
import { DateField, SearchInput, Select } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { RecordDrawer } from '@/components/modals/RecordDrawer';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { Person } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';
import { RecordBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useExport } from '@/hooks/useExport';
import { useFormat } from '@/hooks/useFormat';
import { useSimulatedLoad } from '@/hooks/useSimulatedLoad';
import type { DayEntry } from '@/services/workspaceView';
import { shiftKey } from '@/utils/date';
import { matches, sum } from '@/utils/misc';

const STATUSES: RecordStatus[] = ['completed', 'inProgress', 'missingEntry', 'missingExit', 'pendingReview'];
type Preset = 'today' | '7' | '30' | 'custom';
interface Row { employee: Employee; day: DayEntry; status: RecordStatus }
const isIncomplete = (s: RecordStatus) => s === 'missingEntry' || s === 'missingExit';

export default function TimeTracking() {
  const { t, tx } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const exportCsv = useExport();
  const loading = useSimulatedLoad();
  const [preset, setPreset] = useState<Preset>('7');
  const [custom, setCustom] = useState({ from: shiftKey(view.today, -14), to: view.today });
  const [query, setQuery] = useState('');
  const [person, setPerson] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [onlyIssues, setOnlyIssues] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);

  const from = preset === 'custom' ? custom.from : preset === 'today' ? view.today : shiftKey(view.today, preset === '7' ? -6 : -29);
  const to = preset === 'custom' ? custom.to : view.today;
  const inScope = useMemo<Row[]>(() => view.records.flatMap((record) => {
    if (record.date < from || record.date > to) return [];
    const employee = view.employee(record.employeeId);
    if (!employee || (person && employee.id !== person) || (department && employee.departmentId !== department) || (query && !matches(employee.name, query))) return [];
    const day = view.day(employee, record.date);
    return [{ employee, day, status: day.status! }];
  }), [view, from, to, person, department, query]);
  const rows = inScope.filter((r) => (!status || r.status === status) && (!onlyIssues || isIncomplete(r.status)));
  const incomplete = inScope.filter((r) => isIncomplete(r.status)).length;

  const columns: Column<Row>[] = [
    { key: 'name', header: t('common.employee'), primary: true, sort: (r) => r.employee.name, render: (r) => <Person name={r.employee.name} detail={tx(view.department(r.employee.departmentId)?.name)} /> },
    { key: 'date', header: t('common.date'), sort: (r) => r.day.date + String(Math.floor(r.day.record?.in ?? 0)).padStart(4, '0'), render: (r) => <span className="num">{f.date(r.day.date, 'weekdayDay')}</span> },
    { key: 'in', header: t('myTime.entry'), sort: (r) => r.day.record?.in ?? -1, render: (r) => <span className="num">{f.time(r.day.record?.in)}</span> },
    { key: 'out', header: t('myTime.exit'), sort: (r) => r.day.record?.out ?? -1, render: (r) => <span className="num">{f.time(r.day.record?.out)}</span> },
    { key: 'break', header: t('myTime.breakTime'), secondary: true, sort: (r) => r.day.breakMinutes, render: (r) => <span className="num">{f.duration(r.day.breakMinutes)}</span> },
    { key: 'total', header: t('myTime.total'), align: 'end', sort: (r) => r.day.worked, render: (r) => f.duration(r.day.worked) },
    { key: 'balance', header: t('myTime.balance'), align: 'end', secondary: true, sort: (r) => r.day.balance ?? 0, render: (r) => f.duration(r.day.balance, true) },
    { key: 'status', header: t('common.status'), align: 'end', sort: (r) => STATUSES.indexOf(r.status), render: (r) => <RecordBadge status={r.status} /> },
  ];
  const reset = () => { setQuery(''); setPerson(''); setDepartment(''); setStatus(''); setOnlyIssues(false); };
  const doExport = () => exportCsv(`${t('tracking.file')}-${from}-${to}`,
    [t('common.employee'), t('common.department'), t('common.date'), t('myTime.entry'), t('myTime.exit'), t('myTime.breakTime'), t('myTime.total'), t('myTime.balance'), t('common.status')],
    rows.map((r) => [r.employee.name, tx(view.department(r.employee.departmentId)?.name), r.day.date, f.time(r.day.record?.in), f.time(r.day.record?.out), f.duration(r.day.breakMinutes), f.duration(r.day.worked), f.duration(r.day.balance, true), t(`recordStatus.${r.status}`)]));

  return (
    <>
      <PageHeader title={t('nav.timeTracking')} description={t('tracking.description')}><Button icon={Download} onClick={doExport}>{t('common.exportCsv')}</Button></PageHeader>
      <StatStrip>
        <Stat label={t('tracking.records')} value={f.number(inScope.length)} />
        <Stat label={t('tracking.worked')} value={f.hours(sum(inScope.map((r) => r.day.worked)))} />
        <Stat label={t('recordStatus.inProgress')} value={f.number(inScope.filter((r) => r.status === 'inProgress').length)} />
        <Stat label={t('tracking.incomplete')} value={f.number(incomplete)} />
        <Stat label={t('tracking.review')} value={f.number(inScope.filter((r) => r.status === 'pendingReview').length)} />
      </StatStrip>
      <Card>
        <div className="toolbar">
          <Tabs label={t('common.period')} value={preset} onChange={setPreset} items={[{ value: 'today', label: t('tracking.presetToday') }, { value: '7', label: t('tracking.preset7') }, { value: '30', label: t('tracking.preset30') }, { value: 'custom', label: t('tracking.presetCustom') }]} />
          {preset === 'custom' && <><DateField label={t('common.from')} value={custom.from} max={custom.to} onChange={(v) => setCustom({ ...custom, from: v })} /><DateField label={t('common.to')} value={custom.to} min={custom.from} max={view.today} onChange={(v) => setCustom({ ...custom, to: v })} /></>}
        </div>
        <div className="toolbar">
          <SearchInput value={query} onChange={setQuery} placeholder={t('tracking.search')} />
          <Select label={t('common.employee')} value={person} onChange={setPerson} options={[{ value: '', label: t('common.allEmployees') }, ...data.employees.map((e) => ({ value: e.id, label: e.name }))]} />
          <Select label={t('common.department')} value={department} onChange={setDepartment} options={[{ value: '', label: t('common.allDepartments') }, ...data.departments.map((d) => ({ value: d.id, label: tx(d.name) }))]} />
          <Select label={t('common.status')} value={status} onChange={setStatus} options={[{ value: '', label: t('common.allStatuses') }, ...STATUSES.map((s) => ({ value: s, label: t(`recordStatus.${s}`) }))]} />
        </div>
        {(incomplete > 0 || onlyIssues) && (
          <div className="note-box row wrap" style={{ marginBottom: 20 }}>
            <TriangleAlert size={17} strokeWidth={1.75} aria-hidden /><span className="grow">{t('tracking.issuesBanner', { n: incomplete })}</span>
            <Button size="sm" onClick={() => setOnlyIssues(!onlyIssues)}>{t(onlyIssues ? 'tracking.showAll' : 'tracking.onlyIssues')}</Button>
          </div>
        )}
        <DataTable key={`${preset}${onlyIssues}`} label={t('nav.timeTracking')} rows={rows} columns={columns} rowKey={(r) => r.day.record!.id} loading={loading} onRowClick={setSelected} initialSort={{ key: 'date', desc: true }}
          empty={<EmptyState icon={SearchX} title={t('common.emptyTitle')} body={t('common.emptyBody')} action={<Button onClick={reset}>{t('common.clearFilters')}</Button>} />} />
      </Card>
      {selected && <RecordDrawer mode="manager" employeeId={selected.employee.id} date={selected.day.date} onClose={() => setSelected(null)} />}
    </>
  );
}
