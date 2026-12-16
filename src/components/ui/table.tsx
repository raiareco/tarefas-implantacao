import * as React from 'react'
import { cn } from '@/lib/utils'

export const Table = ({ className, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
  <div className="w-full overflow-x-auto rounded-lg border">
    <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
  </div>
)
export const THead = (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className="bg-muted/60 text-left text-xs text-muted-foreground" {...props} />
)
export const TBody = (props: React.HTMLAttributes<HTMLTableSectionElement>) => <tbody {...props} />
export const TR = ({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn('border-t first:border-t-0 transition-colors', className)} {...props} />
)
export const TH = ({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={cn('h-9 px-3 font-medium whitespace-nowrap', className)} {...props} />
)
export const TD = ({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('px-3 py-2 align-middle', className)} {...props} />
)
