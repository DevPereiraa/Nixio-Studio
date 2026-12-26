import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ellipsis, LayoutGrid, Pencil, Plus, Rows3, Trash2, UserRound, UsersRound } from 'lucide-react';
import type { Employee, PresenceStatus } from '@/types';
import { Card } from '@/components/cards/Card';
import { SearchInput, Select } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmployeeForm } from '@/components/modals/EmployeeForm';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { Avatar, Person } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { Menu } from '@/components/ui/Menu';
import { EmptyState, Progress, SkeletonRows } from '@/components/ui/States';
import { PresenceBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { useRemoveEmployee } from '@/hooks/useRemoveEmployee';
import { useSimulatedLoad } from '@/hooks/useSimulatedLoad';
import { weekStartOf } from '@/utils/date';
import { matches } from '@/utils/misc';

const STATUSES: PresenceStatus[] = ['working', 'break', 'finished', 'scheduled', 'late', 'absent', 'leave', 'off'];
interface Row { employee: Employee; status: PresenceStatus; worked: number; expected: number }

export default function Team() {
  const { t, tx, prefs, update } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const navigate = useNavigate();
  const remove = useRemoveEmployee();
  const loading = useSimulatedLoad();
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState<{ employee?: Employee } | null>(null);

  const rows = useMemo<Row[]>(() => data.employees.map((employee) => {
    const totals = view.totals(view.week(employee, weekStartOf(view.today)));
    return { employee, status: view.presence(employee), worked: totals.worked, expected: totals.expected };
  }).filter((r) => (!query || matches(r.employee.name, query)) && (!department || r.employee.departmentId === department) && (!status || r.status === status)), [data, view, query, department, status]);

  const open = (r: Row) => navigate(`/team/${r.employee.id}`);
  const actions = (r: Row) => (
    <Menu label={t('common.actions')} trigger={(p) => <IconButton icon={Ellipsis} size="sm" label={t('common.actions')} {...p} />} items={[
      { label: t('team.openProfile'), icon: UserRound, onSelect: () => open(r) },
      { label: t('common.edit'), icon: Pencil, onSelect: () => setForm({ employee: r.employee }) },
      { label: t('common.remove'), icon: Trash2, separated: true, disabled: r.employee.id === data.currentUserId, onSelect: () => void remove(r.employee) },
    ]} />
  );
  const hours = (e: Employee) => `${f.time(e.start)} – ${f.time(e.end)}`;
  const columns: Column<Row>[] = [
    { key: 'name', header: t('common.employee'), primary: true, sort: (r) => r.employee.name, render: (r) => <Person name={r.employee.name} detail={tx(r.employee.role)} size={40} /> },
    { key: 'department', header: t('common.department'), sort: (r) => tx(view.department(r.employee.departmentId)?.name), render: (r) => tx(view.department(r.employee.departmentId)?.name) },
    { key: 'status', header: t('common.status'), sort: (r) => STATUSES.indexOf(r.status), render: (r) => <PresenceBadge status={r.status} /> },
    { key: 'schedule', header: t('team.schedule'), secondary: true, sort: (r) => r.employee.start, render: (r) => <span className="num">{hours(r.employee)}</span> },
    { key: 'manager', header: t('team.manager'), secondary: true, sort: (r) => view.employee(r.employee.managerId)?.name ?? '', render: (r) => view.employee(r.employee.managerId)?.name ?? '—' },
    { key: 'week', header: t('team.week'), align: 'end', sort: (r) => r.worked, render: (r) => f.duration(r.worked) },
    { key: 'actions', header: t('common.actions'), actions: true, render: actions },
  ];
  const filtered = !!(query || department || status);
  const empty = <EmptyState icon={UsersRound} title={t('common.emptyTitle')} body={t('common.emptyBody')} action={filtered ? <Button onClick={() => { setQuery(''); setDepartment(''); setStatus(''); }}>{t('common.clearFilters')}</Button> : undefined} />;

  return (
    <>
      <PageHeader title={t('nav.team')} description={t('team.description', { n: data.employees.length, d: data.departments.length })}>
        <Tabs label={t('team.view')} iconOnly value={prefs.teamView} onChange={(teamView) => update({ teamView })} items={[{ value: 'table', label: t('common.table'), icon: Rows3 }, { value: 'cards', label: t('common.cards'), icon: LayoutGrid }]} />
        <Button variant="primary" icon={Plus} onClick={() => setForm({})}>{t('team.add')}</Button>
      </PageHeader>
      <Card>
        <div className="toolbar">
          <SearchInput value={query} onChange={setQuery} placeholder={t('team.search')} />
          <Select label={t('common.department')} value={department} onChange={setDepartment} options={[{ value: '', label: t('common.allDepartments') }, ...data.departments.map((d) => ({ value: d.id, label: tx(d.name) }))]} />
          <Select label={t('common.status')} value={status} onChange={setStatus} options={[{ value: '', label: t('common.allStatuses') }, ...STATUSES.map((s) => ({ value: s, label: t(`presence.${s}`) }))]} />
          <span className="muted push num">{t('common.results', { n: rows.length })}</span>
        </div>
        {prefs.teamView === 'table' ? <DataTable label={t('nav.team')} rows={rows} columns={columns} rowKey={(r) => r.employee.id} onRowClick={open} loading={loading} initialSort={{ key: 'name' }} empty={empty} />
          : loading ? <SkeletonRows /> : !rows.length ? empty : (
            <ul className="people-grid">
              {[...rows].sort((a, b) => a.employee.name.localeCompare(b.employee.name)).map((r) => (
                <li key={r.employee.id} className="person-card">
                  <div className="row between"><Avatar name={r.employee.name} size={54} />{actions(r)}</div>
                  <button type="button" className="person-card-main" onClick={() => open(r)}>
                    <strong className="truncate">{r.employee.name}</strong>
                    <span className="muted truncate">{tx(r.employee.role)}</span>
                    <span className="muted truncate">{tx(view.department(r.employee.departmentId)?.name)}</span>
                  </button>
                  <PresenceBadge status={r.status} />
                  <div className="stack" style={{ gap: 8, marginTop: 4 }}>
                    <div className="row between"><span className="muted">{t('team.week')}</span><span className="num">{f.duration(r.worked)}</span></div>
                    <Progress value={r.expected ? r.worked / r.expected : 0} label={t('team.weekHours')} />
                    <div className="row between muted num"><span className="truncate">{view.employee(r.employee.managerId)?.name ?? t('common.noManager')}</span><span style={{ whiteSpace: 'nowrap' }}>{hours(r.employee)}</span></div>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </Card>
      {form && <EmployeeForm employee={form.employee} onClose={() => setForm(null)} />}
    </>
  );
}
