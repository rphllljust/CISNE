import { cn } from '@/shared/lib/cn';

import './status-badge.css';

type BadgeTone =
  | 'blue'
  | 'orange'
  | 'green'
  | 'red'
  | 'gray'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted';

const toneClassMap: Record<BadgeTone, string> = {
  blue: 'badge-blue',
  orange: 'badge-orange',
  green: 'badge-green',
  red: 'badge-red',
  gray: 'badge-gray',
  info: 'badge-blue',
  success: 'badge-green',
  warning: 'badge-orange',
  danger: 'badge-red',
  muted: 'badge-gray'
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
}

export function StatusBadge({ label, tone = 'gray', className }: StatusBadgeProps): React.JSX.Element {
  return <span className={cn('badge', toneClassMap[tone], className)}>{label}</span>;
}
