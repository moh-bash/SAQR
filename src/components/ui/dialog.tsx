import * as React from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import {X} from 'lucide-react';
import {cn} from '@/lib/utils/cn';

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

interface DialogPanelProps extends React.ComponentPropsWithoutRef<typeof RadixDialog.Content> {
  hideCloseButton?: boolean;
}

export const DialogPanel = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Content>,
  DialogPanelProps
>(({className, children, hideCloseButton = false, ...props}, ref) => (
  <RadixDialog.Portal>
    <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px]" />
    <RadixDialog.Content
      ref={ref}
      className={cn(
        'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-popover p-6 text-popover-foreground focus:outline-none',
        className,
      )}
      {...props}
    >
      {children}
      {!hideCloseButton && (
        <RadixDialog.Close
          aria-label="Close dialog"
          className="absolute end-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <X className="h-4 w-4" />
        </RadixDialog.Close>
      )}
    </RadixDialog.Content>
  </RadixDialog.Portal>
));
DialogPanel.displayName = 'DialogPanel';

export function DialogHeader({className, ...props}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mb-4 space-y-1 pe-6', className)} {...props} />;
}

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({className, ...props}, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn('font-display text-base font-semibold tracking-tight text-foreground', className)}
    {...props}
  />
));
DialogTitle.displayName = 'DialogTitle';

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({className, ...props}, ref) => (
  <RadixDialog.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
DialogDescription.displayName = 'DialogDescription';
