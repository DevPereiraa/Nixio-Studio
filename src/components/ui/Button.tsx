import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '@/utils/misc';
import { Tooltip } from './Tooltip';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'onInk';
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}
export function Button({ variant = 'secondary', size = 'md', icon: Icon, children, className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={cx('btn', `btn-${variant}`, `btn-${size}`, className)} {...rest}>
      {Icon && <Icon size={size === 'sm' ? 15 : 17} strokeWidth={1.75} aria-hidden />}
      {children && <span>{children}</span>}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: 'plain' | 'filled';
  size?: 'sm' | 'md';
  ref?: Ref<HTMLButtonElement>;
  badge?: boolean;
}
export function IconButton({ icon: Icon, label, variant = 'plain', size = 'md', className, badge, ...rest }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <button type="button" aria-label={label} className={cx('icon-btn', `icon-btn-${variant}`, `icon-btn-${size}`, className)} {...rest}>
        <Icon size={size === 'sm' ? 16 : 18} strokeWidth={1.75} aria-hidden />
        {badge && <i className="icon-btn-badge" />}
      </button>
    </Tooltip>
  );
}
