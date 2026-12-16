import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium', {
  variants: {
    variant: {
      default: 'bg-laranja-100 text-laranja-600',
      marinho: 'bg-marinho-50 text-marinho',
      outline: 'border text-muted-foreground',
      verde: 'bg-green-50 text-green-700',
      vermelho: 'bg-red-50 text-red-700',
      cinza: 'bg-slate-100 text-slate-600',
    },
  },
  defaultVariants: { variant: 'default' },
})

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
