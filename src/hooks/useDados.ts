import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import type { TabelaNome, TarefaCompleta } from '@/lib/tipos'

function checar<R extends { data: unknown; error: { message: string } | null }>(r: R): NonNullable<R['data']> {
  if (r.error) throw new Error(r.error.message)
  return r.data as NonNullable<R['data']>
}

/* ---------- Leituras ---------- */

export function useClientes() {
  return useQuery({
    queryKey: ['clientes'],
    queryFn: async () => checar(await supabase.from('clientes').select('*').order('nome')),
  })
}

export function useCliente(id?: string) {
  return useQuery({
    queryKey: ['clientes', id],
    enabled: !!id,
    queryFn: async () => checar(await supabase.from('clientes').select('*').eq('id', id!).single()),
  })
}

export function useLojas(clienteId?: string) {
  return useQuery({
    queryKey: ['lojas', { clienteId }],
    queryFn: async () => {
      let q = supabase.from('lojas').select('*').order('nome')
      if (clienteId) q = q.eq('cliente_id', clienteId)
      return checar(await q)
    },
  })
}

export function useLoja(id?: string) {
  return useQuery({
    queryKey: ['lojas', id],
    enabled: !!id,
    queryFn: async () => checar(await supabase.from('lojas').select('*').eq('id', id!).single()),
  })
}

export function useProjetos(filtro: { clienteId?: string; lojaId?: string } = {}) {
  return useQuery({
    queryKey: ['projetos', filtro],
    queryFn: async () => {
      let q = supabase.from('projetos').select('*').order('criado_em')
      if (filtro.clienteId) q = q.eq('cliente_id', filtro.clienteId)
      if (filtro.lojaId) q = q.eq('loja_id', filtro.lojaId)
      return checar(await q)
    },
  })
}

export function useProjeto(id?: string) {
  return useQuery({
    queryKey: ['projetos', id],
    enabled: !!id,
    queryFn: async () => checar(await supabase.from('projetos').select('*').eq('id', id!).single()),
  })
}

export function useColunas(projetoId?: string) {
  return useQuery({
    queryKey: ['colunas', projetoId],
    enabled: !!projetoId,
    queryFn: async () => checar(await supabase.from('colunas').select('*').eq('projeto_id', projetoId!).order('ordem')),
  })
}

export interface FiltroTarefas {
  clienteId?: string
  lojaId?: string
  projetoId?: string
  responsavelId?: string
  de?: string
  ate?: string
}

export function useTarefas(filtro: FiltroTarefas = {}, habilitado = true) {
  return useQuery({
    queryKey: ['tarefas', 'lista', filtro],
    enabled: habilitado,
    queryFn: async () => {
      let q = supabase.from('tarefas_completas').select('*')
      if (filtro.clienteId) q = q.eq('cliente_id', filtro.clienteId)
      if (filtro.lojaId) q = q.eq('loja_id', filtro.lojaId)
      if (filtro.projetoId) q = q.eq('projeto_id', filtro.projetoId)
      if (filtro.responsavelId) q = q.eq('responsavel_id', filtro.responsavelId)
      if (filtro.de) q = q.gte('prazo', filtro.de)
      if (filtro.ate) q = q.lte('data_inicio', filtro.ate)
      const dados = checar(await q.order('prazo', { nullsFirst: false }).order('ordem'))
      return dados as TarefaCompleta[]
    },
  })
}

export function useTarefa(id?: string | null) {
  return useQuery({
    queryKey: ['tarefas', 'uma', id],
    enabled: !!id,
    queryFn: async () => checar(await supabase.from('tarefas_completas').select('*').eq('id', id!).maybeSingle()),
  })
}

export function useChecklist(tarefaId?: string | null) {
  return useQuery({
    queryKey: ['checklist_itens', tarefaId],
    enabled: !!tarefaId,
    queryFn: async () => checar(await supabase.from('checklist_itens').select('*').eq('tarefa_id', tarefaId!).order('ordem')),
  })
}

export function useComentarios(tarefaId?: string | null) {
  return useQuery({
    queryKey: ['comentarios', tarefaId],
    enabled: !!tarefaId,
    queryFn: async () => checar(await supabase.from('comentarios').select('*').eq('tarefa_id', tarefaId!).order('criado_em')),
  })
}

export function useAnexos(tarefaId?: string | null) {
  return useQuery({
    queryKey: ['anexos', tarefaId],
    enabled: !!tarefaId,
    queryFn: async () => checar(await supabase.from('anexos').select('*').eq('tarefa_id', tarefaId!).order('criado_em')),
  })
}

export function useHistorico(tarefaId?: string | null) {
  return useQuery({
    queryKey: ['historico', tarefaId],
    enabled: !!tarefaId,
    queryFn: async () =>
      checar(await supabase.from('historico').select('*').eq('tarefa_id', tarefaId!).order('criado_em', { ascending: false })),
  })
}

export function useModelos() {
  return useQuery({
    queryKey: ['modelos'],
    queryFn: async () => checar(await supabase.from('modelos').select('*').order('nome')),
  })
}

export function useModelo(id?: string) {
  return useQuery({
    queryKey: ['modelos', id],
    enabled: !!id,
    queryFn: async () => {
      const modelo = checar(await supabase.from('modelos').select('*').eq('id', id!).single())
      const colunas = checar(await supabase.from('modelo_colunas').select('*').eq('modelo_id', id!).order('ordem'))
      const tarefas = checar(await supabase.from('modelo_tarefas').select('*').eq('modelo_id', id!).order('ordem'))
      return { modelo, colunas, tarefas }
    },
  })
}

export function usePerfis() {
  return useQuery({
    queryKey: ['perfis'],
    queryFn: async () => checar(await supabase.from('perfis').select('*').order('nome')),
  })
}

export function useFeriados() {
  return useQuery({
    queryKey: ['feriados'],
    queryFn: async () => checar(await supabase.from('feriados').select('*').order('data')),
  })
}

export function useEtiquetas() {
  return useQuery({
    queryKey: ['etiquetas'],
    queryFn: async () => checar(await supabase.from('etiquetas').select('*').order('nome')),
  })
}

export function useProgressoLojas(clienteId?: string) {
  return useQuery({
    queryKey: ['progresso', { clienteId }],
    queryFn: async () => {
      let q = supabase.from('progresso_lojas').select('*').order('cliente_nome').order('loja_nome')
      if (clienteId) q = q.eq('cliente_id', clienteId)
      return checar(await q)
    },
  })
}

/* ---------- Escritas ---------- */

/** Quais caches cada tabela afeta. */
const AFETA: Partial<Record<TabelaNome, string[]>> = {
  clientes: ['clientes', 'tarefas', 'progresso'],
  lojas: ['lojas', 'tarefas', 'progresso'],
  projetos: ['projetos', 'tarefas', 'progresso', 'colunas'],
  colunas: ['colunas', 'tarefas', 'progresso'],
  tarefas: ['tarefas', 'progresso', 'historico', 'checklist_itens'],
  checklist_itens: ['checklist_itens'],
  comentarios: ['comentarios'],
  anexos: ['anexos'],
  modelos: ['modelos'],
  modelo_colunas: ['modelos'],
  modelo_tarefas: ['modelos'],
  perfis: ['perfis', 'meu-perfil', 'tarefas'],
  feriados: ['feriados'],
  etiquetas: ['etiquetas'],
}

export function useInvalidar() {
  const qc = useQueryClient()
  return (tabela: TabelaNome) => {
    for (const k of AFETA[tabela] ?? [tabela]) qc.invalidateQueries({ queryKey: [k] })
  }
}

type Op =
  | { tipo: 'inserir'; valores: Record<string, unknown> | Record<string, unknown>[] }
  | { tipo: 'alterar'; id: string; valores: Record<string, unknown> }
  | { tipo: 'apagar'; id: string }

/** Mutação genérica com mensagens em português. */
export function useSalvar(tabela: TabelaNome, opcoes: { mensagem?: string | false } = {}) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async (op: Op) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const t = supabase.from(tabela) as any
      if (op.tipo === 'inserir') {
        const r = await t.insert(op.valores).select()
        if (r.error) throw new Error(r.error.message)
        return r.data as { id: string }[]
      }
      if (op.tipo === 'alterar') {
        const r = await t.update(op.valores).eq('id', op.id).select()
        if (r.error) throw new Error(r.error.message)
        if (!r.data?.length) throw new Error('Sem permissão para alterar')
        return r.data as { id: string }[]
      }
      const r = await t.delete().eq('id', op.id)
      if (r.error) throw new Error(r.error.message)
      return []
    },
    onSuccess: (_d, op) => {
      invalidar(tabela)
      if (opcoes.mensagem !== false) {
        toast.success(opcoes.mensagem ?? (op.tipo === 'apagar' ? 'Excluído' : 'Salvo'))
      }
    },
    onError: (e: Error) => toast.error(traduzirErro(e.message)),
  })
}

export function traduzirErro(msg: string): string {
  if (/row-level security|permission denied|Sem permissão/i.test(msg)) return 'Você não tem permissão para isso.'
  if (/duplicate key/i.test(msg)) return 'Já existe um registro com esse valor.'
  if (/violates foreign key/i.test(msg)) return 'Esse item está em uso por outro registro.'
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Sem conexão. Tente de novo.'
  return msg
}

/** Quantos itens de checklist cada tarefa tem e quantos estão feitos. */
export function useResumoChecklist() {
  return useQuery({
    queryKey: ['checklist_itens', 'resumo'],
    queryFn: async () => {
      const dados = checar(await supabase.from('checklist_itens').select('tarefa_id, feito'))
      const mapa = new Map<string, { feitos: number; total: number }>()
      for (const i of dados) {
        const r = mapa.get(i.tarefa_id) ?? { feitos: 0, total: 0 }
        r.total++
        if (i.feito) r.feitos++
        mapa.set(i.tarefa_id, r)
      }
      return mapa
    },
  })
}

export function useTodasColunas() {
  return useQuery({
    queryKey: ['colunas', 'todas'],
    queryFn: async () => checar(await supabase.from('colunas').select('id, nome, ordem, cor, projeto_id, e_concluida')),
  })
}
