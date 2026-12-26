import { cloneElement, useId, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  label: string;
  side?: 'top' | 'right';
  children: ReactElement<Record<string, unknown>>;
}
/** Text hint on hover and keyboard focus, rendered above every surface. */
export function Tooltip({ label, side = 'top', children }: TooltipProps) {
  const [spot, setSpot] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const timer = useRef(0);
  const id = useId();
  const show = (element: Element, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!element.isConnected) return;
      const box = element.getBoundingClientRect();
      if (side === 'right') setSpot({ x: box.right + 10, y: box.top + box.height / 2, below: false });
      else {
        const below = box.top < 48;
        setSpot({ x: Math.min(window.innerWidth - 60, Math.max(60, box.left + box.width / 2)), y: below ? box.bottom + 8 : box.top - 8, below });
      }
    }, delay);
  };
  const hide = () => { window.clearTimeout(timer.current); setSpot(null); };
  const chain = (name: string, own: (event: never) => void) => (event: never) => {
    (children.props[name] as ((e: never) => void) | undefined)?.(event);
    own(event);
  };
  return (
    <>
      {cloneElement(children, {
        'aria-describedby': spot ? id : undefined,
        onPointerEnter: chain('onPointerEnter', (e: React.PointerEvent) => { if (e.pointerType === 'mouse') show(e.currentTarget, side === 'right' ? 60 : 320); }),
        onPointerLeave: chain('onPointerLeave', hide),
        onPointerDown: chain('onPointerDown', hide),
        onFocus: chain('onFocus', (e: React.FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) show(e.currentTarget, 0); }),
        onBlur: chain('onBlur', hide),
      })}
      {spot && createPortal(
        <div id={id} role="tooltip" className={`tooltip tooltip-${side}${spot.below ? ' is-below' : ''}`} style={{ left: spot.x, top: spot.y }}>{label}</div>,
        document.body,
      )}
    </>
  );
}
