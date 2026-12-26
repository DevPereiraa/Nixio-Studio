import type { ReactElement } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMediaQuery } from '@/hooks/useMediaQuery';

export interface Series { key: string; label: string; kind: 'bar' | 'line' | 'area'; tone: 1 | 2 | 3 | 4 | 'hatch'; stack?: string; dashed?: boolean }
interface ReportChartProps {
  data: Record<string, string | number>[];
  series: Series[];
  format: (value: number) => string;
  axis?: (value: number) => string;
  label: string;
  height?: number;
  zero?: boolean;
  domain?: [number, number | 'auto'];
}
const fill = (tone: Series['tone']) => (tone === 'hatch' ? 'url(#nixio-hatch)' : `var(--c${tone})`);

/** Shared Recharts setup: greyscale fills, quiet axes and one tooltip for every report. */
export function ReportChart({ data, series, format, axis, label, height = 340, zero, domain }: ReportChartProps) {
  const small = useMediaQuery('(max-width: 760px)');
  const bars = series.filter((s) => s.kind === 'bar');
  const lastOfStack = (s: Series) => bars.filter((b) => b.stack === s.stack).at(-1)?.key === s.key;
  const radius = (s: Series): [number, number, number, number] => (!s.stack || lastOfStack(s) ? [6, 6, 0, 0] : [0, 0, 0, 0]);
  return (
    <figure>
      <div className="chart" role="img" aria-label={label}>
        <ResponsiveContainer width="100%" height={small ? 260 : height}>
          <ComposedChart data={data} margin={{ top: 10, right: 6, left: 0, bottom: 0 }} barCategoryGap="28%" barGap={3} stackOffset={zero ? 'sign' : 'none'}>
            <defs><pattern id="nixio-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--surface)" /><line x1="0" y1="0" x2="0" y2="6" stroke="var(--hatch)" strokeWidth="3" /></pattern></defs>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={12} minTickGap={small ? 26 : 14} height={34} />
            <YAxis axisLine={false} tickLine={false} width={small ? 44 : 54} tickFormatter={axis ?? format} tickCount={5} domain={domain} />
            <Tooltip cursor={{ fill: 'var(--surface-3)' }} isAnimationActive={false} content={<Tip series={series} format={format} /> as ReactElement} />
            {zero && <ReferenceLine y={0} stroke="var(--border-strong)" />}
            {series.map((s) => s.kind === 'bar'
              ? <Bar key={s.key} dataKey={s.key} name={s.label} fill={fill(s.tone)} stackId={s.stack} radius={zero ? 4 : radius(s)} maxBarSize={38} animationDuration={450} stroke={s.stack && !zero ? 'var(--surface)' : undefined} strokeWidth={s.stack && !zero ? 1.5 : 0} />
              : s.kind === 'area'
                ? <Area key={s.key} dataKey={s.key} name={s.label} type="monotone" stroke="var(--c1)" strokeWidth={2} fill="var(--c4)" fillOpacity={0.45} animationDuration={450} dot={false} activeDot={{ r: 4, fill: 'var(--c1)', stroke: 'var(--surface)', strokeWidth: 2 }} connectNulls />
                : <Line key={s.key} dataKey={s.key} name={s.label} type="monotone" stroke={`var(--c${s.tone === 'hatch' ? 2 : s.tone})`} strokeWidth={2} strokeDasharray={s.dashed ? '5 5' : undefined} dot={false} activeDot={{ r: 4, stroke: 'var(--surface)', strokeWidth: 2 }} animationDuration={450} connectNulls />)}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {series.length > 1 && <ul className="legend" style={{ marginTop: 16 }}>{series.map((s) => <li key={s.key}><i className={s.kind === 'line' ? 'swatch swatch-line' : `swatch${s.tone === 'hatch' ? ' hatch' : ''}`} style={s.kind === 'line' || s.tone === 'hatch' ? undefined : { background: fill(s.tone) }} />{s.label}</li>)}</ul>}
    </figure>
  );
}

interface TipProps { active?: boolean; payload?: { dataKey?: string | number; value?: number; payload?: Record<string, string | number> }[]; series: Series[]; format: (value: number) => string }
function Tip({ active, payload, series, format }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <strong>{payload[0].payload?.title}</strong>
      {series.map((s) => { const item = payload.find((p) => p.dataKey === s.key); return item?.value === undefined || item.value === null ? null : <div key={s.key}><span>{s.label}</span><b className="num">{format(item.value)}</b></div>; })}
    </div>
  );
}
