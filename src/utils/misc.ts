/** Stable string hash used to derive repeatable mock variation. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return h >>> 0;
}

export const between = (seed: string, min: number, max: number): number => min + (hash(seed) % (max - min + 1));
export const uid = (prefix: string): string => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ');

/** Accent- and case-insensitive text matching. */
export const normalize = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const matches = (text: string, query: string): boolean => normalize(text).includes(normalize(query));

export function groupBy<T>(items: T[], key: (item: T) => string): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const item of items) (groups[key(item)] ??= []).push(item);
  return groups;
}
