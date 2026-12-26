import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Timer, Trash2 } from 'lucide-react';
import { Card, Stat, StatStrip } from '@/components/cards/Card';
import { HourBars } from '@/components/charts/HourBars';
import { NotFound } from '@/components/layout/NotFound';
import { LogTimeForm } from '@/components/modals/LogTimeForm';
import { ProjectForm } from '@/components/modals/ProjectForm';
import { Avatar, Person } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState, Progress } from '@/components/ui/States';
import { ProjectBadge } from '@/components/ui/StatusBadge';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { projectMetrics, projectWeeks } from '@/services/projectMetrics';
import { useDeadline } from './useDeadline';

export default function ProjectDetails() {
  const { id } = useParams();
  const { t, tx } = usePreferences();
  const { data, view, actions } = useWorkspace();
  const { confirm, toast } = useFeedback();
  const f = useFormat();
  const navigate = useNavigate();
  const deadline = useDeadline();
  const [dialog, setDialog] = useState<'edit' | 'log' | null>(null);
  const project = view.project(id);
  if (!project) return <NotFound />;
  const m = projectMetrics(view, project);
  const lead = view.employee(project.leadId);
  const weeks = projectWeeks(view, project.id);
  const hasWeeks = weeks.some((w) => w.minutes > 0);
  const entries = data.projectEntries.filter((e) => e.projectId === project.id).sort((a, b) => b.date.localeCompare(a.date));
  const people = data.employees.map((e) => ({ employee: e, minutes: view.projectMinutes(project.id, undefined, undefined, e.id) })).filter((x) => x.minutes > 0 || project.memberIds.includes(x.employee.id)).sort((a, b) => b.minutes - a.minutes);
  const max = Math.max(1, ...people.map((p) => p.minutes));

  const remove = async () => {
    if (!(await confirm({ title: t('projects.removeTitle', { name: tx(project.name) }), body: t('projects.removeBody'), confirmLabel: t('common.remove') }))) return;
    navigate('/projects', { replace: true });
    actions.removeProject(project.id);
    toast(t('projects.removed'), tx(project.name), 'info');
  };
  const removeEntry = async (entryId: string) => {
    if (!(await confirm({ title: t('projects.entryRemoveTitle'), body: t('projects.entryRemoveBody'), confirmLabel: t('common.remove') }))) return;
    actions.removeProjectEntry(entryId);
    toast(t('projects.entryRemoved'), undefined, 'info');
  };
  return (
    <>
      <header className="page-head">
        <div className="stack" style={{ maxWidth: 640 }}>
          <div className="row" style={{ marginBottom: 8 }}><ProjectBadge status={project.status} /><span className="muted num">{deadline(project)}</span></div>
          <h1>{tx(project.name)}</h1>
          <p className="page-desc">{tx(project.description)}</p>
        </div>
        <div className="page-actions">
          <IconButton icon={Trash2} variant="filled" label={t('common.remove')} onClick={remove} />
          <Button icon={Pencil} onClick={() => setDialog('edit')}>{t('common.edit')}</Button>
          <Button variant="primary" icon={Timer} onClick={() => setDialog('log')}>{t('projects.logTime')}</Button>
        </div>
      </header>
      <StatStrip>
        <Stat label={t('projects.logged')} value={f.hours(m.logged)} />
        <Stat label={t('projects.planned')} value={f.hours(m.planned)} />
        <Stat label={t('projects.remaining')} value={f.hours(Math.max(0, m.planned - m.logged))} />
        <Stat label={t('projects.start')} value={f.date(project.startDate, 'short')} />
        <Stat label={t('projects.due')} value={f.date(project.dueDate, 'short')} />
      </StatStrip>
      <div className="split">
        <div className="stack lg">
          <Card title={t('projects.logged12')}>
            {hasWeeks ? <HourBars sparse height={210} label={t('projects.logged12')} bars={weeks.map((w, i) => ({ key: w.start, value: w.minutes, planned: 0, current: i === weeks.length - 1, label: f.date(w.start, 'short'), hint: `${f.range(w.start, w.end)}: ${f.duration(w.minutes)}` }))} />
              : <EmptyState title={t('projects.noAllocation')} />}
          </Card>
          <Card title={t('projects.entries')} subtitle={t('projects.entriesSub')}>
            {entries.length ? (
              <ul className="list">{entries.map((e) => { const who = view.employee(e.employeeId); return (
                <li key={e.id} className="list-row"><Avatar name={who?.name ?? '?'} /><span className="stack grow" style={{ gap: 0 }}><span>{tx(e.note)}</span><span className="person-detail">{who?.name}, {f.date(e.date, 'short')}</span></span><strong className="num person-name">{f.duration(e.minutes)}</strong><IconButton icon={Trash2} size="sm" label={t('common.remove')} onClick={() => removeEntry(e.id)} /></li>
              ); })}</ul>
            ) : <EmptyState icon={Timer} title={t('projects.noEntries')} body={t('projects.noEntriesBody')} />}
          </Card>
        </div>
        <div className="stack lg">
          <Card tone="ink" title={t('projects.progress')}>
            <strong className="figure-xl num">{f.percent(m.used)}</strong>
            <div className="stack" style={{ gap: 8, marginTop: 20 }}>
              <div className="row between"><span className="muted">{t('projects.hoursUsed')}</span><span className="num">{f.percent(m.used)}</span></div>
              <Progress tone="onInk" value={m.used} label={t('projects.hoursUsed')} />
              <div className="row between" style={{ marginTop: 10 }}><span className="muted">{t('projects.timeElapsed')}</span><span className="num">{f.percent(m.elapsed)}</span></div>
              <Progress tone="onInk" value={m.elapsed} label={t('projects.timeElapsed')} />
            </div>
            {(project.status === 'active' || project.status === 'onHold') && <p className="muted" style={{ marginTop: 18 }}>{t(`projects.${m.pace}`)}</p>}
          </Card>
          <Card title={t('projects.allocation')} subtitle={t('reports.p12w')}>
            {lead && <Link to={`/team/${lead.id}`} className="lead-row"><Person name={lead.name} detail={t('projects.lead')} /></Link>}
            {people.length ? <ul className="stack" style={{ gap: 16 }}>{people.map(({ employee, minutes }) => (
              <li key={employee.id}><Link to={`/team/${employee.id}`} className="stack" style={{ gap: 7 }}><span className="row between"><span className="truncate person-name">{employee.name}</span><span className="num muted">{f.hours(minutes)}</span></span><Progress value={minutes / max} label={employee.name} /></Link></li>
            ))}</ul> : <EmptyState title={t('projects.noMembersYet')} />}
          </Card>
        </div>
      </div>
      {dialog === 'edit' && <ProjectForm project={project} onClose={() => setDialog(null)} />}
      {dialog === 'log' && <LogTimeForm project={project} onClose={() => setDialog(null)} />}
    </>
  );
}
