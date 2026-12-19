import type { ButtonHTMLAttributes, Ref } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const button = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white hover:bg-primary-hover',
        outline: 'border border-line bg-surface hover:bg-subtle',
        ghost: 'text-secondary hover:bg-subtle hover:text-ink',
        danger: 'bg-red-600 text-white hover:bg-red-700',
        link: 'h-auto! px-0! text-primary-hover hover:underline underline-offset-4',
      },
      size: { md: 'h-9 px-3.5', sm: 'h-8 px-2.5 text-[13px]', lg: 'h-11 px-5', icon: 'size-9' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof button> & { asChild?: boolean; loading?: boolean; ref?: Ref<HTMLButtonElement> };

export function Button({
  className,
  variant,
  size,
  asChild,
  loading,
  children,
  disabled,
  type = 'button',
  ...props
}: Props) {
  const classes = cn(button({ variant, size }), className);
  if (asChild)
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  return (
    <button type={type} className={classes} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
