import { useEffect, useMemo, useState } from 'react'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import { CheckCircle2, ListChecks } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { PrazoTexto, TipoIcone, estaAtrasada } from '@/components/Comuns'
import { useAuth } from '@/hooks/useAuth'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { traduzirErro, useInvalidar } from '@/hooks/useDados'
import { supabase } from '@/lib/supabase'
import type { TarefaCompleta } from '@/lib/tipos'
import { cn } from '@/lib/utils'

interface ColunaInfo { id: string; nome: string; projeto_id: string; cor: string | null; e_concluida: boolean | null }

/** Kanban que junta tarefas de vários projetos, agrupando pelas etapas de mesmo nome. */
export function KanbanEtapas({
  tarefas, etapas, colunas, checklist,
}: {
  tarefas: TarefaCompleta[]
  etapas: string[]
  colunas: ColunaInfo[]
  checklist?: Map<string, { feitos: number; total: number }>
}) {
  const { eAdmin } = useAuth()
  const invalidar = useInvalidar()
  const [itens, setItens] = useState(tarefas)
  const [arrastando, setArrastando] = useState<TarefaCompleta | null>(null)
  useEffect(() => setItens(tarefas), [tarefas])

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  )

  const corDa = useMemo(() => {
    const m = new Map<string, { cor: string | null; concluida: boolean }>()
    colunas.forEach((c) => !m.has(c.nome) && m.set(c.nome, { cor: c.cor, concluida: !!c.e_concluida }))
    return m
  }, [colunas])

  async function aoSoltar(e: DragEndEvent) {
    setArrastando(null)
    const etapa = e.over?.id as string | undefined
    const t = itens.find((x) => x.id === e.active.id)
    if (!etapa || !t || (t.coluna_nome ?? 'Sem etapa') === etapa) return
    const destino = colunas.find((c) => c.projeto_id === t.projeto_id && c.nome === etapa)
    if (!destino) return toast.error(`O projeto "${t.projeto_nome}" não tem a etapa "${etapa}".`)
    setItens((xs) => xs.map((x) => (x.id === t.id ? { ...x, coluna_id: destino.id, coluna_nome: etapa, e_concluida: !!destino.e_concluida } : x)))
    const { error } = await supabase.from('tarefas').update({ coluna_id: destino.id }).eq('id', t.id!)
    if (error) {
      toast.error(traduzirErro(error.message))
      setItens(tarefas)
    }
    invalidar('tarefas')
  }

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={pointerWithin}
      onDragStart={(e: DragStartEvent) => setArrastando(itens.find((t) => t.id === e.active.id) ?? null)}
      onDragEnd={aoSoltar}
      onDragCancel={() => setArrastando(null)}
    >
      <div className="flex gap-3 overflow-x-auto pb-4">
        {etapas.map((etapa) => {
          const lista = itens
            .filter((t) => (t.coluna_nome ?? 'Sem etapa') === etapa)
            .sort((a, b) => (a.prazo ?? '9').localeCompare(b.prazo ?? '9') || (a.hora_inicio ?? '').localeCompare(b.hora_inicio ?? ''))
          return (
            <Coluna key={etapa} etapa={etapa} cor={corDa.get(etapa)?.cor} concluida={corDa.get(etapa)?.concluida} total={lista.length} habilitada={eAdmin}>
              {lista.map((t) => <CartaoArrastavel key={t.id} t={t} podeArrastar={eAdmin} checklist={checklist?.get(t.id!)} />)}
            </Coluna>
          )
        })}
      </div>
      <DragOverlay>{arrastando ? <Cartao t={arrastando} checklist={checklist?.get(arrastando.id!)} sobreposto /> : null}</DragOverlay>
    </DndContext>
  )
}

function Coluna({ etapa, cor, concluida, total, habilitada, children }: {
  etapa: string; cor?: string | null; concluida?: boolean; total: number; habilitada: boolean; children: React.ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa, disabled: !habilitada })
  return (
    <div className="flex w-72 shrink-0 flex-col rounded-xl bg-slate-100/80">
      <div className="flex items-center gap-2 px-3 pb-2 pt-3">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cor ?? '#CBD5E1' }} />
        <span className="flex-1 truncate text-sm font-semibold text-marinho">{etapa}</span>
        {concluida && <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
        <span className="text-xs text-muted-foreground">{total}</span>
      </div>
      <div ref={setNodeRef} className={cn('flex min-h-[120px] flex-1 flex-col gap-2 px-2 pb-2 transition-colors', isOver && 'rounded-lg bg-laranja-50')}>
        {children}
        {total === 0 && <div className="rounded-md border border-dashed border-slate-300 px-2 py-4 text-center text-xs text-muted-foreground">Nada aqui</div>}
      </div>
    </div>
  )
}

function CartaoArrastavel({ t, podeArrastar, checklist }: { t: TarefaCompleta; podeArrastar: boolean; checklist?: { feitos: number; total: number } }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: t.id!, disabled: !podeArrastar })
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={cn(isDragging && 'opacity-30')}>
      <Cartao t={t} checklist={checklist} />
    </div>
  )
}

function Cartao({ t, checklist, sobreposto }: { t: TarefaCompleta; checklist?: { feitos: number; total: number }; sobreposto?: boolean }) {
  const { abrir } = usePainelTarefa()
  const atrasada = estaAtrasada(t)
  return (
    <div
      onClick={() => abrir(t.id!)}
      className={cn(
        'cursor-pointer rounded-lg border bg-white p-2.5 text-sm shadow-sm transition hover:border-laranja-500/40',
        atrasada && 'border-l-2 border-l-red-500',
        sobreposto && 'rotate-1 shadow-lg',
      )}
    >
      <div className="mb-1 truncate text-[11px] text-muted-foreground">{[t.cliente_nome, t.loja_nome].filter(Boolean).join(' · ')}</div>
      <div className="flex items-start gap-1.5">
        <TipoIcone tipo={t.tipo} className="mt-0.5" />
        <span className={cn('font-medium leading-snug text-marinho', t.e_concluida && 'text-muted-foreground line-through')}>{t.titulo}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        {(t.prazo || t.data_inicio) && <PrazoTexto t={t} />}
        {checklist && checklist.total > 0 && (
          <span className={cn('flex items-center gap-1', checklist.feitos === checklist.total && 'text-green-700')}>
            <ListChecks className="h-3 w-3" /> {checklist.feitos}/{checklist.total}
          </span>
        )}
        {t.prioridade === 'alta' && <Badge variant="vermelho">Alta</Badge>}
        {t.responsavel_nome && (
          <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-marinho text-[10px] font-semibold text-white" title={t.responsavel_nome}>
            {t.responsavel_nome.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>
    </div>
  )
}
