import type { Database } from '@/types/database'

type T = Database['public']['Tables']
type V = Database['public']['Views']

export type Perfil = T['perfis']['Row']
export type Cliente = T['clientes']['Row']
export type Loja = T['lojas']['Row']
export type Projeto = T['projetos']['Row']
export type Coluna = T['colunas']['Row']
export type Tarefa = T['tarefas']['Row']
export type ChecklistItem = T['checklist_itens']['Row']
export type Comentario = T['comentarios']['Row']
export type Anexo = T['anexos']['Row']
export type Modelo = T['modelos']['Row']
export type ModeloColuna = T['modelo_colunas']['Row']
export type ModeloTarefa = T['modelo_tarefas']['Row']
export type Feriado = T['feriados']['Row']
export type Etiqueta = T['etiquetas']['Row']
export type Historico = T['historico']['Row']
export type TarefaCompleta = V['tarefas_completas']['Row']
export type ProgressoLoja = V['progresso_lojas']['Row']

export type TabelaNome = keyof T

export const STATUS_CLIENTE: Record<string, string> = { ativo: 'Ativo', pausado: 'Pausado', encerrado: 'Encerrado' }
export const STATUS_LOJA: Record<string, string> = {
  nao_iniciada: 'Não iniciada',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  pausada: 'Pausada',
}
export const PRIORIDADES: Record<string, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta' }
export const TIPO_PROJETO: Record<string, string> = { cronograma: 'Cronograma', board: 'Board' }
