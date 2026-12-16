import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Copy, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Cabecalho, Campo, Carregando, Confirmar, Pagina, Vazio } from '@/components/Comuns'
import { useAuth } from '@/hooks/useAuth'
import { traduzirErro, useInvalidar, useModelo, useSalvar } from '@/hooks/useDados'
import { supabase } from '@/lib/supabase'
import { duplicarModelo } from '@/lib/modelos'
import { formatarHora } from '@/lib/datas'

interface ColunaEd { id?: string; nome: string; cor: string; e_concluida: boolean }
interface TarefaEd {
  id?: string; tipo: string; titulo: string; descricao: string; du_inicio: number; du_fim: number
  hora_padrao: string; duracao_min: string; coluna_ordem: number; checklist: string
}

export default function ModeloEditor() {
  const { id } = useParams()
  const { eAdmin } = useAuth()
  const { data, isLoading } = useModelo(id)
  const invalidar = useInvalidar()
  const apagar = useSalvar('modelos')
  const navegar = useNavigate()

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('cronograma')
  const [descricao, setDescricao] = useState('')
  const [colunas, setColunas] = useState<ColunaEd[]>([])
  const [tarefas, setTarefas] = useState<TarefaEd[]>([])
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!data) return
    setNome(data.modelo.nome)
    setTipo(data.modelo.tipo)
    setDescricao(data.modelo.descricao ?? '')
    setColunas(data.colunas.map((c) => ({ id: c.id, nome: c.nome, cor: c.cor ?? '#94A3B8', e_concluida: !!c.e_concluida })))
    setTarefas(
      data.tarefas.map((t) => ({
        id: t.id, tipo: t.tipo, titulo: t.titulo, descricao: t.descricao ?? '', du_inicio: t.du_inicio, du_fim: t.du_fim,
        hora_padrao: formatarHora(t.hora_padrao), duracao_min: t.duracao_min?.toString() ?? '', coluna_ordem: t.coluna_ordem ?? 0,
        checklist: ((t.checklist as string[] | null) ?? []).join('\n'),
      })),
    )
  }, [data])

  if (isLoading) return <Carregando />
  if (!data) return <Pagina><Vazio>Modelo não encontrado.</Vazio></Pagina>
  const ro = !eAdmin

  function mover<T>(lista: T[], i: number, d: number): T[] {
    const j = i + d
    if (j < 0 || j >= lista.length) return lista
    const n = [...lista]
    ;[n[i], n[j]] = [n[j], n[i]]
    return n
  }

  async function gravar() {
    if (!nome.trim()) return toast.error('Informe o nome do modelo.')
    if (colunas.some((c) => !c.nome.trim())) return toast.error('Toda coluna precisa de nome.')
    if (tarefas.some((t) => !t.titulo.trim())) return toast.error('Toda tarefa precisa de título.')
    if (tarefas.some((t) => t.du_fim < t.du_inicio)) return toast.error('O DU de fim não pode ser menor que o de início.')
    setOcupado(true)
    try {
      const mid = id!
      let r = await supabase.from('modelos').update({ nome: nome.trim(), tipo, descricao: descricao.trim() || null }).eq('id', mid)
      if (r.error) throw r.error

      // colunas
      const idsCol = colunas.filter((c) => c.id).map((c) => c.id!)
      const removerCol = data!.colunas.filter((c) => !idsCol.includes(c.id)).map((c) => c.id)
      if (removerCol.length) { r = await supabase.from('modelo_colunas').delete().in('id', removerCol); if (r.error) throw r.error }
      for (const [i, c] of colunas.entries()) {
        const v = { modelo_id: mid, nome: c.nome.trim(), cor: c.cor, e_concluida: c.e_concluida, ordem: i }
        r = c.id ? await supabase.from('modelo_colunas').update(v).eq('id', c.id) : await supabase.from('modelo_colunas').insert(v)
        if (r.error) throw r.error
      }

      // tarefas
      const lista = tipo === 'cronograma' ? tarefas : []
      const idsT = lista.filter((t) => t.id).map((t) => t.id!)
      const removerT = data!.tarefas.filter((t) => !idsT.includes(t.id)).map((t) => t.id)
      if (removerT.length) { r = await supabase.from('modelo_tarefas').delete().in('id', removerT); if (r.error) throw r.error }
      for (const [i, t] of lista.entries()) {
        const v = {
          modelo_id: mid, tipo: t.tipo, titulo: t.titulo.trim(), descricao: t.descricao.trim() || null,
          du_inicio: t.du_inicio, du_fim: t.du_fim,
          hora_padrao: t.tipo === 'reuniao' && t.hora_padrao ? t.hora_padrao : null,
          duracao_min: t.tipo === 'reuniao' && t.duracao_min ? Number(t.duracao_min) : null,
          coluna_ordem: Math.min(t.coluna_ordem, Math.max(colunas.length - 1, 0)),
          checklist: t.checklist.split('\n').map((x) => x.trim()).filter(Boolean),
          ordem: i + 1,
        }
        r = t.id ? await supabase.from('modelo_tarefas').update(v).eq('id', t.id) : await supabase.from('modelo_tarefas').insert(v)
        if (r.error) throw r.error
      }
      invalidar('modelos')
      toast.success('Modelo salvo')
    } catch (e) {
      toast.error(traduzirErro((e as Error).message))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Pagina className="max-w-6xl">
      <Cabecalho
        trilha={[{ label: 'Modelos', to: '/modelos' }, { label: data.modelo.nome }]}
        titulo={ro ? data.modelo.nome : 'Editar modelo'}
        acoes={
          eAdmin && (
            <>
              <Confirmar
                titulo="Excluir este modelo?"
                descricao="Projetos já criados com ele não são afetados."
                onConfirmar={async () => { await apagar.mutateAsync({ tipo: 'apagar', id: id! }); navegar('/modelos') }}
              >
                {(abrir) => <Button variant="ghost" size="icon" onClick={abrir} title="Excluir"><Trash2 className="text-destructive" /></Button>}
              </Confirmar>
              <Button
                variant="outline"
                onClick={async () => {
                  try { const n = await duplicarModelo(id!); invalidar('modelos'); toast.success('Modelo duplicado'); navegar(`/modelos/${n}`) }
                  catch (e) { toast.error(traduzirErro((e as Error).message)) }
                }}
              ><Copy /> Duplicar</Button>
              <Button onClick={gravar} disabled={ocupado}>{ocupado ? <Loader2 className="animate-spin" /> : <Save />} Salvar modelo</Button>
            </>
          )
        }
      />

      <Card>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-[2fr_1fr]">
          <Campo label="Nome"><Input value={nome} disabled={ro} onChange={(e) => setNome(e.target.value)} /></Campo>
          <Campo label="Tipo">
            <Select value={tipo} disabled={ro} onChange={(e) => setTipo(e.target.value)}>
              <option value="cronograma">Cronograma</option>
              <option value="board">Board</option>
            </Select>
          </Campo>
          <Campo label="Descrição" className="sm:col-span-2"><Textarea rows={2} value={descricao} disabled={ro} onChange={(e) => setDescricao(e.target.value)} /></Campo>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Colunas</CardTitle>
          {!ro && <Button variant="outline" size="sm" onClick={() => setColunas((c) => [...c, { nome: '', cor: '#94A3B8', e_concluida: false }])}><Plus /> Coluna</Button>}
        </CardHeader>
        <CardContent className="space-y-2">
          {colunas.map((c, i) => (
            <div key={c.id ?? `n${i}`} className="flex flex-wrap items-center gap-2">
              <span className="w-6 text-center text-xs text-muted-foreground">{i}</span>
              <input type="color" value={c.cor} disabled={ro} onChange={(e) => setColunas((l) => l.map((x, j) => (j === i ? { ...x, cor: e.target.value } : x)))} className="h-8 w-8 cursor-pointer rounded border" />
              <Input className="w-56" value={c.nome} disabled={ro} onChange={(e) => setColunas((l) => l.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Checkbox checked={c.e_concluida} disabled={ro} onCheckedChange={(v) => setColunas((l) => l.map((x, j) => (j === i ? { ...x, e_concluida: !!v } : x)))} />
                Conta como concluída
              </label>
              {!ro && (
                <div className="ml-auto flex">
                  <Button variant="ghost" size="icon" onClick={() => setColunas((l) => mover(l, i, -1))}><ArrowUp /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setColunas((l) => mover(l, i, 1))}><ArrowDown /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setColunas((l) => l.filter((_, j) => j !== i))}><Trash2 className="text-destructive" /></Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {tipo === 'cronograma' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Tarefas e reuniões</CardTitle>
              <p className="text-xs text-muted-foreground">DU = dia útil. O DU 0 é a data de início escolhida ao aplicar o modelo.</p>
            </div>
            {!ro && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTarefas((t) => [...t, { tipo: 'tarefa', titulo: '', descricao: '', du_inicio: t.at(-1)?.du_fim ?? 0, du_fim: t.at(-1)?.du_fim ?? 0, hora_padrao: '', duracao_min: '', coluna_ordem: 0, checklist: '' }])}
              >
                <Plus /> Item
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {tarefas.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item.</p>}
            {tarefas.map((t, i) => {
              const up = (k: keyof TarefaEd, v: string | number) => setTarefas((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
              return (
                <div key={t.id ?? `n${i}`} className="rounded-lg border bg-slate-50/50 p-3">
                  <div className="grid gap-2 md:grid-cols-12">
                    <Campo label="Tipo" className="md:col-span-2">
                      <Select value={t.tipo} disabled={ro} onChange={(e) => up('tipo', e.target.value)}>
                        <option value="tarefa">Tarefa</option>
                        <option value="reuniao">Reunião</option>
                      </Select>
                    </Campo>
                    <Campo label={`${i + 1}. Título`} className="md:col-span-6"><Input value={t.titulo} disabled={ro} onChange={(e) => up('titulo', e.target.value)} /></Campo>
                    <Campo label="DU início" className="md:col-span-1"><Input type="number" min={0} value={t.du_inicio} disabled={ro} onChange={(e) => up('du_inicio', Number(e.target.value))} /></Campo>
                    <Campo label="DU fim" className="md:col-span-1"><Input type="number" min={0} value={t.du_fim} disabled={ro} onChange={(e) => up('du_fim', Number(e.target.value))} /></Campo>
                    <Campo label="Coluna inicial" className="md:col-span-2">
                      <Select value={t.coluna_ordem} disabled={ro} onChange={(e) => up('coluna_ordem', Number(e.target.value))}>
                        {colunas.map((c, j) => <option key={j} value={j}>{c.nome || `Coluna ${j}`}</option>)}
                      </Select>
                    </Campo>
                    {t.tipo === 'reuniao' && (
                      <>
                        <Campo label="Horário padrão" className="md:col-span-2"><Input type="time" value={t.hora_padrao} disabled={ro} onChange={(e) => up('hora_padrao', e.target.value)} /></Campo>
                        <Campo label="Duração (min)" className="md:col-span-2"><Input type="number" min={0} value={t.duracao_min} disabled={ro} onChange={(e) => up('duracao_min', e.target.value)} /></Campo>
                      </>
                    )}
                    <Campo label="Checklist (um item por linha)" className={t.tipo === 'reuniao' ? 'md:col-span-8' : 'md:col-span-12'}>
                      <Textarea rows={2} value={t.checklist} disabled={ro} onChange={(e) => up('checklist', e.target.value)} />
                    </Campo>
                  </div>
                  {!ro && (
                    <div className="mt-2 flex justify-end">
                      <Button variant="ghost" size="icon" onClick={() => setTarefas((l) => mover(l, i, -1))}><ArrowUp /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setTarefas((l) => mover(l, i, 1))}><ArrowDown /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setTarefas((l) => l.filter((_, j) => j !== i))}><Trash2 className="text-destructive" /></Button>
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </Pagina>
  )
}
