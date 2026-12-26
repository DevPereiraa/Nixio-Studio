import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCheck, Download, Inbox } from 'lucide-react';
import type { Decision, Employee, TimesheetStatus } from '@/types';
import { Card, Stat, StatStrip } from '@/components/cards/Card';
import { RequestRow } from '@/components/cards/RequestRow';
import { SearchInput, Select } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { Person } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { DateNavigator } from '@/components/ui/DateNavigator';
import { EmptyState } from '@/components/ui/States';
import { DecisionBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useExport } from '@/hooks/useExport';
import { useFormat } from '@/hooks/useFormat';
import { useSimulatedLoad } from '@/hooks/useSimulatedLoad';
import type { PeriodTotals } from '@/services/workspaceView';
import { shiftKey, weekStartOf } from '@/utils/date';
import { matches, sum } from '@/utils/misc';
import { TimesheetDrawer } from './TimesheetDrawer';

interface Row { employee: Employee; totals: PeriodTotals; status: TimesheetStatus }
type Tab = 'sheets' | 'requests';

export default function Timesheets() {
  const { t } = usePreferences();
  const { data } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'requests' ? 'requests' : 'sheets';
  const pending = data.requests.filter((r) => r.status === 'pending').length;
  return (
    <>
      <PageHeader title={t('nav.timesheets')} description={t('timesheets.description')}>
        <Tabs label={t('nav.timesheets')} value={tab} onChange={(v) => setParams(v === 'requests' ? { tab: v } : {}, { replace: true })} items={[{ value: 'sheets', label: t('timesheets.tabSheets') }, { value: 'requests', label: t('timesheets.tabRequests'), count: pending }]} />
      </PageHeader>
      {tab === 'sheets' ? <Sheets /> : <Requests />}
    </>
  );
}

function Sheets() {
  const { t, tx } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { confirm, toast } = useFeedback();
  const f = useFormat();
  const exportCsv = useExport();
  const thisWeek = weekStartOf(view.today);
  const [week, setWeek] = useState(shiftKey(thisWeek, -7));
  const loading = useSimulatedLoad(week, 260);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const all = useMemo<Row[]>(() => data.employees
    .filter((e) => (!department || e.departmentId === department) && (!query || matches(e.name, query)))
    .map((employee) => ({ employee, totals: view.totals(view.week(employee, week)), status: view.timesheetStatus(employee.id, week) }))
    .filter((r) => r.totals.expected || r.totals.worked || r.totals.absence), [data, view, week, department, query]);
  const rows = all.filter((r) => !status || r.status === status);
  const total = (key: keyof PeriodTotals) => f.hours(sum(rows.map((r) => r.totals[key])));
  const pending = rows.filter((r) => r.status === 'pending');
  const ready = pending.filter((r) => !r.totals.incomplete);

  const approveAll = async () => {
    const ok = await confirm({ title: t('timesheets.approveAllTitle', { n: ready.length }), body: t('timesheets.approveAllBody', { skipped: pending.length - ready.length }), confirmLabel: t('common.approve') });
    if (!ok) return;
    actions.decideTimesheets(ready.map((r) => ({ employeeId: r.employee.id, weekStart: week })), 'approved');
    toast(t('timesheets.approvedMany', { n: ready.length }), f.range(week, shiftKey(week, 6)));
  };
  const hourColumn = (key: keyof PeriodTotals, label: Parameters<typeof t>[0], secondary = false): Column<Row> => ({ key, header: t(label), align: 'end', secondary, sort: (r) => r.totals[key], render: (r) => f.duration(r.totals[key]) });
  const columns: Column<Row>[] = [
    { key: 'name', header: t('common.employee'), primary: true, sort: (r) => r.employee.name, render: (r) => <Person name={r.employee.name} detail={tx(view.department(r.employee.departmentId)?.name)} /> },
    hourColumn('expected', 'timesheets.expected'), hourColumn('regular', 'timesheets.regular', true), hourColumn('overtime', 'timesheets.overtime'),
    hourColumn('deficit', 'timesheets.deficit', true), hourColumn('absence', 'timesheets.absence', true), hourColumn('worked', 'timesheets.total'),
    { key: 'status', header: t('common.status'), align: 'end', sort: (r) => r.status, render: (r) => <DecisionBadge status={r.status} /> },
  ];
  const doExport = () => exportCsv(`${t('timesheets.file')}-${week}`,
    [t('common.employee'), t('common.department'), t('timesheets.expected'), t('timesheets.regular'), t('timesheets.overtime'), t('timesheets.deficit'), t('timesheets.absence'), t('timesheets.total'), t('common.status')],
    rows.map((r) => [r.employee.name, tx(view.department(r.employee.departmentId)?.name), ...(['expected', 'regular', 'overtime', 'deficit', 'absence', 'worked'] as const).map((k) => f.duration(r.totals[k])), t(`decision.${r.status}`)]));
  return (
    <>
      <StatStrip>
        <Stat label={t('timesheets.expected')} value={total('expected')} />
        <Stat label={t('timesheets.total')} value={total('worked')} />
        <Stat label={t('timesheets.regular')} value={total('regular')} />
        <Stat label={t('timesheets.overtime')} value={total('overtime')} />
        <Stat label={t('timesheets.deficit')} value={total('deficit')} />
        <Stat label={t('timesheets.absence')} value={total('absence')} />
      </StatStrip>
      <Card>
        <div className="toolbar">
          <DateNavigator label={f.range(week, shiftKey(week, 6))} onPrevious={() => setWeek(shiftKey(week, -7))} onNext={() => setWeek(shiftKey(week, 7))} nextDisabled={week >= thisWeek} />
          <span className="push row wrap">
            <Button icon={Download} onClick={doExport}>{t('common.exportCsv')}</Button>
            {ready.length > 0 && <Button variant="primary" icon={CheckCheck} onClick={approveAll}>{t('timesheets.approveAll', { n: ready.length })}</Button>}
          </span>
        </div>
        <div className="toolbar">
          <SearchInput value={query} onChange={setQuery} placeholder={t('team.search')} />
          <Select label={t('common.department')} value={department} onChange={setDepartment} options={[{ value: '', label: t('common.allDepartments') }, ...data.departments.map((d) => ({ value: d.id, label: tx(d.name) }))]} />
          {week !== thisWeek && <Select label={t('common.status')} value={status} onChange={setStatus} options={[{ value: '', label: t('common.allStatuses') }, ...(['pending', 'approved', 'rejected'] as const).map((s) => ({ value: s, label: t(`decision.${s}`) }))]} />}
        </div>
        {week === thisWeek && <p className="note-box" style={{ marginBottom: 20 }}>{t('timesheets.openNotice')}</p>}
        <DataTable key={week} label={t('nav.timesheets')} rows={rows} columns={columns} rowKey={(r) => r.employee.id} loading={loading} onRowClick={(r) => setSelected(r.employee.id)} initialSort={{ key: 'name' }}
          empty={<EmptyState title={t('common.emptyTitle')} body={t('common.emptyBody')} action={<Button onClick={() => { setQuery(''); setDepartment(''); setStatus(''); }}>{t('common.clearFilters')}</Button>} />} />
      </Card>
      {selected && <TimesheetDrawer employeeId={selected} week={week} onClose={() => setSelected(null)} />}
    </>
  );
}

function Requests() {
  const { t } = usePreferences();
  const { data } = useWorkspace();
  const [status, setStatus] = useState<Decision>('pending');
  const of = (s: Decision) => data.requests.filter((r) => r.status === s);
  const rows = of(status).sort((a, b) => (b.decidedAt ?? b.createdAt).localeCompare(a.decidedAt ?? a.createdAt));
  return (
    <Card>
      <Tabs variant="line" label={t('common.status')} value={status} onChange={setStatus} items={(['pending', 'approved', 'rejected'] as const).map((s) => ({ value: s, label: t(`decision.${s}`), count: of(s).length }))} />
      {rows.length ? <ul className="list requests">{rows.map((r) => <RequestRow key={r.id} request={r} />)}</ul> : <EmptyState icon={Inbox} title={t('timesheets.noRequests')} body={t('timesheets.noRequestsBody')} />}
    </Card>
  );
}
