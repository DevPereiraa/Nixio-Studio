import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FolderKanban, LayoutGrid, Plus, Rows3 } from 'lucide-react';
import type { Project } from '@/types';
import { Card } from '@/components/cards/Card';
import { SearchInput } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProjectForm, PROJECT_STATUSES } from '@/components/modals/ProjectForm';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { AvatarStack } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState, Progress, SkeletonRows } from '@/components/ui/States';
import { ProjectBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { useSimulatedLoad } from '@/hooks/useSimulatedLoad';
import { projectMetrics, type ProjectMetrics } from '@/services/projectMetrics';
import { matches } from '@/utils/misc';
import { useDeadline } from './useDeadline';

interface Row { project: Project; metrics: ProjectMetrics }

export default function Projects() {
  const { t, tx, prefs, update } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const navigate = useNavigate();
  const deadline = useDeadline();
  const loading = useSimulatedLoad();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | Project['status']>('all');
  const [creating, setCreating] = useState(false);
  const all = useMemo<Row[]>(() => data.projects.map((project) => ({ project, metrics: projectMetrics(view, project) })), [data.projects, view]);
  const rows = all.filter((r) => (status === 'all' || r.project.status === status) && (!query || matches(tx(r.project.name), query)))
    .sort((a, b) => ['active', 'planning', 'onHold', 'completed'].indexOf(a.project.status) - ['active', 'planning', 'onHold', 'completed'].indexOf(b.project.status) || a.project.dueDate.localeCompare(b.project.dueDate));
  const members = (p: Project) => data.employees.filter((e) => p.memberIds.includes(e.id));
  const columns: Column<Row>[] = [
    { key: 'name', header: t('common.project'), primary: true, sort: (r) => tx(r.project.name), render: (r) => <span className="stack" style={{ gap: 0 }}><span className="person-name">{tx(r.project.name)}</span><span className="person-detail">{r.project.code}</span></span> },
    { key: 'lead', header: t('projects.lead'), secondary: true, sort: (r) => view.employee(r.project.leadId)?.name ?? '', render: (r) => view.employee(r.project.leadId)?.name ?? '—' },
    { key: 'members', header: t('projects.members'), secondary: true, render: (r) => <AvatarStack people={members(r.project)} /> },
    { key: 'due', header: t('projects.due'), sort: (r) => r.project.dueDate, render: (r) => <span className="num">{f.date(r.project.dueDate)}</span> },
    { key: 'hours', header: t('projects.logged'), align: 'end', sort: (r) => r.metrics.logged, render: (r) => `${f.hours(r.metrics.logged)} / ${f.hours(r.metrics.planned)}` },
    { key: 'used', header: t('projects.hoursUsed'), align: 'end', sort: (r) => r.metrics.used, render: (r) => f.percent(r.metrics.used) },
    { key: 'status', header: t('common.status'), align: 'end', sort: (r) => PROJECT_STATUSES.indexOf(r.project.status), render: (r) => <ProjectBadge status={r.project.status} /> },
  ];
  const empty = <EmptyState icon={FolderKanban} title={t('common.emptyTitle')} body={t('common.emptyBody')} action={<Button onClick={() => { setQuery(''); setStatus('all'); }}>{t('common.clearFilters')}</Button>} />;
  return (
    <>
      <PageHeader title={t('nav.projects')} description={t('projects.description', { n: data.projects.length, a: data.projects.filter((p) => p.status === 'active').length })}>
        <Tabs label={t('team.view')} iconOnly value={prefs.projectView} onChange={(projectView) => update({ projectView })} items={[{ value: 'cards', label: t('common.cards'), icon: LayoutGrid }, { value: 'table', label: t('common.table'), icon: Rows3 }]} />
        <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>{t('projects.add')}</Button>
      </PageHeader>
      <div className="toolbar project-toolbar">
        <Tabs variant="line" label={t('common.status')} value={status} onChange={setStatus} items={(['all', ...PROJECT_STATUSES] as const).map((s) => ({ value: s, label: s === 'all' ? t('common.all') : t(`projectStatus.${s}`), count: all.filter((r) => s === 'all' || r.project.status === s).length }))} />
        <SearchInput value={query} onChange={setQuery} placeholder={t('projects.search')} />
      </div>
      {loading ? <Card><SkeletonRows /></Card> : prefs.projectView === 'table' ? <Card><DataTable label={t('nav.projects')} rows={rows} columns={columns} rowKey={(r) => r.project.id} onRowClick={(r) => navigate(`/projects/${r.project.id}`)} empty={empty} /></Card>
        : !rows.length ? <Card>{empty}</Card> : (
          <ul className="project-grid">
            {rows.map(({ project: p, metrics: m }, i) => (
              <li key={p.id}>
                <Link to={`/projects/${p.id}`} className={`card project-card${i === 0 && status === 'all' && !query ? ' card-ink' : ''}`}>
                  <div className="row between"><span className="muted num">{p.code}</span><ProjectBadge status={p.status} /></div>
                  <h2>{tx(p.name)}</h2>
                  <p className="muted project-desc">{tx(p.description)}</p>
                  <div className="grow" />
                  <div className="row between"><AvatarStack people={members(p)} size={32} /><span className="muted num">{deadline(p)}</span></div>
                  <div className="stack" style={{ gap: 10 }}>
                    <Progress tone={i === 0 && status === 'all' && !query ? 'onInk' : 'solid'} value={m.used} label={t('projects.hoursUsed')} />
                    <div className="row between num"><span>{f.hours(m.logged)} <span className="muted">/ {f.hours(m.planned)}</span></span><span>{f.percent(m.used)}</span></div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      {creating && <ProjectForm onClose={() => setCreating(false)} />}
    </>
  );
}
