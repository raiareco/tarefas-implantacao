import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { PrazoTexto, TipoIcone, Vazio, estaAtrasada } from '@/components/Comuns'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { usePerfis } from '@/hooks/useDados'
import { hojeISO, semanaAtual } from '@/lib/datas'
import type { TarefaCompleta } from '@/lib/tipos'
import { cn } from '@/lib/utils'

interface Props {
  tarefas: TarefaCompleta[]
  mostrarLoja?: boolean
  mostrarProjeto?: boolean
  mostrarCliente?: boolean
  filtros?: boolean
}

export function TabelaTarefas({ tarefas, mostrarLoja, mostrarProjeto = true, mostrarCliente, filtros = true }: Props) {
  const { abrir } = usePainelTarefa()
  const { data: perfis } = usePerfis()
  const [busca, setBusca] = useState('')
  const [loja, setLoja] = useState('')
  const [status, setStatus] = useState('abertas')
  const [resp, setResp] = useState('')
  const [prazo, setPrazo] = useState('')

  const lojas = useMemo(() => {
    const m = new Map<string, string>()
    tarefas.forEach((t) => t.loja_id && m.set(t.loja_id, t.loja_nome ?? ''))
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR', { numeric: true }))
  }, [tarefas])

  const lista = useMemo(() => {
    const hoje = hojeISO()
    const sem = semanaAtual()
    return tarefas.filter((t) => {
      if (busca && !t.titulo?.toLowerCase().includes(busca.toLowerCase())) return false
      if (loja === '__sem' && t.loja_id) return false
      if (loja && loja !== '__sem' && t.loja_id !== loja) return false
      if (status === 'abertas' && t.e_concluida) return false
      if (status === 'concluidas' && !t.e_concluida) return false
      if (status === 'atrasadas' && !estaAtrasada(t)) return false
      if (resp === '__ninguem' && t.responsavel_id) return false
      if (resp && resp !== '__ninguem' && t.responsavel_id !== resp) return false
      if (prazo === 'hoje' && t.prazo !== hoje) return false
      if (prazo === 'semana' && !(t.prazo && t.prazo >= sem.inicio && t.prazo <= sem.fim)) return false
      if (prazo === 'semprazo' && t.prazo) return false
      return true
    })
  }, [tarefas, busca, loja, status, resp, prazo])

  return (
    <div className="space-y-3">
      {filtros && (
        <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
          <Input placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} className="col-span-2 md:w-56" />
          {mostrarLoja && (
            <Select value={loja} onChange={(e) => setLoja(e.target.value)} className="md:w-40">
              <option value="">Todas as lojas</option>
              <option value="__sem">Cliente inteiro</option>
              {lojas.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
            </Select>
          )}
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="md:w-40">
            <option value="">Todos os status</option>
            <option value="abertas">Em aberto</option>
            <option value="atrasadas">Atrasadas</option>
            <option value="concluidas">Concluídas</option>
          </Select>
          <Select value={resp} onChange={(e) => setResp(e.target.value)} className="md:w-44">
            <option value="">Qualquer responsável</option>
            <option value="__ninguem">Sem responsável</option>
            {perfis?.map((p) => <option key={p.id} value={p.id}>{p.nome || p.email}</option>)}
          </Select>
          <Select value={prazo} onChange={(e) => setPrazo(e.target.value)} className="md:w-40">
            <option value="">Qualquer prazo</option>
            <option value="hoje">Vence hoje</option>
            <option value="semana">Esta semana</option>
            <option value="semprazo">Sem prazo</option>
          </Select>
        </div>
      )}

      {lista.length === 0 ? (
        <Vazio>Nenhum item encontrado.</Vazio>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Item</TH>
              {mostrarCliente && <TH>Cliente</TH>}
              {mostrarLoja && <TH>Loja</TH>}
              {mostrarProjeto && <TH>Projeto</TH>}
              <TH>Status</TH>
              <TH>Responsável</TH>
              <TH>Prazo</TH>
            </tr>
          </THead>
          <TBody>
            {lista.map((t) => (
              <TR key={t.id} className="cursor-pointer bg-white hover:bg-laranja-50/50" onClick={() => abrir(t.id!)}>
                <TD>
                  <div className="flex items-center gap-2">
                    <TipoIcone tipo={t.tipo} />
                    <span className={cn('font-medium text-marinho', t.e_concluida && 'text-muted-foreground line-through')}>{t.titulo}</span>
                  </div>
                </TD>
                {mostrarCliente && <TD className="text-muted-foreground">{t.cliente_nome}</TD>}
                {mostrarLoja && <TD className="whitespace-nowrap text-muted-foreground">{t.loja_nome ?? 'Cliente inteiro'}</TD>}
                {mostrarProjeto && <TD className="text-muted-foreground">{t.projeto_nome}</TD>}
                <TD>{t.coluna_nome ? <Badge variant={t.e_concluida ? 'verde' : 'outline'}>{t.coluna_nome}</Badge> : '—'}</TD>
                <TD className="whitespace-nowrap text-muted-foreground">{t.responsavel_nome ?? '—'}</TD>
                <TD><PrazoTexto t={t} /></TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      <div className="text-xs text-muted-foreground">{lista.length} de {tarefas.length} itens</div>
    </div>
  )
}
