import type { Lang, LText } from '@/types';
import { messages } from './messages';

export const LANGS: { code: Lang; label: string; tag: string }[] = [
  { code: 'en', label: 'English', tag: 'en-US' },
  { code: 'pt', label: 'Português', tag: 'pt-BR' },
  { code: 'es', label: 'Español', tag: 'es-ES' },
];
const INDEX: Record<Lang, 0 | 1 | 2> = { en: 0, pt: 1, es: 2 };

type Messages = typeof messages;
export type MessageKey = { [N in keyof Messages & string]: `${N}.${keyof Messages[N] & string}` }[keyof Messages & string];
export type Params = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: Params) => string;

/**
 * `{name}` is replaced by a parameter; `{n|item|items}` picks singular or plural from `n`.
 */
function interpolate(text: string, params: Params): string {
  return text.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (whole, name: string, one?: string, many?: string) => {
    if (!(name in params)) return whole;
    if (one !== undefined) return Number(params[name]) === 1 ? one : (many ?? '');
    return String(params[name]);
  });
}

export function translate(lang: Lang, key: MessageKey, params?: Params): string {
  const [namespace, name] = key.split('.') as [keyof Messages, string];
  const entry = (messages[namespace] as unknown as Record<string, readonly [string, string, string]>)[name];
  if (!entry) return key;
  const text = entry[INDEX[lang]];
  return params ? interpolate(text, params) : text;
}

export const localize = (lang: Lang, text: LText | undefined | null): string => (!text ? '' : typeof text === 'string' ? text : text[lang]);
