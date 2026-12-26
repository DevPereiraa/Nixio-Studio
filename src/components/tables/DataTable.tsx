import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';
import { cx } from '@/utils/misc';
import { IconButton } from '../ui/Button';
import { EmptyState, SkeletonRows } from '../ui/States';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  align?: 'end';
  /** Leads the card when the table collapses on small screens. */
  primary?: boolean;
  /** Dropped on medium widths to keep the table from scrolling. */
  secondary?: boolean;
  actions?: boolean;
}
interface DataTableProps<T> {
  label: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  initialSort?: { key: string; desc?: boolean };
  pageSize?: number;
  loading?: boolean;
  empty?: ReactNode;
}
export function DataTable<T>({ label, rows, columns, rowKey, onRowClick, initialSort, pageSize = 12, loading, empty }: DataTableProps<T>) {
  const t = useT();
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);
  const sorted = useMemo(() => {
    const get = columns.find((c) => c.key === sort?.key)?.sort;
    if (!get) return rows;
    const direction = sort?.desc ? -1 : 1;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      return (typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y)) * direction;
    });
  }, [rows, columns, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = sorted.slice(current * pageSize, (current + 1) * pageSize);

  if (loading) return <SkeletonRows rows={Math.min(8, pageSize)} />;
  if (!rows.length) return <>{empty ?? <EmptyState title={t('common.emptyTitle')} body={t('common.emptyBody')} />}</>;
  return (
    <div className="table-wrap">
      <table className={cx('table', onRowClick && 'is-clickable')} aria-label={label}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cx(c.align === 'end' && 'is-end', c.secondary && 'is-secondary')} aria-sort={sort?.key === c.key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
                {c.sort ? (
                  <button type="button" aria-label={t('common.sortBy', { name: c.header })} onClick={() => { setSort({ key: c.key, desc: sort?.key === c.key ? !sort.desc : false }); setPage(0); }}>
                    {c.header}
                    {sort?.key === c.key ? (sort.desc ? <ArrowDown size={13} /> : <ArrowUp size={13} />) : <ChevronsUpDown size={13} className="sort-idle" />}
                  </button>
                ) : c.actions ? <span className="sr-only">{c.header}</span> : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={rowKey(row)} tabIndex={onRowClick ? 0 : undefined} onClick={onRowClick && (() => onRowClick(row))}
              onKeyDown={onRowClick && ((e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onRowClick(row); })}>
              {columns.map((c) => (
                <td key={c.key} data-label={c.header} className={cx(c.align === 'end' && 'is-end num', c.primary && 'is-primary', c.secondary && 'is-secondary', c.actions && 'is-actions')}
                  onClick={c.actions ? (e) => e.stopPropagation() : undefined}>{c.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {pages > 1 && (
        <div className="row between table-foot">
          <span className="muted num">{t('common.pageOf', { from: current * pageSize + 1, to: Math.min(sorted.length, (current + 1) * pageSize), total: sorted.length })}</span>
          <div className="row">
            <IconButton icon={ChevronLeft} size="sm" variant="filled" label={t('common.previous')} disabled={!current} onClick={() => setPage(current - 1)} />
            <IconButton icon={ChevronRight} size="sm" variant="filled" label={t('common.next')} disabled={current >= pages - 1} onClick={() => setPage(current + 1)} />
          </div>
        </div>
      )}
    </div>
  );
}
