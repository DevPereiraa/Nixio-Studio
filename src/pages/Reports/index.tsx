import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChartNoAxesColumn, Download } from 'lucide-react';
import { Card, Stat } from '@/components/cards/Card';
import { RankBars } from '@/components/charts/RankBars';
import { ReportChart } from '@/components/charts/ReportChart';
import { Select } from '@/components/forms/fields';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useExport } from '@/hooks/useExport';
import { useFormat } from '@/hooks/useFormat';
import { useSimulatedLoad } from '@/hooks/useSimulatedLoad';
import { periodRange, type ReportPeriod } from '@/services/reports';
import { REPORT_KINDS, useReport, type ReportKind, type TableRow } from './useReport';

const PERIODS: [ReportPeriod, 'p7' | 'p30' | 'pMonth' | 'p12w'][] = [['7d', 'p7'], ['30d', 'p30'], ['month', 'pMonth'], ['12w', 'p12w']];

export default function Reports() {
  const { t, tx } = usePreferences();
  const { data, view } = useWorkspace();
  const f = useFormat();
  const exportCsv = useExport();
  const [params, setParams] = useSearchParams();
  const requested = params.get('report') as ReportKind;
  const kind = REPORT_KINDS.includes(requested) ? requested : 'workingHours';
  const [period, setPeriod] = useState<ReportPeriod>('30d');
  const [department, setDepartment] = useState('');
  const loading = useSimulatedLoad(`${kind}${period}${department}`, 320);
  const model = useReport(kind, period, department);
  const [from, to] = periodRange(period, view.today);
  const title = t(`reports.${kind}`);
  return (
    <>
      <PageHeader title={t('nav.reports')} description={t('reports.description')}>
        <Button icon={Download} onClick={() => exportCsv(`nixio-${title.toLowerCase().replace(/\s+/g, '-')}-${from}-${to}`, [model.table.first, ...model.table.headers], model.empty ? [] : model.table.rows.map((r) => [r.name, ...r.cells.map((c) => c.text)]))}>{t('common.exportCsv')}</Button>
      </PageHeader>
      <Tabs variant="line" label={t('reports.type')} value={kind} onChange={(report) => setParams({ report }, { replace: true })} items={REPORT_KINDS.map((k) => ({ value: k, label: t(`reports.${k}`) }))} />
      <div className="toolbar" style={{ marginTop: 20 }}>
        <Tabs label={t('common.period')} value={period} onChange={setPeriod} items={PERIODS.map(([value, key]) => ({ value, label: t(`reports.${key}`) }))} />
        <Select label={t('common.department')} value={department} onChange={setDepartment} options={[{ value: '', label: t('common.allDepartments') }, ...data.departments.map((d) => ({ value: d.id, label: tx(d.name) }))]} />
        <span className="muted push num">{f.range(from, to)}</span>
      </div>
      {!loading && model.empty ? <Card><EmptyState icon={ChartNoAxesColumn} title={t('reports.empty')} body={t('reports.emptyBody')} /></Card> : (
        <div className="report-grid">
          <Card className="report-main" title={title}>
            <div className="report-stats">{model.stats.map((s) => <Stat key={s.label} label={s.label} value={loading ? <Skeleton width={90} height={30} /> : s.value} note={loading ? undefined : s.note} />)}</div>
            {loading || !model.chart ? <Skeleton height={340} radius={18} /> : <ReportChart {...model.chart} label={`${title}, ${f.range(from, to)}`} />}
          </Card>
          <Card tone="soft" className="report-rank" title={model.rank.title}>{loading ? <Skeleton height={320} radius={18} /> : <RankBars rows={model.rank.rows} />}</Card>
          <Card className="report-table" title={model.table.title}>
            <DataTable<TableRow> key={kind} label={model.table.title} rows={model.table.rows} rowKey={(r) => r.key} loading={loading} pageSize={10} initialSort={{ key: 'c0', desc: true }}
              columns={[{ key: 'name', header: model.table.first, primary: true, sort: (r) => r.name, render: (r) => <span className="person-name">{r.name}</span> },
                ...model.table.headers.map((header, i) => ({ key: `c${i}`, header, align: 'end' as const, sort: (r: TableRow) => r.cells[i].value, render: (r: TableRow) => r.cells[i].text }))]} />
          </Card>
        </div>
      )}
    </>
  );
}
