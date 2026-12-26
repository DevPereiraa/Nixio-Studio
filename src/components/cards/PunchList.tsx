import type { TimeRecord } from '@/types';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useFormat } from '@/hooks/useFormat';
import type { MessageKey } from '@/i18n';

/** Vertical timeline of a day's punches. */
export function PunchList({ record, live }: { record: TimeRecord; live?: boolean }) {
  const { t } = usePreferences();
  const f = useFormat();
  const rows: { key: string; label: MessageKey; at: number | null; note?: string }[] = [{ key: 'in', label: 'myTime.entry', at: record.in }];
  record.breaks.forEach((b, i) => {
    rows.push({ key: `s${i}`, label: 'myTime.breakStarted', at: b.start });
    if (b.end !== null) rows.push({ key: `e${i}`, label: 'myTime.breakEnded', at: b.end, note: f.duration(b.end - b.start) });
  });
  if (record.out !== null) rows.push({ key: 'out', label: 'myTime.exit', at: record.out });
  else if (!live) rows.push({ key: 'out', label: 'myTime.exit', at: null });
  return (
    <ol className="punches">
      {rows.map((r) => (
        <li key={r.key} className={r.at === null ? 'is-missing' : undefined}>
          <span className="grow">{t(r.label)}{r.note && <span className="muted"> · {r.note}</span>}</span>
          <time className="num">{f.time(r.at)}</time>
        </li>
      ))}
      {live && <li className="is-now"><span className="grow">{t('myTime.now')}</span></li>}
    </ol>
  );
}
