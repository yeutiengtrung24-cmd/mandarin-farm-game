import React from 'react';
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { cn } from '@/lib/utils';

type BloomDialogContentProps = React.ComponentProps<typeof DialogContent>;

export const BloomDialogContent: React.FC<BloomDialogContentProps> = ({
  className,
  children,
  ...rest
}) => {
  return (
    <DialogContent
      className={cn('bloom-dialog max-h-[90vh] overflow-y-auto', className)}
      {...rest}
    >
      {children}
    </DialogContent>
  );
};

export { DialogDescription, DialogFooter, DialogHeader, DialogTitle };
export default BloomDialogContent;
