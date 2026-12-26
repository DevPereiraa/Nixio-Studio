import { Tooltip } from '../ui/Tooltip';

export interface HourBar { key: string; label: string; value: number; planned: number; hint: string; current?: boolean }
/** Compact bars where the hatched outline is the plan and the solid fill is what was registered. */
export function HourBars({ bars, label, height = 180, sparse }: { bars: HourBar[]; label: string; height?: number; /** Long labels: show one in three on small screens. */ sparse?: boolean }) {
  const max = Math.max(1, ...bars.map((b) => Math.max(b.value, b.planned)));
  return (
    <ul className={sparse ? 'hour-bars hour-bars-sparse' : 'hour-bars'} aria-label={label} style={{ height }}>
      {bars.map((b) => (
        <Tooltip key={b.key} label={b.hint}>
          <li tabIndex={0} aria-label={b.hint} className={b.current ? 'is-current' : undefined}>
            <span className="hour-bars-plot">
              <i className="hour-bars-plan hatch" style={{ height: `${(b.planned / max) * 100}%` }} />
              <i className="hour-bars-fill" style={{ height: `${(b.value / max) * 100}%` }} />
            </span>
            <span className="hour-bars-label">{b.label}</span>
          </li>
        </Tooltip>
      ))}
    </ul>
  );
}
