import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '@/utils/misc';

interface PopoverProps {
  anchor: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  align?: 'start' | 'end';
  matchWidth?: boolean;
  className?: string;
  children: ReactNode;
}
/** Floating surface anchored to an element. Flips, stays in the viewport, closes on outside click and Escape. */
export function Popover({ anchor, open, onClose, align = 'start', matchWidth, className, children }: PopoverProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' });
  const close = useRef(onClose);
  close.current = onClose;

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const box = anchor.current?.getBoundingClientRect();
      const node = panel.current;
      if (!box || !node) return;
      const width = matchWidth ? Math.max(box.width, 160) : node.offsetWidth;
      const height = node.offsetHeight;
      const below = window.innerHeight - box.bottom;
      const top = below < height + 16 && box.top > below ? Math.max(8, box.top - height - 6) : box.bottom + 6;
      const left = align === 'end' ? box.right - width : box.left;
      setStyle({ top: Math.min(top, Math.max(8, window.innerHeight - height - 8)), left: Math.min(Math.max(8, left), window.innerWidth - width - 8), width: matchWidth ? width : undefined });
    };
    place();
    const observer = new ResizeObserver(place);
    if (panel.current) observer.observe(panel.current);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, align, matchWidth, anchor]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !anchor.current?.contains(target)) close.current();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close.current();
      anchor.current?.focus();
    };
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open, anchor]);

  if (!open) return null;
  return createPortal(<div ref={panel} className={cx('popover', className)} style={style}>{children}</div>, document.body);
}
