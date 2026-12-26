import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { Card, Stat, StatStrip } from '@/components/cards/Card';
import { HourBars } from '@/components/charts/HourBars';
import { NotFound } from '@/components/layout/NotFound';
import { EmployeeForm } from '@/components/modals/EmployeeForm';
import { RecordDrawer } from '@/components/modals/RecordDrawer';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { Avatar, Person } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';
import { DayBadge, PresenceBadge, ProjectBadge, RecordBadge } from '@/components/ui/StatusBadge';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { useRemoveEmployee } from '@/hooks/useRemoveEmployee';
import { personIndicators } from '@/services/insights';
import type { DayEntry } from '@/services/workspaceView';
import { rangeKeys, shiftKey } from '@/utils/date';

export default function EmployeeDetails() {
  const { id } = useParams();
  const { t, tx } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const navigate = useNavigate();
  const remove = useRemoveEmployee();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const employee = view.employee(id);
  if (!employee) return <NotFound />;

  const manager = view.employee(employee.managerId);
  const reports = data.employees.filter((e) => e.managerId === employee.id);
  const projects = data.projects.filter((p) => p.memberIds.includes(employee.id) || p.leadId === employee.id);
  const indicators = personIndicators(view, employee);
  const days = rangeKeys(shiftKey(view.today, -13), view.today).map((d) => view.day(employee, d));
  const history = rangeKeys(shiftKey(view.today, -30), view.today).map((d) => view.day(employee, d)).filter((d) => d.record || d.state === 'absent');
  const weekdays = f.weekdays('short');
  const facts: [string, string][] = [
    [t('team.email'), employee.email], [t('team.phone'), employee.phone], [t('team.location'), employee.location],
    [t('team.birthDate'), employee.birthDate ? f.date(employee.birthDate) : ''], [t('team.hireDate'), f.date(employee.hireDate)], [t('team.contract'), t(`contract.${employee.contract}`)],
    [t('team.schedule'), `${f.time(employee.start)} – ${f.time(employee.end)}`], [t('team.workDays'), [1, 2, 3, 4, 5, 6, 0].filter((d) => employee.workDays.includes(d)).map((d) => weekdays[d].replace('.', '')).join(', ')],
  ];
  const columns: Column<DayEntry>[] = [
    { key: 'date', header: t('common.date'), primary: true, sort: (d) => d.date, render: (d) => <strong className="person-name">{f.date(d.date, 'weekdayDay')}</strong> },
    { key: 'in', header: t('myTime.entry'), render: (d) => <span className="num">{f.time(d.record?.in)}</span> },
    { key: 'out', header: t('myTime.exit'), render: (d) => <span className="num">{f.time(d.record?.out)}</span> },
    { key: 'total', header: t('myTime.total'), align: 'end', sort: (d) => d.worked, render: (d) => f.duration(d.worked) },
    { key: 'balance', header: t('myTime.balance'), align: 'end', secondary: true, render: (d) => f.duration(d.balance, true) },
    { key: 'status', header: t('common.status'), align: 'end', render: (d) => (d.status ? <RecordBadge status={d.status} /> : <DayBadge state={d.state} />) },
  ];
  return (
    <>
      <header className="page-head profile-head">
        <div className="row" style={{ gap: 20 }}>
          <Avatar name={employee.name} size={84} />
          <div className="stack">
            <h1>{employee.name}</h1>
            <p className="page-desc">{tx(employee.role)}, {tx(view.department(employee.departmentId)?.name)}</p>
          </div>
        </div>
        <div className="page-actions">
          <PresenceBadge status={view.presence(employee)} />
          <Button icon={CalendarDays} onClick={() => navigate(`/schedule?person=${employee.id}`)}>{t('team.editSchedule')}</Button>
          {employee.id !== data.currentUserId && <IconButton icon={Trash2} variant="filled" label={t('common.remove')} onClick={async () => { if (await remove(employee)) navigate('/team', { replace: true }); }} />}
          <Button variant="primary" icon={Pencil} onClick={() => setEditing(true)}>{t('common.edit')}</Button>
        </div>
      </header>
      <StatStrip>
        <Stat label={t('team.weekHours')} value={f.duration(view.weekWorked(employee))} />
        <Stat label={t('team.attendance')} value={indicators.attendance === null ? '—' : f.percent(indicators.attendance)} note={t('team.indicators')} />
        <Stat label={t('team.punctuality')} value={indicators.punctuality === null ? '—' : f.percent(indicators.punctuality)} note={t('team.indicators')} />
        <Stat label={t('team.average')} value={f.duration(indicators.average)} note={t('team.indicators')} />
        <Stat label={t('team.balance')} value={f.duration(indicators.balance, true)} note={t('team.indicators')} />
      </StatStrip>
      <div className="split">
        <div className="stack lg">
          <Card title={t('team.worked14')} subtitle={t('overview.last14')}>
            <HourBars height={190} label={t('team.worked14')} bars={days.map((d) => ({ key: d.date, value: d.worked, planned: d.expected, current: d.date === view.today, label: f.date(d.date, 'day'), hint: `${f.date(d.date, 'weekdayDay')}: ${f.duration(d.worked)} / ${f.duration(d.expected)}` }))} />
          </Card>
          <Card title={t('team.history')} subtitle={t('myTime.historySub')}>
            <DataTable label={t('team.history')} rows={history} columns={columns} rowKey={(d) => d.date} pageSize={7} initialSort={{ key: 'date', desc: true }} onRowClick={(d) => setSelected(d.date)}
              empty={<EmptyState title={t('team.noRecords')} body={t('team.noRecordsBody')} />} />
          </Card>
        </div>
        <div className="stack lg">
          <Card title={t('team.info')}>
            {employee.bio && <p className="muted" style={{ marginBottom: 18 }}>{tx(employee.bio)}</p>}
            <dl className="definition">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}</dl>
            {manager && <><hr className="divider" /><p className="muted" style={{ marginBottom: 10 }}>{t('team.manager')}</p><Link to={`/team/${manager.id}`}><Person name={manager.name} detail={tx(manager.role)} /></Link></>}
          </Card>
          <Card title={t('team.projects')}>
            {projects.length ? <ul className="list">{projects.map((p) => <li key={p.id}><Link className="list-row" to={`/projects/${p.id}`}><span className="stack grow" style={{ gap: 0 }}><span className="person-name truncate">{tx(p.name)}</span><span className="person-detail">{t('team.logged', { time: f.duration(view.projectMinutes(p.id, undefined, undefined, employee.id)) })}</span></span><ProjectBadge status={p.status} /></Link></li>)}</ul>
              : <EmptyState title={t('team.noProjects')} body={t('team.noProjectsBody')} />}
          </Card>
          {reports.length > 0 && <Card title={t('team.reports')}><ul className="list">{reports.map((e) => <li key={e.id}><Link className="list-row" to={`/team/${e.id}`}><span className="grow"><Person name={e.name} detail={tx(e.role)} /></span><PresenceBadge status={view.presence(e)} /></Link></li>)}</ul></Card>}
        </div>
      </div>
      {editing && <EmployeeForm employee={employee} onClose={() => setEditing(false)} />}
      {selected && <RecordDrawer mode="manager" employeeId={employee.id} date={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
