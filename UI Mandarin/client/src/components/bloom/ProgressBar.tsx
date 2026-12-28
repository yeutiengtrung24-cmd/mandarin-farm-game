import React from 'react';
import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: 'accent' | 'success' | 'violet' | 'gold';
  className?: string;
  trackClassName?: string;
  label?: string;
}

const TONE_CLASS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  accent: 'bg-el-accent',
  success: 'bg-status-success',
  violet: 'bg-el-accent-2',
  gold: 'bg-[var(--yt-gold)]',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  tone = 'accent',
  className,
  trackClassName,
  label,
}) => {
  const safeMax = max <= 0 ? 1 : max;
  const percent = Math.min(100, Math.max(0, (value / safeMax) * 100));

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.min(value, safeMax)}
      aria-label={label ?? 'Tiến độ'}
      className={cn(
        'relative h-2.5 w-full overflow-hidden rounded-full border border-el-border bg-el-surface-inset',
        trackClassName,
        className,
      )}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-500 ease-out',
          TONE_CLASS[tone],
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};

export default ProgressBar;
