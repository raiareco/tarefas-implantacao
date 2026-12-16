import { useMemo } from 'react'
import { addDays, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Vazio, TipoIcone, estaAtrasada } from '@/components/Comuns'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { deISO, diferencaDias, hojeISO, paraISO } from '@/lib/datas'
import type { TarefaCompleta } from '@/lib/tipos'
import { cn } from '@/lib/utils'

const DIA = 30

export function LinhaDoTempo({ tarefas }: { tarefas: TarefaCompleta[] }) {
  const { abrir } = usePainelTarefa()
  const comData = tarefas.filter((t) => t.data_inicio || t.prazo)
  const ordenadas = [...comData].sort((a, b) => (a.data_inicio ?? a.prazo!).localeCompare(b.data_inicio ?? b.prazo!) || (a.ordem ?? 0) - (b.ordem ?? 0))

  const { inicio, dias } = useMemo(() => {
    if (!ordenadas.length) return { inicio: hojeISO(), dias: [] as string[] }
    const hoje = hojeISO()
    let min = ordenadas.reduce((m, t) => ((t.data_inicio ?? t.prazo!) < m ? t.data_inicio ?? t.prazo! : m), hoje)
    let max = ordenadas.reduce((m, t) => ((t.prazo ?? t.data_inicio!) > m ? t.prazo ?? t.data_inicio! : m), hoje)
    min = paraISO(addDays(deISO(min)!, -2))
    max = paraISO(addDays(deISO(max)!, 3))
    const n = diferencaDias(min, max) + 1
    return { inicio: min, dias: Array.from({ length: n }, (_, i) => paraISO(addDays(deISO(min)!, i))) }
  }, [ordenadas])

  if (!ordenadas.length) return <Vazio>Nenhum item com data neste projeto.</Vazio>
  const hoje = hojeISO()
  const posHoje = diferencaDias(inicio, hoje)

  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <div className="flex min-w-max">
        {/* nomes */}
        <div className="sticky left-0 z-10 w-64 shrink-0 border-r bg-white">
          <div className="h-12 border-b px-3 py-2 text-xs font-medium text-muted-foreground">Item</div>
          {ordenadas.map((t) => (
            <button key={t.id} onClick={() => abrir(t.id!)} className="flex h-9 w-full items-center gap-2 border-b px-3 text-left text-sm hover:bg-laranja-50/60">
              <TipoIcone tipo={t.tipo} />
              <span className={cn('truncate text-marinho', t.e_concluida && 'text-muted-foreground line-through')}>{t.titulo}</span>
            </button>
          ))}
        </div>
        {/* grade */}
        <div className="relative" style={{ width: dias.length * DIA }}>
          <div className="flex h-12 border-b">
            {dias.map((d) => {
              const dt = deISO(d)!
              const fds = dt.getDay() === 0 || dt.getDay() === 6
              return (
                <div key={d} className={cn('flex shrink-0 flex-col items-center justify-center border-r text-[10px] text-muted-foreground', fds && 'bg-slate-50', d === hoje && 'font-semibold text-primary')} style={{ width: DIA }}>
                  <span className="uppercase">{format(dt, 'EEEEE', { locale: ptBR })}</span>
                  <span>{format(dt, 'dd/MM')}</span>
                </div>
              )
            })}
          </div>
          {ordenadas.map((t) => {
            const ini = t.data_inicio ?? t.prazo!
            const fim = t.prazo ?? t.data_inicio!
            const left = diferencaDias(inicio, ini) * DIA
            const width = (diferencaDias(ini, fim) + 1) * DIA
            const atrasada = estaAtrasada(t)
            return (
              <div key={t.id} className="relative h-9 border-b">
                <div className="absolute inset-0 flex">
                  {dias.map((d) => {
                    const dt = deISO(d)!
                    return <div key={d} className={cn('shrink-0 border-r border-slate-100', (dt.getDay() === 0 || dt.getDay() === 6) && 'bg-slate-50')} style={{ width: DIA }} />
                  })}
                </div>
                <button
                  onClick={() => abrir(t.id!)}
                  title={t.titulo ?? ''}
                  className={cn(
                    'absolute top-1.5 h-6 rounded-md px-1.5 text-left text-[11px] font-medium text-white shadow-sm',
                    t.e_concluida ? 'bg-green-500/70' : atrasada ? 'bg-red-500' : t.tipo === 'reuniao' ? 'bg-marinho' : 'bg-primary',
                  )}
                  style={{ left: left + 2, width: width - 4 }}
                >
                  <span className="block truncate">{width > 60 ? t.titulo : ''}</span>
                </button>
              </div>
            )
          })}
          {posHoje >= 0 && posHoje < dias.length && (
            <div className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-primary/70" style={{ left: posHoje * DIA + DIA / 2 }} />
          )}
        </div>
      </div>
    </div>
  )
}
