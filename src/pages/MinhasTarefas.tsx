import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, KanbanSquare, List, ListChecks } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { Cabecalho, Carregando, Pagina, PrazoTexto, TipoIcone, Vazio, estaAtrasada } from '@/components/Comuns'
import { BarraFiltros, aplicarFiltros, etapasDe, useFiltros } from '@/components/FiltrosTarefas'
import { KanbanEtapas } from '@/components/KanbanEtapas'
import { useAuth } from '@/hooks/useAuth'
import { usePerfis, useResumoChecklist, useTarefas, useTodasColunas } from '@/hooks/useDados'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { formatarData, formatarHora, hojeISO, semanaAtual } from '@/lib/datas'
import { PRIORIDADES, type TarefaCompleta } from '@/lib/tipos'
import { cn } from '@/lib/utils'

type Visao = 'lista' | 'kanban'
type Ordem = 'prazo' | 'cliente' | 'loja' | 'etapa' | 'prioridade' | 'titulo'

const PESO_PRIORIDADE: Record<string, number> = { alta: 0, media: 1, baixa: 2 }

function situacao(t: TarefaCompleta): { texto: string; variante: 'vermelho' | 'default' | 'marinho' | 'cinza' | 'verde' } {
  if (t.e_concluida) return { texto: 'Concluída', variante: 'verde' }
  if (estaAtrasada(t)) return { texto: 'Atrasada', variante: 'vermelho' }
  const p = t.prazo ?? t.data_inicio
  if (!p) return { texto: 'Sem data', variante: 'cinza' }
  if (p === hojeISO()) return { texto: 'Hoje', variante: 'default' }
  if (p <= semanaAtual().fim) return { texto: 'Esta semana', variante: 'marinho' }
  return { texto: 'Depois', variante: 'cinza' }
}

export default function MinhasTarefas() {
  const { perfil } = useAuth()
  const { data: tarefas, isLoading } = useTarefas()
  const { data: perfis } = usePerfis()
  const { data: colunas } = useTodasColunas()
  const { data: checklist } = useResumoChecklist()
  const [f, setF] = useFiltros()
  const [visao, setVisao] = useState<Visao>(() => (localStorage.getItem('visao-minhas-tarefas') as Visao) || 'lista')
  const [ordem, setOrdem] = useState<{ campo: Ordem; asc: boolean }>({ campo: 'prazo', asc: true })

  const trocarVisao = (v: Visao) => {
    setVisao(v)
    try { localStorage.setItem('visao-minhas-tarefas', v) } catch { /* sem storage */ }
  }

  const ordemColunas = useMemo(() => new Map((colunas ?? []).map((c) => [c.id, c.ordem])), [colunas])
  const todas = tarefas ?? []
  const etapas = useMemo(() => etapasDe(todas, ordemColunas), [todas, ordemColunas])
  const filtradas = useMemo(() => aplicarFiltros(todas, f, perfil?.id), [todas, f, perfil?.id])

  const ordenadas = useMemo(() => {
    const val = (t: TarefaCompleta): string | number => {
      switch (ordem.campo) {
        case 'prazo': return (t.prazo ?? t.data_inicio ?? '9999') + (t.hora_inicio ?? '')
        case 'cliente': return `${t.cliente_nome ?? ''} ${t.loja_nome ?? ''}`
        case 'loja': return t.loja_nome ?? ''
        case 'etapa': return t.coluna_id ? ordemColunas.get(t.coluna_id) ?? 50 : -1
        case 'prioridade': return PESO_PRIORIDADE[t.prioridade ?? 'media']
        case 'titulo': return t.titulo ?? ''
      }
    }
    return [...filtradas].sort((a, b) => {
      const x = val(a), y = val(b)
      const c = typeof x === 'number' ? x - (y as number) : x.localeCompare(y as string, 'pt-BR', { numeric: true })
      return (ordem.asc ? c : -c) || (a.prazo ?? '').localeCompare(b.prazo ?? '')
    })
  }, [filtradas, ordem, ordemColunas])

  const contagem = useMemo(() => ({
    atrasadas: filtradas.filter((t) => estaAtrasada(t)).length,
    hoje: filtradas.filter((t) => !t.e_concluida && (t.prazo ?? t.data_inicio) === hojeISO()).length,
  }), [filtradas])

  return (
    <Pagina className="max-w-none">
      <Cabecalho
        titulo="Minhas tarefas"
        subtitulo={
          <span>
            {filtradas.length} {filtradas.length === 1 ? 'item' : 'itens'}
            {contagem.atrasadas > 0 && <span className="text-red-600"> · {contagem.atrasadas} atrasado(s)</span>}
            {contagem.hoje > 0 && <span className="text-primary"> · {contagem.hoje} para hoje</span>}
          </span>
        }
        acoes={
          <div className="inline-flex rounded-lg border bg-white p-0.5">
            {([['lista', 'Lista', List], ['kanban', 'Kanban', KanbanSquare]] as const).map(([v, label, Icone]) => (
              <button
                key={v}
                onClick={() => trocarVisao(v)}
                className={cn('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm', visao === v ? 'bg-marinho text-white' : 'text-muted-foreground hover:text-marinho')}
              >
                <Icone className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        }
      />

      <BarraFiltros f={f} setF={setF} tarefas={todas} perfis={perfis ?? []} etapas={etapas} />

      {isLoading ? (
        <Carregando />
      ) : visao === 'kanban' ? (
        <KanbanEtapas tarefas={filtradas} etapas={f.etapa ? [f.etapa] : etapas} colunas={colunas ?? []} checklist={checklist} />
      ) : ordenadas.length === 0 ? (
        <Vazio>Nenhum item com esses filtros.</Vazio>
      ) : (
        <Lista tarefas={ordenadas} checklist={checklist} ordem={ordem} setOrdem={setOrdem} />
      )}
    </Pagina>
  )
}

function Lista({
  tarefas, checklist, ordem, setOrdem,
}: {
  tarefas: TarefaCompleta[]
  checklist?: Map<string, { feitos: number; total: number }>
  ordem: { campo: Ordem; asc: boolean }
  setOrdem: (o: { campo: Ordem; asc: boolean }) => void
}) {
  const { abrir } = usePainelTarefa()
  const Cab = ({ campo, children, className }: { campo?: Ordem; children: React.ReactNode; className?: string }) => (
    <TH className={className}>
      {campo ? (
        <button
          className={cn('inline-flex items-center gap-1 hover:text-marinho', ordem.campo === campo && 'text-marinho')}
          onClick={() => setOrdem({ campo, asc: ordem.campo === campo ? !ordem.asc : true })}
        >
          {children}
          {ordem.campo === campo && (ordem.asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
        </button>
      ) : children}
    </TH>
  )

  return (
    <Table>
      <THead>
        <tr>
          <Cab campo="titulo" className="min-w-[260px]">Item</Cab>
          <Cab campo="cliente">Cliente</Cab>
          <Cab campo="loja">Loja</Cab>
          <Cab>Projeto</Cab>
          <Cab campo="etapa">Etapa</Cab>
          <Cab>Responsável</Cab>
          <Cab campo="prioridade">Prioridade</Cab>
          <Cab>Início</Cab>
          <Cab campo="prazo">Prazo</Cab>
          <Cab>Checklist</Cab>
          <Cab>Situação</Cab>
        </tr>
      </THead>
      <TBody>
        {tarefas.map((t) => {
          const s = situacao(t)
          const ck = checklist?.get(t.id!)
          return (
            <TR key={t.id} className="cursor-pointer bg-white hover:bg-laranja-50/50" onClick={() => abrir(t.id!)}>
              <TD>
                <div className="flex items-center gap-2">
                  <TipoIcone tipo={t.tipo} />
                  <span className={cn('font-medium text-marinho', t.e_concluida && 'text-muted-foreground line-through')}>{t.titulo}</span>
                </div>
              </TD>
              <TD className="whitespace-nowrap text-muted-foreground">{t.cliente_nome}</TD>
              <TD className="whitespace-nowrap text-muted-foreground">{t.loja_nome ?? '—'}</TD>
              <TD className="whitespace-nowrap text-muted-foreground">{t.projeto_nome}</TD>
              <TD>{t.coluna_nome ? <Badge variant={t.e_concluida ? 'verde' : 'outline'}>{t.coluna_nome}</Badge> : '—'}</TD>
              <TD className="whitespace-nowrap text-muted-foreground">{t.responsavel_nome ?? '—'}</TD>
              <TD>
                <span className={cn('text-xs', t.prioridade === 'alta' ? 'font-medium text-red-600' : t.prioridade === 'baixa' ? 'text-slate-400' : 'text-muted-foreground')}>
                  {PRIORIDADES[t.prioridade ?? 'media']}
                </span>
              </TD>
              <TD className="whitespace-nowrap text-muted-foreground">{formatarData(t.data_inicio)}</TD>
              <TD className="whitespace-nowrap">
                {t.tipo === 'reuniao' ? (
                  <span className={cn(estaAtrasada(t) && 'font-medium text-red-600')}>
                    {formatarData(t.prazo ?? t.data_inicio)}
                    {t.hora_inicio && <span className="text-muted-foreground"> · {formatarHora(t.hora_inicio)}{t.hora_fim && `–${formatarHora(t.hora_fim)}`}</span>}
                  </span>
                ) : (
                  <span className={cn(estaAtrasada(t) && 'font-medium text-red-600')}>{formatarData(t.prazo)}</span>
                )}
              </TD>
              <TD className="whitespace-nowrap">
                {ck && ck.total > 0 ? (
                  <span className={cn('inline-flex items-center gap-1 text-xs', ck.feitos === ck.total ? 'text-green-700' : 'text-muted-foreground')}>
                    <ListChecks className="h-3.5 w-3.5" /> {ck.feitos}/{ck.total}
                  </span>
                ) : <span className="text-xs text-muted-foreground">—</span>}
              </TD>
              <TD><Badge variant={s.variante}>{s.texto}</Badge></TD>
            </TR>
          )
        })}
      </TBody>
    </Table>
  )
}

/** Linha compacta usada no Painel. */
export function LinhaTarefa({ t, compacta }: { t: TarefaCompleta; compacta?: boolean }) {
  const { abrir } = usePainelTarefa()
  return (
    <li>
      <button onClick={() => abrir(t.id!)} className={cn('flex w-full items-center gap-3 px-3 text-left hover:bg-laranja-50/50', compacta ? 'py-2' : 'py-2.5')}>
        <TipoIcone tipo={t.tipo} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-marinho">{t.titulo}</div>
          <div className="truncate text-xs text-muted-foreground">{[t.cliente_nome, t.loja_nome, t.projeto_nome].filter(Boolean).join(' · ')}</div>
        </div>
        <span className="text-xs text-muted-foreground"><PrazoTexto t={t} /></span>
      </button>
    </li>
  )
}
