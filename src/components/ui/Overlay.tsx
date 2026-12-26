import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';
import { IconButton } from './Button';

interface OverlayProps {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'modal' | 'drawer';
  size?: 'sm' | 'md' | 'lg';
  /** When given, the panel becomes a form and the footer can hold its submit button. */
  onSubmit?: () => void;
}
const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';
let openCount = 0;

/** Modal dialog or side panel: traps focus, closes on Escape and backdrop, restores focus. */
export function Overlay({ title, subtitle, onClose, children, footer, variant = 'modal', size = 'md', onSubmit }: OverlayProps) {
  const t = useT();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = panel.current!;
    (node.querySelector<HTMLElement>('[data-autofocus]') ?? node.querySelector<HTMLElement>('.overlay-body input, .overlay-body textarea') ?? node).focus({ preventScroll: true });
    openCount += 1;
    document.documentElement.classList.add('has-overlay');
    const onKey = (event: KeyboardEvent) => {
      const layers = document.querySelectorAll('.overlay-panel');
      if (layers[layers.length - 1] !== node) return;
      if (event.key === 'Escape') close.current();
      if (event.key !== 'Tab') return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openCount -= 1;
      if (!openCount) document.documentElement.classList.remove('has-overlay');
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  const submit = (event: FormEvent) => { event.preventDefault(); event.stopPropagation(); onSubmit?.(); };
  const inner = (
    <>
      <header className="overlay-head">
        <div className="stack grow">
          <h2 id={titleId}>{title}</h2>
          {subtitle && <div className="muted">{subtitle}</div>}
        </div>
        <IconButton icon={X} label={t('common.close')} variant="filled" size="sm" onClick={onClose} />
      </header>
      <div className="overlay-body">{children}</div>
      {footer && <footer className="overlay-foot">{footer}</footer>}
    </>
  );
  return createPortal(
    <div className={`overlay overlay-${variant}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`overlay-panel overlay-${size}`}>
        {onSubmit ? <form noValidate onSubmit={submit}>{inner}</form> : <div className="overlay-form">{inner}</div>}
      </div>
    </div>,
    document.body,
  );
}
