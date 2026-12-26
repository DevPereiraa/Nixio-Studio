/** Horizontal ranking with the value written beside each bar. */
export function RankBars({ rows, limit = 8 }: { rows: { key: string; label: string; value: number; display: string }[]; limit?: number }) {
  const max = Math.max(1e-6, ...rows.map((r) => Math.abs(r.value)));
  return (
    <ul className="rank">
      {rows.slice(0, limit).map((r) => (
        <li key={r.key}>
          <span className="row between"><span className="truncate">{r.label}</span><span className="num person-name">{r.display}</span></span>
          <i className={r.value < 0 ? 'hatch' : undefined} style={{ width: `${Math.max(1, (Math.abs(r.value) / max) * 100)}%` }} />
        </li>
      ))}
    </ul>
  );
}
