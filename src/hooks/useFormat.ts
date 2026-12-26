import { useMemo } from 'react';
import type { DateKey } from '@/types';
import { LANGS } from '@/i18n';
import { usePreferences } from '@/contexts/PreferencesContext';
import { clock24, fromKey } from '@/utils/date';

const STYLES = {
  short: { day: 'numeric', month: 'short' },
  medium: { day: 'numeric', month: 'short', year: 'numeric' },
  long: { weekday: 'long', day: 'numeric', month: 'long' },
  weekday: { weekday: 'short' },
  weekdayDay: { weekday: 'short', day: 'numeric', month: 'short' },
  month: { month: 'long', year: 'numeric' },
  day: { day: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;
export type DateStyle = keyof typeof STYLES;

/** Locale-aware formatting for every date, time and number shown in the interface. */
export function useFormat() {
  const { prefs } = usePreferences();
  const { language, timeFormat } = prefs;
  return useMemo(() => {
    const tag = LANGS.find((l) => l.code === language)!.tag;
    const twelve = timeFormat === '12h' || (timeFormat === 'auto' && language === 'en');
    const unit = language === 'en' ? 'm' : 'min';
    const toDate = (value: DateKey | Date) => (value instanceof Date ? value : value.length === 10 ? fromKey(value) : new Date(value));
    const number = (value: number, digits = 0) => new Intl.NumberFormat(tag, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

    const time = (minutes: number | null | undefined): string => {
      if (minutes === null || minutes === undefined) return '—';
      if (!twelve) return clock24(minutes);
      const total = Math.floor(minutes) % 1440;
      const hour = Math.floor(total / 60);
      return `${hour % 12 || 12}:${String(total % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
    };
    const duration = (minutes: number | null | undefined, signed = false): string => {
      if (minutes === null || minutes === undefined) return '—';
      const total = Math.abs(Math.trunc(minutes));
      const sign = total === 0 ? '' : minutes < 0 ? '−' : signed ? '+' : '';
      const h = Math.floor(total / 60);
      const m = total % 60;
      if (!h) return `${sign}${m}${unit}`;
      return `${sign}${number(h)}h${m ? ` ${String(m).padStart(2, '0')}${unit}` : ''}`;
    };
    const relative = (iso: string, now: Date = new Date()): string => {
      const seconds = (new Date(iso).getTime() - now.getTime()) / 1000;
      const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto', style: 'short' });
      const abs = Math.abs(seconds);
      if (abs < 60) return rtf.format(0, 'second');
      if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
      if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
      return rtf.format(Math.round(seconds / 86400), 'day');
    };
    return {
      tag, twelve, number, time, duration, relative,
      percent: (ratio: number) => new Intl.NumberFormat(tag, { style: 'percent', maximumFractionDigits: 0 }).format(ratio),
      hours: (minutes: number, digits = 0) => `${number(minutes / 60, digits)}h`,
      date: (value: DateKey | Date, style: DateStyle = 'medium') => new Intl.DateTimeFormat(tag, STYLES[style]).format(toDate(value)),
      range: (from: DateKey, to: DateKey) => new Intl.DateTimeFormat(tag, STYLES.short).formatRange(fromKey(from), fromKey(to)),
      dateTime: (iso: string) => {
        const d = new Date(iso);
        return `${new Intl.DateTimeFormat(tag, STYLES.short).format(d)}, ${time(d.getHours() * 60 + d.getMinutes())}`;
      },
      /** Weekday names indexed by `Date.getDay()`. */
      weekdays: (style: 'short' | 'long' | 'narrow' = 'short') =>
        Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(tag, { weekday: style }).format(new Date(2023, 0, 1 + i))),
    };
  }, [language, timeFormat]);
}
export type Formatter = ReturnType<typeof useFormat>;
