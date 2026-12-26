import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';

export function EmptyState({ icon: Icon, title, body, action }: { icon?: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      {Icon && <span className="empty-icon"><Icon size={20} strokeWidth={1.5} aria-hidden /></span>}
      <strong>{title}</strong>
      {body && <p className="muted">{body}</p>}
      {action}
    </div>
  );
}
export function Skeleton({ height = 16, width = '100%', radius }: { height?: number | string; width?: number | string; radius?: number }) {
  return <span className="skeleton" style={{ height, width, borderRadius: radius }} />;
}
export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  const t = useT();
  return (
    <div className="stack md" role="status" aria-label={t('common.loading')}>
      {Array.from({ length: rows }, (_, i) => (
        <div className="row" key={i}><Skeleton width={36} height={36} radius={99} /><Skeleton height={14} width={`${68 - (i % 4) * 9}%`} /></div>
      ))}
    </div>
  );
}
export function Progress({ value, label, tone = 'solid' }: { value: number; label: string; tone?: 'solid' | 'onInk' }) {
  const ratio = Math.min(1, Math.max(0, value));
  return (
    <div className={`progress progress-${tone}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}
