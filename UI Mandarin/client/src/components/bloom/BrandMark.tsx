import React from 'react';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
  markClassName?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  compact = false,
  className,
  markClassName,
}) => {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid h-10 w-10 shrink-0 place-items-center rounded-[14px] border-2 border-el-border-strong bg-el-surface-solid shadow-[0_3px_0_var(--el-border)]',
          markClassName,
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <path
            d="M24 7c4.6 0 8.3 3.7 8.3 8.3 0 2.1-.8 4-2.1 5.4 2.5-1.1 5.3-1.1 7.8.2 4 2 5.6 6.9 3.6 10.9-2 4-6.9 5.6-10.9 3.6-1.5-.8-2.7-1.9-3.5-3.3.4 2.3 0 4.7-1.2 6.8-2 4-6.9 5.6-10.9 3.6-4-2-5.6-6.9-3.6-10.9 1.1-2.2 3-3.8 5.2-4.6-2.3-.2-4.5-1.3-6.1-3.2-2.5-3.2-1.9-7.8 1.3-10.3 3.2-2.5 7.8-1.9 10.3 1.3 1 1.3 1.6 2.8 1.8 4.3.2-3.4 2.1-6.3 5-7.7-1.6-.5-3.3-.8-5-.8Z"
            fill="var(--el-accent)"
            stroke="var(--el-accent-strong)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="23" r="5.2" fill="var(--yt-gold)" stroke="var(--el-ink)" strokeWidth="2" />
          <path
            d="M24 28v6m0-2c2.6-1.6 5.2-1.9 7.8-.8m-7.8.8c-2.6-1.6-5.2-1.9-7.8-.8"
            fill="none"
            stroke="var(--yt-truc)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="min-w-0 leading-none">
        <span className="font-display block truncate text-[19px] font-extrabold tracking-tight text-el-ink">
          Yêu Tiếng Trung
        </span>
        {!compact && (
          <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
            Từng bước nhỏ, lớn lên mỗi ngày
          </span>
        )}
      </span>
    </div>
  );
};

export default BrandMark;
