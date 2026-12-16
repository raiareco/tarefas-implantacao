import { cn } from '@/lib/utils'

export function Marca({ compacta, className }: { compacta?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-marinho">
        <svg viewBox="0 0 32 32" className="h-5 w-5">
          <path d="M8 16.5l5 5L24 10.5" stroke="#F97316" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {!compacta && (
        <div className="leading-tight">
          <div className="text-sm font-semibold text-marinho">Implantação</div>
          <div className="text-[11px] text-muted-foreground">Tarefas e cronogramas</div>
        </div>
      )}
    </div>
  )
}
