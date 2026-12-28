import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  backTo,
  backLabel = 'Quay lại',
  actions,
  className,
}) => {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 md:mb-8', className)}>
      {backTo && (
        <Link
          to={backTo}
          className="focus-ring inline-flex w-fit items-center gap-1.5 rounded-full px-1 text-sm font-bold text-el-ink-soft transition-colors hover:text-el-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 max-w-3xl">
          {eyebrow && (
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-el-accent-strong">
              {eyebrow}
            </p>
          )}
          <h1 className="font-display text-[28px] font-extrabold leading-[1.12] tracking-tight text-el-ink sm:text-[34px] lg:text-[38px]">
            {title}
          </h1>
          {description && (
            <p className="mt-2.5 max-w-2xl text-sm font-medium leading-relaxed text-el-ink-soft sm:text-[15px]">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
