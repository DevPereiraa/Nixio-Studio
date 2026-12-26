import type { LucideIcon } from 'lucide-react';
import type { KeyboardEvent } from 'react';

export interface TabItem<T extends string> { value: T; label: string; icon?: LucideIcon; count?: number }
interface TabsProps<T extends string> {
  label: string;
  value: T;
  items: TabItem<T>[];
  onChange: (value: T) => void;
  variant?: 'segmented' | 'line';
  iconOnly?: boolean;
}
export function Tabs<T extends string>({ label, value, items, onChange, variant = 'segmented', iconOnly }: TabsProps<T>) {
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = (items.findIndex((i) => i.value === value) + step + items.length) % items.length;
    onChange(items[index].value);
    (event.currentTarget.children[index] as HTMLElement).focus();
  };
  return (
    <div role="tablist" aria-label={label} className={`tabs tabs-${variant}`} onKeyDown={onKey}>
      {items.map((item) => (
        <button key={item.value} type="button" role="tab" aria-selected={item.value === value} tabIndex={item.value === value ? 0 : -1}
          aria-label={iconOnly ? item.label : undefined} title={iconOnly ? item.label : undefined} onClick={() => onChange(item.value)}>
          {item.icon && <item.icon size={16} strokeWidth={1.75} aria-hidden />}
          {!iconOnly && item.label}
          {item.count !== undefined && <span className="tab-count num">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}
