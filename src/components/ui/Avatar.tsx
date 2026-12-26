import type { Employee } from '@/types';
import { cx, hash } from '@/utils/misc';

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};
export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  return (
    <span className={cx('avatar', `avatar-tone-${hash(name) % 4}`, className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }} aria-hidden>
      {initials(name)}
    </span>
  );
}
export function AvatarStack({ people, max = 4, size = 28 }: { people: Employee[]; max?: number; size?: number }) {
  const rest = people.length - max;
  return (
    <span className="avatar-stack" title={people.map((p) => p.name).join(', ')}>
      {people.slice(0, max).map((p) => <Avatar key={p.id} name={p.name} size={size} />)}
      {rest > 0 && <span className="avatar avatar-more num" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>+{rest}</span>}
    </span>
  );
}
export function Person({ name, detail, size = 36 }: { name: string; detail?: string; size?: number }) {
  return (
    <span className="row person">
      <Avatar name={name} size={size} />
      <span className="stack person-text">
        <span className="truncate person-name">{name}</span>
        {detail && <span className="truncate person-detail">{detail}</span>}
      </span>
    </span>
  );
}
