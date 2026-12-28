import React from 'react';
import { cn } from '@/lib/utils';

interface PaperCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'solid' | 'soft';
  tape?: 'gold' | 'coral' | 'violet' | false;
  tapeClassName?: string;
}

export const PaperCard: React.FC<PaperCardProps> = ({
  variant = 'solid',
  tape = false,
  tapeClassName,
  className,
  children,
  ...rest
}) => {
  const tapeClass =
    tape === 'coral' ? 'tape tape-coral' : tape === 'violet' ? 'tape tape-violet' : 'tape';

  return (
    <div
      className={cn(
        variant === 'solid' ? 'paper-card' : 'paper-card-soft',
        className,
      )}
      {...rest}
    >
      {tape && (
        <span
          aria-hidden="true"
          className={cn(tapeClass, 'left-6 -top-2.5', tapeClassName)}
        />
      )}
      {children}
    </div>
  );
};

export default PaperCard;
