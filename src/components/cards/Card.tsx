import type { ReactNode } from 'react';
import { cx } from '@/utils/misc';

interface CardProps {
  title?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  tone?: 'default' | 'soft' | 'ink';
  className?: string;
  children?: ReactNode;
}
export function Card({ title, subtitle, action, tone = 'default', className, children }: CardProps) {
  return (
    <section className={cx('card', `card-${tone}`, className)}>
      {(title || action) && (
        <header className="card-head">
          <div className="stack grow">
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
/** One figure with its label; the building block for every indicator row. */
export function Stat({ label, value, note, size = 'md' }: { label: string; value: ReactNode; note?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={`stat stat-${size}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value num">{value}</strong>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}
export function StatStrip({ children }: { children: ReactNode }) {
  return <section className="card stat-strip">{children}</section>;
}
