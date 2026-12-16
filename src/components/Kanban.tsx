import { useEffect, useMemo, useState } from 'react'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, closestCorners, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent, type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, ArrowRight, CheckCircle2, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Confirmar, PrazoTexto, TipoIcone, estaAtrasada } from '@/components/Comuns'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { useAuth } from '@/hooks/useAuth'
import { traduzirErro, useInvalidar, useSalvar } from '@/hooks/useDados'
import { supabase } from '@/lib/supabase'
import type { Coluna, TarefaCompleta } from '@/lib/tipos'
import { cn } from '@/lib/utils'

const SEM_COLUNA = '__sem_coluna'

export function Kanban({ projetoId, colunas, tarefas }: { projetoId: string; colunas: Coluna[]; tarefas: TarefaCompleta[] }) {
  const { eAdmin } = useAuth()
  const invalidar = useInvalidar()
  const [itens, setItens] = useState<TarefaCompleta[]>(tarefas)
  const [arrastando, setArrastando] = useState<TarefaCompleta | null>(null)
  useEffect(() => setItens(tarefas), [tarefas])

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  )

  const temSemColuna = itens.some((t) => !t.coluna_id || !colunas.some((c) => c.id === t.coluna_id))
  const colunasVisiveis = useMemo(
    () => [...(temSemColuna ? [{ id: SEM_COLUNA, nome: 'Sem coluna', cor: '#CBD5E1', e_concluida: false } as Coluna] : []), ...colunas],
    [colunas, temSemColuna],
  )

  const colunaDe = (t: TarefaCompleta) => (t.coluna_id && colunas.some((c) => c.id === t.coluna_id) ? t.coluna_id : SEM_COLUNA)
  const porColuna = (id: string) => itens.filter((t) => colunaDe(t) === id).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))

  function acharColuna(id: string): string | null {
    if (colunasVisiveis.some((c) => c.id === id)) return id
    const t = itens.find((x) => x.id === id)
    return t ? colunaDe(t) : null
  }

  function onDragStart(e: DragStartEvent) {
    setArrastando(itens.find((t) => t.id === e.active.id) ?? null)
  }

  function onDragOver(e: DragOverEvent) {
    const { active, over } = e
    if (!over) return
    const de = acharColuna(String(active.id))
    const para = acharColuna(String(over.id))
    if (!de || !para || de === para || para === SEM_COLUNA) return
    // move provisoriamente para a outra coluna (para o card "entrar" nela)
    setItens((xs) => xs.map((t) => (t.id === active.id ? { ...t, coluna_id: para } : t)))
  }

  async function onDragEnd(e: DragEndEvent) {
    setArrastando(null)
    const { active, over } = e
    if (!over) return setItens(tarefas)
    const para = acharColuna(String(over.id))
    if (!para || para === SEM_COLUNA) return setItens(tarefas)

    const destino = porColuna(para).filter((t) => t.id !== active.id)
    let indice = destino.findIndex((t) => t.id === over.id)
    if (indice < 0) indice = destino.length
    const antes = destino[indice - 1]?.ordem
    const depois = destino[indice]?.ordem
    const novaOrdem =
      antes == null && depois == null ? 1 : antes == null ? (depois as number) - 1 : depois == null ? (antes as number) + 1 : ((antes as number) + (depois as number)) / 2

    const original = tarefas.find((t) => t.id === active.id)
    if (original && original.coluna_id === para && original.ordem === novaOrdem) return

    setItens((xs) => xs.map((t) => (t.id === active.id ? { ...t, coluna_id: para, ordem: novaOrdem, e_concluida: colunas.find((c) => c.id === para)?.e_concluida ?? false } : t)))
    const { error } = await supabase.from('tarefas').update({ coluna_id: para, ordem: novaOrdem }).eq('id', String(active.id))
    if (error) {
      toast.error(traduzirErro(error.message))
      setItens(tarefas)
    }
    invalidar('tarefas')
  }

  return (
    <DndContext sensors={sensores} collisionDetection={closestCorners} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {colunasVisiveis.map((c, i) => (
          <ColunaKanban
            key={c.id}
            coluna={c}
            projetoId={projetoId}
            tarefas={porColuna(c.id)}
            podeArrastar={eAdmin}
            colunas={colunas}
            indice={i - (temSemColuna ? 1 : 0)}
          />
        ))}
        {eAdmin && <NovaColuna projetoId={projetoId} proximaOrdem={(colunas.at(-1)?.ordem ?? -1) + 1} />}
      </div>
      <DragOverlay>{arrastando ? <Cartao t={arrastando} sobreposto /> : null}</DragOverlay>
    </DndContext>
  )
}

function ColunaKanban({
  coluna, tarefas, podeArrastar, projetoId, colunas, indice,
}: { coluna: Coluna; tarefas: TarefaCompleta[]; podeArrastar: boolean; projetoId: string; colunas: Coluna[]; indice: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id, disabled: !podeArrastar })
  const { abrirNovoItem } = usePainelTarefa()
  const { eAdmin } = useAuth()
  const real = coluna.id !== SEM_COLUNA

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-xl bg-slate-100/80">
      <div className="relative flex items-center gap-2 px-3 pb-2 pt-3">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: coluna.cor ?? '#94A3B8' }} />
        <span className="flex-1 truncate text-sm font-semibold text-marinho">{coluna.nome}</span>
        {coluna.e_concluida && <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
        <span className="text-xs text-muted-foreground">{tarefas.length}</span>
        {eAdmin && real && <MenuColuna coluna={coluna} colunas={colunas} indice={indice} />}
      </div>
      <div ref={setNodeRef} className={cn('flex min-h-[80px] flex-1 flex-col gap-2 px-2 pb-2 transition-colors', isOver && 'rounded-lg bg-laranja-50')}>
        <SortableContext items={tarefas.map((t) => t.id!)} strategy={verticalListSortingStrategy} disabled={!podeArrastar}>
          {tarefas.map((t) => <CartaoArrastavel key={t.id} t={t} podeArrastar={podeArrastar} />)}
        </SortableContext>
        {eAdmin && real && (
          <button
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-white hover:text-marinho"
            onClick={() => abrirNovoItem({ projetoId, colunaId: coluna.id })}
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar
          </button>
        )}
      </div>
    </div>
  )
}

function CartaoArrastavel({ t, podeArrastar }: { t: TarefaCompleta; podeArrastar: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: t.id!, disabled: !podeArrastar })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className={cn(isDragging && 'opacity-30')}
    >
      <Cartao t={t} />
    </div>
  )
}

function Cartao({ t, sobreposto }: { t: TarefaCompleta; sobreposto?: boolean }) {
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
      <div className="flex items-start gap-1.5">
        <TipoIcone tipo={t.tipo} className="mt-0.5" />
        <span className={cn('font-medium leading-snug text-marinho', t.e_concluida && 'text-muted-foreground line-through')}>{t.titulo}</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        {t.prazo || t.data_inicio ? <PrazoTexto t={t} /> : <span />}
        {t.responsavel_nome && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-marinho text-[10px] font-semibold text-white" title={t.responsavel_nome}>
            {t.responsavel_nome.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>
    </div>
  )
}

function MenuColuna({ coluna, colunas, indice }: { coluna: Coluna; colunas: Coluna[]; indice: number }) {
  const salvar = useSalvar('colunas', { mensagem: false })
  const [renomeando, setRenomeando] = useState(false)
  const [nome, setNome] = useState(coluna.nome)

  async function trocar(com: Coluna | undefined) {
    if (!com) return
    await salvar.mutateAsync({ tipo: 'alterar', id: coluna.id, valores: { ordem: com.ordem } })
    await salvar.mutateAsync({ tipo: 'alterar', id: com.id, valores: { ordem: coluna.ordem } })
  }

  if (renomeando) {
    return (
      <form
        className="absolute z-10 flex w-64 gap-1 rounded-md border bg-white p-1.5 shadow-md"
        onSubmit={async (e) => {
          e.preventDefault()
          if (nome.trim()) await salvar.mutateAsync({ tipo: 'alterar', id: coluna.id, valores: { nome: nome.trim() } })
          setRenomeando(false)
        }}
      >
        <Input autoFocus value={nome} onChange={(e) => setNome(e.target.value)} onBlur={() => setRenomeando(false)} className="h-8" />
      </form>
    )
  }

  return (
    <Confirmar
      titulo={`Excluir a coluna "${coluna.nome}"?`}
      descricao="Os itens dela não serão apagados; eles ficam em “Sem coluna”."
      onConfirmar={() => salvar.mutateAsync({ tipo: 'apagar', id: coluna.id })}
    >
      {(abrirConfirmacao) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-6 w-6"><MoreHorizontal /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setRenomeando(true)}><Pencil /> Renomear</DropdownMenuItem>
            <DropdownMenuItem disabled={indice <= 0} onSelect={() => trocar(colunas[indice - 1])}><ArrowLeft /> Mover para a esquerda</DropdownMenuItem>
            <DropdownMenuItem disabled={indice >= colunas.length - 1} onSelect={() => trocar(colunas[indice + 1])}><ArrowRight /> Mover para a direita</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => salvar.mutate({ tipo: 'alterar', id: coluna.id, valores: { e_concluida: !coluna.e_concluida } })}>
              <CheckCircle2 /> {coluna.e_concluida ? 'Não conta como concluída' : 'Conta como concluída'}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onSelect={abrirConfirmacao}><Trash2 /> Excluir coluna</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </Confirmar>
  )
}

function NovaColuna({ projetoId, proximaOrdem }: { projetoId: string; proximaOrdem: number }) {
  const salvar = useSalvar('colunas', { mensagem: 'Coluna criada' })
  const [nome, setNome] = useState('')
  const [aberto, setAberto] = useState(false)
  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className="flex h-11 w-60 shrink-0 items-center gap-2 rounded-xl border border-dashed px-3 text-sm text-muted-foreground hover:border-primary hover:text-primary">
        <Plus className="h-4 w-4" /> Nova coluna
      </button>
    )
  }
  return (
    <form
      className="flex h-fit w-60 shrink-0 flex-col gap-2 rounded-xl border bg-white p-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!nome.trim()) return
        await salvar.mutateAsync({ tipo: 'inserir', valores: { projeto_id: projetoId, nome: nome.trim(), ordem: proximaOrdem, cor: '#94A3B8' } })
        setNome('')
        setAberto(false)
      }}
    >
      <Input autoFocus placeholder="Nome da coluna" value={nome} onChange={(e) => setNome(e.target.value)} />
      <div className="flex gap-2">
        <Button size="sm" type="submit">Criar</Button>
        <Button size="sm" variant="ghost" type="button" onClick={() => setAberto(false)}>Cancelar</Button>
      </div>
    </form>
  )
}
