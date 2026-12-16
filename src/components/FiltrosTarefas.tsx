import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { addDays, endOfMonth } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { estaAtrasada } from '@/components/Comuns'
import { deISO, hojeISO, paraISO, semanaAtual } from '@/lib/datas'
import { PRIORIDADES, type Perfil, type TarefaCompleta } from '@/lib/tipos'

export interface Filtros {
  busca: string
  responsavel: string // '' todos | '__eu' | '__ninguem' | id
  etapa: string
  periodo: string // '' | atrasadas | hoje | semana | 7dias | mes | personalizado | semprazo
  de: string
  ate: string
  cliente: string
  loja: string
  tipo: string
  prioridade: string
  status: string // abertas | concluidas | ''
}

export const FILTROS_PADRAO: Filtros = {
  busca: '', responsavel: '__eu', etapa: '', periodo: '', de: '', ate: '',
  cliente: '', loja: '', tipo: '', prioridade: '', status: 'abertas',
}

const CHAVE = 'filtros-minhas-tarefas'

export function useFiltros() {
  const [f, setF] = useState<Filtros>(() => {
    try {
      const s = localStorage.getItem(CHAVE)
      return s ? { ...FILTROS_PADRAO, ...JSON.parse(s) } : FILTROS_PADRAO
    } catch {
      return FILTROS_PADRAO
    }
  })
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(f)) } catch { /* sem storage */ }
  }, [f])
  return [f, setF] as const
}

export function aplicarFiltros(tarefas: TarefaCompleta[], f: Filtros, meuId?: string) {
  const hoje = hojeISO()
  const sem = semanaAtual()
  const em7 = paraISO(addDays(deISO(hoje)!, 7))
  const fimMes = paraISO(endOfMonth(deISO(hoje)!))
  const busca = f.busca.trim().toLowerCase()

  return tarefas.filter((t) => {
    if (busca && ![t.titulo, t.cliente_nome, t.loja_nome, t.projeto_nome].some((x) => x?.toLowerCase().includes(busca))) return false
    if (f.responsavel === '__eu' && t.responsavel_id !== meuId) return false
    if (f.responsavel === '__ninguem' && t.responsavel_id) return false
    if (f.responsavel && !f.responsavel.startsWith('__') && t.responsavel_id !== f.responsavel) return false
    if (f.etapa && (t.coluna_nome ?? 'Sem etapa') !== f.etapa) return false
    if (f.cliente && t.cliente_id !== f.cliente) return false
    if (f.loja === '__sem' && t.loja_id) return false
    if (f.loja && f.loja !== '__sem' && t.loja_id !== f.loja) return false
    if (f.tipo && t.tipo !== f.tipo) return false
    if (f.prioridade && t.prioridade !== f.prioridade) return false
    if (f.status === 'abertas' && t.e_concluida) return false
    if (f.status === 'concluidas' && !t.e_concluida) return false
    const p = t.prazo ?? t.data_inicio
    switch (f.periodo) {
      case 'atrasadas': if (!estaAtrasada(t)) return false; break
      case 'hoje': if (p !== hoje) return false; break
      case 'semana': if (!p || p < sem.inicio || p > sem.fim) return false; break
      case '7dias': if (!p || p < hoje || p > em7) return false; break
      case 'mes': if (!p || p < hoje.slice(0, 8) + '01' || p > fimMes) return false; break
      case 'semprazo': if (p) return false; break
      case 'personalizado':
        if (f.de && (!p || p < f.de)) return false
        if (f.ate && (!p || p > f.ate)) return false
        break
    }
    return true
  })
}

/** Nomes de etapa na ordem em que aparecem nos projetos. */
export function etapasDe(tarefas: TarefaCompleta[], ordemColunas: Map<string, number>) {
  const m = new Map<string, number>()
  for (const t of tarefas) {
    const nome = t.coluna_nome ?? 'Sem etapa'
    const ordem = t.coluna_id ? ordemColunas.get(t.coluna_id) ?? 50 : -1
    m.set(nome, Math.min(m.get(nome) ?? 999, ordem))
  }
  return [...m.entries()].sort((a, b) => a[1] - b[1]).map(([n]) => n)
}

export function BarraFiltros({
  f, setF, tarefas, perfis, etapas,
}: { f: Filtros; setF: (f: Filtros) => void; tarefas: TarefaCompleta[]; perfis: Perfil[]; etapas: string[] }) {
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setF({ ...f, [k]: v })

  const clientes = useMemo(() => {
    const m = new Map<string, string>()
    tarefas.forEach((t) => t.cliente_id && m.set(t.cliente_id, t.cliente_nome ?? ''))
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
  }, [tarefas])

  const lojas = useMemo(() => {
    const m = new Map<string, string>()
    tarefas.forEach((t) => t.loja_id && (!f.cliente || t.cliente_id === f.cliente) && m.set(t.loja_id, t.loja_nome ?? ''))
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR', { numeric: true }))
  }, [tarefas, f.cliente])

  const mudou = JSON.stringify(f) !== JSON.stringify(FILTROS_PADRAO)
  const cls = 'h-8 bg-white text-[13px]'

  return (
    <div className="space-y-2 rounded-lg border bg-white p-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Input placeholder="Buscar item, cliente, loja…" value={f.busca} onChange={(e) => set('busca', e.target.value)} className={`${cls} col-span-2 sm:col-span-3 lg:col-span-2`} />
        <Select value={f.responsavel} onChange={(e) => set('responsavel', e.target.value)} className={cls} title="Responsável">
          <option value="__eu">Responsável: eu</option>
          <option value="">Qualquer responsável</option>
          <option value="__ninguem">Sem responsável</option>
          {perfis.map((p) => <option key={p.id} value={p.id}>{p.nome || p.email}</option>)}
        </Select>
        <Select value={f.status} onChange={(e) => set('status', e.target.value)} className={cls} title="Situação">
          <option value="abertas">Em aberto</option>
          <option value="concluidas">Concluídas</option>
          <option value="">Abertas e concluídas</option>
        </Select>
        <Select value={f.etapa} onChange={(e) => set('etapa', e.target.value)} className={cls} title="Etapa">
          <option value="">Todas as etapas</option>
          {etapas.map((e) => <option key={e} value={e}>{e}</option>)}
        </Select>
        <Select value={f.periodo} onChange={(e) => set('periodo', e.target.value)} className={cls} title="Data">
          <option value="">Qualquer data</option>
          <option value="atrasadas">Atrasadas</option>
          <option value="hoje">Hoje</option>
          <option value="semana">Esta semana</option>
          <option value="7dias">Próximos 7 dias</option>
          <option value="mes">Este mês</option>
          <option value="personalizado">Entre datas…</option>
          <option value="semprazo">Sem data</option>
        </Select>
        <Select value={f.cliente} onChange={(e) => setF({ ...f, cliente: e.target.value, loja: '' })} className={cls} title="Cliente">
          <option value="">Todos os clientes</option>
          {clientes.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
        </Select>
        <Select value={f.loja} onChange={(e) => set('loja', e.target.value)} className={cls} title="Loja">
          <option value="">Todas as lojas</option>
          <option value="__sem">Cliente inteiro (sem loja)</option>
          {lojas.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
        </Select>
        <Select value={f.tipo} onChange={(e) => set('tipo', e.target.value)} className={cls} title="Tipo">
          <option value="">Tarefas e reuniões</option>
          <option value="tarefa">Só tarefas</option>
          <option value="reuniao">Só reuniões</option>
        </Select>
        <Select value={f.prioridade} onChange={(e) => set('prioridade', e.target.value)} className={cls} title="Prioridade">
          <option value="">Qualquer prioridade</option>
          {Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>Prioridade {v.toLowerCase()}</option>)}
        </Select>
        {f.periodo === 'personalizado' && (
          <>
            <Input type="date" value={f.de} onChange={(e) => set('de', e.target.value)} className={cls} title="De" />
            <Input type="date" value={f.ate} onChange={(e) => set('ate', e.target.value)} className={cls} title="Até" />
          </>
        )}
      </div>
      {mudou && (
        <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setF(FILTROS_PADRAO)}>
          <X /> Limpar filtros
        </Button>
      )}
    </div>
  )
}
