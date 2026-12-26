import { useMemo } from 'react';
import type { Series } from '@/components/charts/ReportChart';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { buildReport, projectRows, type Bucket, type PersonRow, type ReportPeriod } from '@/services/reports';
import { sum } from '@/utils/misc';

export type ReportKind = 'workingHours' | 'attendance' | 'overtime' | 'productivity' | 'projectHours' | 'timeBalance';
export const REPORT_KINDS: ReportKind[] = ['workingHours', 'attendance', 'overtime', 'productivity', 'projectHours', 'timeBalance'];

export interface TableRow { key: string; name: string; cells: { value: number; text: string }[] }
export interface ReportModel {
  stats: { label: string; value: string; note?: string }[];
  chart: { data: Record<string, string | number>[]; series: Series[]; format: (v: number) => string; axis?: (v: number) => string; zero?: boolean; domain?: [number, number | 'auto'] } | null;
  rank: { title: string; rows: { key: string; label: string; value: number; display: string }[] };
  table: { title: string; first: string; headers: string[]; rows: TableRow[] };
  empty: boolean;
}

/** Turns the shared dataset into what each report shows. */
export function useReport(kind: ReportKind, period: ReportPeriod, department: string): ReportModel {
  const { t, tx } = usePreferences();
  const { view, data } = useWorkspace();
  const f = useFormat();
  const report = useMemo(() => buildReport(view, period, department), [view, period, department]);

  return useMemo<ReportModel>(() => {
    const { total, buckets, people, weekly } = report;
    const point = (b: Bucket, values: Record<string, number>) => ({ label: f.date(b.from, 'short'), title: weekly ? f.range(b.from, b.to) : f.date(b.from, 'weekdayDay'), ...values });
    const dur = (v: number) => ({ value: v, text: f.duration(v) });
    const signed = (v: number) => ({ value: v, text: f.duration(v, true) });
    const count = (v: number) => ({ value: v, text: f.number(v) });
    const pct = (a: number, b: number) => ({ value: b ? a / b : 0, text: b ? f.percent(a / b) : '—' });
    const hoursAxis = (v: number) => f.hours(v);
    const rank = (value: (p: PersonRow) => number, display: (v: number) => string) => people.map((p) => ({ key: p.employee.id, label: p.employee.name, value: value(p), display: display(value(p)) })).filter((r) => r.value !== 0).sort((a, b) => b.value - a.value);
    const table = (headers: string[], cells: (p: PersonRow) => TableRow['cells']) => ({ title: t('reports.byPerson'), first: t('common.employee'), headers, rows: people.map((p) => ({ key: p.employee.id, name: p.employee.name, cells: cells(p) })) });
    const settledDays = total.onTime + total.late;
    const empty = !total.worked && !total.expectedDays;

    switch (kind) {
      case 'workingHours': return {
        empty,
        stats: [{ label: t('reports.worked'), value: f.hours(total.worked) }, { label: t('reports.expected'), value: f.hours(total.expected) }, { label: t('reports.avgPerDay'), value: f.duration(settledDays ? total.worked / settledDays : 0) }],
        chart: { data: buckets.map((b) => point(b, { worked: b.worked, expected: b.expected })), format: f.duration, axis: hoursAxis, series: [{ key: 'worked', label: t('reports.worked'), kind: 'bar', tone: 1 }, { key: 'expected', label: t('reports.expected'), kind: 'line', tone: 2, dashed: true }] },
        rank: { title: t('reports.byPerson'), rows: rank((p) => p.worked, (v) => f.hours(v)) },
        table: table([t('reports.worked'), t('reports.expected'), t('timesheets.regular'), t('reports.overtime')], (p) => [dur(p.worked), dur(p.expected), dur(p.regular), dur(p.overtime)]),
      };
      case 'attendance': return {
        empty,
        stats: [{ label: t('reports.rate'), value: total.expectedDays ? f.percent(settledDays / total.expectedDays) : '—' }, { label: t('reports.lateDays'), value: f.number(total.late) }, { label: t('reports.absentDays'), value: f.number(total.absent) }],
        chart: { data: buckets.map((b) => point(b, { onTime: b.onTime, late: b.late, absent: b.absent, leave: b.leave })), format: f.number, series: [
          { key: 'onTime', label: t('reports.onTime'), kind: 'bar', tone: 1, stack: 'a' }, { key: 'late', label: t('presence.late'), kind: 'bar', tone: 2, stack: 'a' }, { key: 'absent', label: t('presence.absent'), kind: 'bar', tone: 4, stack: 'a' }, { key: 'leave', label: t('reports.leave'), kind: 'bar', tone: 'hatch', stack: 'a' }] },
        rank: { title: t('reports.lateDays'), rows: rank((p) => p.late, (v) => f.number(v)) },
        table: table([t('reports.days'), t('reports.onTime'), t('reports.lateDays'), t('reports.absentDays'), t('reports.rate')], (p) => [count(p.expectedDays), count(p.onTime), count(p.late), count(p.absent), pct(p.onTime + p.late, p.expectedDays)]),
      };
      case 'overtime': return {
        empty: empty || !total.overtime,
        stats: [{ label: t('reports.totalOvertime'), value: f.duration(total.overtime) }, { label: t('reports.peopleOvertime'), value: f.number(people.filter((p) => p.overtime >= 1).length) }, { label: t('reports.shareOvertime'), value: total.worked ? new Intl.NumberFormat(f.tag, { style: 'percent', maximumFractionDigits: 1 }).format(total.overtime / total.worked) : '—' }],
        chart: { data: buckets.map((b) => point(b, { overtime: b.overtime })), format: f.duration, axis: hoursAxis, series: [{ key: 'overtime', label: t('reports.overtime'), kind: 'bar', tone: 1 }] },
        rank: { title: t('reports.byPerson'), rows: rank((p) => p.overtime, (v) => f.duration(v)) },
        table: table([t('reports.overtime'), t('reports.worked'), t('reports.share')], (p) => [dur(p.overtime), dur(p.worked), pct(p.overtime, p.worked)]),
      };
      case 'productivity': {
        const projectTime = (id: string) => sum(data.projects.map((p) => view.projectMinutes(p.id, report.from, report.to, id)));
        const onProjects = new Map(people.map((p) => [p.employee.id, Math.min(p.worked, projectTime(p.employee.id))]));
        const byDept = data.departments.map((d) => { const list = people.filter((p) => p.employee.departmentId === d.id); return { d, worked: sum(list.map((p) => p.worked)), expected: sum(list.map((p) => p.expected)) }; }).filter((x) => x.expected);
        return {
          empty,
          stats: [{ label: t('reports.utilization'), value: total.expected ? f.percent(total.worked / total.expected) : '—', note: t('reports.utilizationNote') }, { label: t('reports.onProjects'), value: total.worked ? f.percent(sum([...onProjects.values()]) / total.worked) : '—' }, { label: t('reports.avgPerDay'), value: f.duration(settledDays ? total.worked / settledDays : 0) }],
          chart: { data: buckets.filter((b) => b.expected).map((b) => point(b, { utilization: b.worked / b.expected })), format: f.percent, domain: [0, 'auto'], series: [{ key: 'utilization', label: t('reports.utilization'), kind: 'area', tone: 1 }] },
          rank: { title: t('reports.byDepartment'), rows: byDept.map((x) => ({ key: x.d.id, label: tx(x.d.name), value: x.worked / x.expected, display: f.percent(x.worked / x.expected) })).sort((a, b) => b.value - a.value) },
          table: table([t('reports.worked'), t('reports.expected'), t('reports.utilization'), t('reports.onProjects')], (p) => [dur(p.worked), dur(p.expected), pct(p.worked, p.expected), pct(onProjects.get(p.employee.id) ?? 0, p.worked)]),
        };
      }
      case 'projectHours': {
        const rows = projectRows(view, report);
        const all = sum(rows.map((r) => r.minutes));
        const named = rows.filter((r) => r.projectId);
        const name = (id: string | null) => (id ? tx(view.project(id)?.name) : t('reports.internal'));
        return {
          empty: !all,
          stats: [{ label: t('reports.onProjects'), value: f.hours(sum(named.map((r) => r.minutes))) }, { label: t('reports.projectsWithHours'), value: f.number(named.length) }, { label: t('reports.topProject'), value: named[0] ? view.project(named[0].projectId)?.code ?? '' : '—', note: named[0] ? name(named[0].projectId) : undefined }],
          chart: { data: rows.map((r) => ({ label: r.projectId ? view.project(r.projectId)?.code ?? '' : t('reports.internal'), title: name(r.projectId), hours: r.minutes })), format: f.duration, axis: hoursAxis, series: [{ key: 'hours', label: t('common.hours'), kind: 'bar', tone: 1 }] },
          rank: { title: t('reports.share'), rows: rows.map((r) => ({ key: r.projectId ?? 'internal', label: name(r.projectId), value: r.minutes, display: f.percent(r.minutes / all) })) },
          table: { title: t('reports.byProject'), first: t('common.project'), headers: [t('common.hours'), t('reports.share'), t('projects.planned')], rows: rows.map((r) => ({ key: r.projectId ?? 'internal', name: name(r.projectId), cells: [dur(r.minutes), pct(r.minutes, all), r.projectId ? count(view.project(r.projectId)?.plannedHours ?? 0) : { value: 0, text: '—' }] })) },
        };
      }
      case 'timeBalance': return {
        empty,
        stats: [{ label: t('reports.net'), value: f.duration(total.balance, true) }, { label: t('reports.credit'), value: f.duration(total.overtime, true) }, { label: t('reports.debit'), value: f.duration(-total.deficit) }],
        chart: { data: buckets.map((b) => point(b, { credit: b.overtime, debit: -b.deficit })), zero: true, format: (v) => f.duration(v, true), axis: (v) => f.hours(v), series: [{ key: 'credit', label: t('reports.credit'), kind: 'bar', tone: 1, stack: 'b' }, { key: 'debit', label: t('reports.debit'), kind: 'bar', tone: 'hatch', stack: 'b' }] },
        rank: { title: t('reports.byPerson'), rows: rank((p) => p.balance, (v) => f.duration(v, true)) },
        table: table([t('reports.credit'), t('reports.debit'), t('reports.net')], (p) => [signed(p.overtime), signed(-p.deficit), signed(p.balance)]),
      };
    }
  }, [report, kind, t, tx, f, view, data]);
}
