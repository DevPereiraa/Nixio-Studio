import type { Shift, TimeRecord } from '@/types';
import { useFormat } from '@/hooks/useFormat';
import { clamp } from '@/utils/misc';

/** One day drawn on a time axis: planned shift behind, worked spans in front, breaks as gaps. */
export function DayBar({ record, shifts, now, label }: { record: TimeRecord | null; shifts: Shift[]; now: number | null; label: string }) {
  const f = useFormat();
  const start = record?.in ?? record?.breaks[0]?.start ?? null;
  const end = record?.out ?? now ?? record?.breaks[record.breaks.length - 1]?.end ?? null;
  const points = [...shifts.flatMap((s) => [s.start, s.end]), ...[start, end].filter((x): x is number => x !== null)];
  const from = Math.floor((Math.min(...(points.length ? points : [480])) - 30) / 120) * 120;
  const to = Math.ceil((Math.max(...(points.length ? points : [1080])) + 30) / 120) * 120;
  const pos = (m: number) => clamp(((m - from) / (to - from)) * 100, 0, 100);
  const spans: [number, number][] = [];
  if (record && start !== null && end !== null) {
    let cursor = start;
    for (const b of record.breaks) { spans.push([cursor, b.start]); cursor = b.end ?? end; }
    if (cursor < end) spans.push([cursor, end]);
  }
  const ticks = Array.from({ length: (to - from) / 120 + 1 }, (_, i) => from + i * 120);
  return (
    <div className="day-bar" role="img" aria-label={label}>
      <div className="day-bar-track">
        {shifts.map((s) => <i key={s.id} className="day-bar-plan hatch" style={{ left: `${pos(s.start)}%`, width: `${pos(s.end) - pos(s.start)}%` }} />)}
        {spans.map(([a, b], i) => <i key={i} className="day-bar-work" style={{ left: `${pos(a)}%`, width: `${Math.max(0.4, pos(b) - pos(a))}%` }} />)}
        {now !== null && <i className="day-bar-now" style={{ left: `${pos(now)}%` }} />}
      </div>
      <div className="day-bar-axis" aria-hidden>{ticks.map((m, i) => <span key={m} className={ticks.length > 6 && i % 2 ? 'is-minor' : undefined} style={{ left: `${pos(m)}%` }}>{f.twelve ? `${(m / 60) % 12 || 12}${(m / 60) % 24 < 12 ? 'a' : 'p'}` : String((m / 60) % 24).padStart(2, '0')}</span>)}</div>
    </div>
  );
}
