import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, startOfMonth, startOfWeek } from 'date-fns';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';
import { useFormat } from '@/hooks/useFormat';
import { clock24, fromKey, parseTime, toKey } from '@/utils/date';
import { cx, matches } from '@/utils/misc';
import { IconButton } from '../ui/Button';
import { Popover } from '../ui/Popover';

interface FieldProps {
  label: string;
  error?: string | null;
  hint?: string;
  optional?: boolean;
  span?: boolean;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
}
export function Field({ label, error, hint, optional, span, children }: FieldProps) {
  const id = useId();
  const t = useT();
  const note = error || hint;
  return (
    <div className={cx('field', span && 'is-span', error && 'has-error')}>
      <label htmlFor={id}>{label}{optional && <span className="field-optional">{t('common.optional')}</span>}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <span id={`${id}-note`} className="field-note" role={error ? 'alert' : undefined}>{note}</span>}
    </div>
  );
}

export const Input = ({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) => <input className={cx('input', className)} autoComplete="off" {...rest} />;
export const Textarea = ({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className={cx('input textarea', className)} rows={3} {...rest} />;

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const t = useT();
  return (
    <div className="search-input">
      <Search size={16} strokeWidth={1.75} aria-hidden />
      <input type="text" role="searchbox" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} />
      {value && <button type="button" aria-label={t('common.clear')} onClick={() => onChange('')}><X size={14} /></button>}
    </div>
  );
}

export interface Option { value: string; label: string; hint?: string }
interface SelectProps {
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  placeholder?: string;
  className?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}
/** Listbox select with keyboard support; adds a filter once the list gets long. */
export function Select({ value, options, onChange, id, label, placeholder, className, ...aria }: SelectProps) {
  const t = useT();
  const anchor = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const searchable = options.length > 9;
  const shown = query ? options.filter((o) => matches(o.label, query)) : options;
  const current = options.find((o) => o.value === value);

  const toggle = (next: boolean) => {
    if (next) { setQuery(''); setActive(Math.max(0, options.findIndex((o) => o.value === value))); }
    setOpen(next);
  };
  const choose = (option: Option | undefined) => {
    if (!option) return;
    onChange(option.value);
    setOpen(false);
    anchor.current?.focus();
  };
  useEffect(() => { if (open) list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  const onKey = (event: KeyboardEvent) => {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); toggle(true); }
      return;
    }
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => Math.min(shown.length - 1, i + 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    if (event.key === 'Enter' || (event.key === ' ' && !searchable)) { event.preventDefault(); choose(shown[active]); }
    if (event.key === 'Tab') setOpen(false);
  };
  return (
    <div className={cx('select', className)} onKeyDown={onKey}>
      <button ref={anchor} id={id} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={label ? `${label}: ${current?.label ?? placeholder ?? ''}` : undefined} className="input select-trigger" onClick={() => toggle(!open)} {...aria}>
        <span className={cx('truncate', !current && 'is-placeholder')}>{current?.label ?? placeholder ?? ''}</span>
        <ChevronDown size={15} aria-hidden />
      </button>
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} matchWidth className="select-panel">
        {searchable && (
          <div className="select-search">
            <Search size={15} aria-hidden />
            <input autoFocus value={query} placeholder={t('common.search')} aria-label={t('common.search')} onChange={(e) => { setQuery(e.target.value); setActive(0); }} />
          </div>
        )}
        <div ref={list} id={listId} role="listbox" className="select-list">
          {shown.map((option, i) => (
            <div key={option.value} role="option" aria-selected={option.value === value} data-active={i === active || undefined} className="select-option"
              onPointerMove={() => setActive(i)} onClick={() => choose(option)}>
              <span className="grow truncate">{option.label}</span>
              {option.hint && <span className="muted">{option.hint}</span>}
              {option.value === value && <Check size={15} aria-hidden />}
            </div>
          ))}
          {!shown.length && <p className="select-none muted">{t('common.emptyTitle')}</p>}
        </div>
      </Popover>
    </div>
  );
}

interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  min?: string;
  max?: string;
  clearable?: boolean;
  placeholder?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}
/** Calendar picker that follows the app language rather than the browser's. */
export function DateField({ value, onChange, id, label, min, max, clearable, placeholder, ...aria }: DateFieldProps) {
  const t = useT();
  const f = useFormat();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(value ? fromKey(value) : new Date()));
  const days = eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) });
  const names = f.weekdays('narrow');
  const shown = value ? f.date(value, 'medium') : placeholder ?? '';
  return (
    <div className="select">
      <button ref={anchor} id={id} type="button" className="input select-trigger" aria-haspopup="dialog" aria-expanded={open} aria-label={label ? `${label}: ${shown}` : undefined}
        onClick={() => { setMonth(startOfMonth(value ? fromKey(value) : new Date())); setOpen(!open); }} {...aria}>
        <span className={cx('truncate', !value && 'is-placeholder')}>{shown}</span>
        <Calendar size={15} strokeWidth={1.75} aria-hidden />
      </button>
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} className="calendar">
        <div className="row between calendar-head">
          <IconButton icon={ChevronLeft} size="sm" label={t('common.previousMonth')} onClick={() => setMonth(addMonths(month, -1))} />
          <strong>{f.date(month, 'month')}</strong>
          <IconButton icon={ChevronRight} size="sm" label={t('common.nextMonth')} onClick={() => setMonth(addMonths(month, 1))} />
        </div>
        <div className="calendar-grid" aria-hidden>{[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d}>{names[d]}</span>)}</div>
        <div className="calendar-grid">
          {days.map((day) => {
            const key = toKey(day);
            return (
              <button key={key} type="button" disabled={(!!min && key < min) || (!!max && key > max)} aria-label={f.date(key, 'long')} aria-pressed={key === value}
                className={cx(day.getMonth() !== month.getMonth() && 'is-outside', key === toKey(new Date()) && 'is-today')}
                onClick={() => { onChange(key); setOpen(false); anchor.current?.focus(); }}>{day.getDate()}</button>
            );
          })}
        </div>
        {clearable && value && <button type="button" className="calendar-clear" onClick={() => { onChange(''); setOpen(false); }}>{t('common.clear')}</button>}
      </Popover>
    </div>
  );
}

/** Free-typed time that normalises to HH:mm on blur ("9", "930" and "9h30" all work). */
export function TimeField({ value, onChange, ...rest }: { value: string; onChange: (value: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <Input inputMode="numeric" placeholder="09:00" maxLength={5} className="num" value={value} {...rest} onChange={(e) => onChange(e.target.value)}
      onBlur={() => {
        const digits = /^\d{3,4}$/.test(value.trim()) ? `${value.trim().slice(0, -2)}:${value.trim().slice(-2)}` : value;
        const minutes = parseTime(digits);
        if (minutes !== null) onChange(minutes === 1440 ? '24:00' : clock24(minutes));
      }} />
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (checked: boolean) => void; label: string; hint?: string }) {
  const id = useId();
  return (
    <div className="toggle-row">
      <div className="stack grow"><span id={id} className="toggle-label">{label}</span>{hint && <span className="muted">{hint}</span>}</div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id} className="toggle" onClick={() => onChange(!checked)}><i /></button>
    </div>
  );
}

export function WeekdayPicker({ value, onChange, label }: { value: number[]; onChange: (days: number[]) => void; label: string }) {
  const f = useFormat();
  const short = f.weekdays('short');
  const long = f.weekdays('long');
  return (
    <div className="weekday-picker" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5, 6, 0].map((day) => (
        <button key={day} type="button" aria-pressed={value.includes(day)} aria-label={long[day]}
          onClick={() => onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day].sort())}>{short[day].replace('.', '')}</button>
      ))}
    </div>
  );
}

export function PeoplePicker({ value, options, onChange, label }: { value: string[]; options: Option[]; onChange: (ids: string[]) => void; label: string }) {
  return (
    <div className="people-picker" role="group" aria-label={label}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}>
            {on && <Check size={13} aria-hidden />}{o.label}
          </button>
        );
      })}
    </div>
  );
}
