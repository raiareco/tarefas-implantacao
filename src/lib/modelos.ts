import { supabase } from '@/lib/supabase'

/** Copia um modelo com colunas e tarefas. Retorna o id do novo modelo. */
export async function duplicarModelo(id: string): Promise<string> {
  const m = await supabase.from('modelos').select('*').eq('id', id).single()
  if (m.error) throw new Error(m.error.message)
  const novo = await supabase
    .from('modelos')
    .insert({ nome: `${m.data.nome} (cópia)`, tipo: m.data.tipo, descricao: m.data.descricao })
    .select()
    .single()
  if (novo.error) throw new Error(novo.error.message)
  const cols = await supabase.from('modelo_colunas').select('nome, ordem, cor, e_concluida').eq('modelo_id', id)
  if (cols.data?.length) {
    const r = await supabase.from('modelo_colunas').insert(cols.data.map((c) => ({ ...c, modelo_id: novo.data.id })))
    if (r.error) throw new Error(r.error.message)
  }
  const ts = await supabase
    .from('modelo_tarefas')
    .select('tipo, titulo, descricao, du_inicio, du_fim, hora_padrao, duracao_min, coluna_ordem, checklist, ordem')
    .eq('modelo_id', id)
  if (ts.data?.length) {
    const r = await supabase.from('modelo_tarefas').insert(ts.data.map((t) => ({ ...t, modelo_id: novo.data.id })))
    if (r.error) throw new Error(r.error.message)
  }
  return novo.data.id
}
