import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode, type Ref } from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { Popover } from './Popover';

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  hint?: string;
  selected?: boolean;
  disabled?: boolean;
  separated?: boolean;
  onSelect: () => void;
}
interface MenuProps {
  label: string;
  items: MenuItem[];
  align?: 'start' | 'end';
  header?: ReactNode;
  trigger: (props: { ref: Ref<HTMLButtonElement>; onClick: (event: React.MouseEvent) => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu' }) => ReactElement;
}
export function Menu({ label, items, align = 'end', header, trigger }: MenuProps) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      {trigger({
        ref: anchor,
        onClick: (event) => { event.stopPropagation(); setOpen((v) => !v); },
        'aria-expanded': open, 'aria-haspopup': 'menu',
      })}
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} align={align} className="menu">
        {header}
        <MenuList label={label} items={items} onClose={() => { setOpen(false); anchor.current?.focus(); }} />
      </Popover>
    </>
  );
}

function MenuList({ label, items, onClose }: { label: string; items: MenuItem[]; onClose: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true }); }, []);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Tab') { event.preventDefault(); onClose(); return; }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const buttons = [...list.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    const index = buttons.indexOf(document.activeElement as HTMLElement);
    buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
  };
  return (
    <div role="menu" aria-label={label} ref={list} onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
      {items.map((item) => (
        <button key={item.label} type="button" role="menuitem" disabled={item.disabled} className={`menu-item${item.separated ? ' is-separated' : ''}`}
          onClick={() => { onClose(); item.onSelect(); }}>
          {item.icon && <item.icon size={16} strokeWidth={1.75} aria-hidden />}
          <span className="grow truncate">{item.label}</span>
          {item.hint && <span className="muted">{item.hint}</span>}
          {item.selected && <Check size={15} aria-hidden />}
        </button>
      ))}
    </div>
  );
}
