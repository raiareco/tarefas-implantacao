import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutTemplate, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Campo } from '@/components/Comuns'
import { traduzirErro, useFeriados, useLojas, useModelo, useModelos } from '@/hooks/useDados'
import { supabase } from '@/lib/supabase'
import { formatarData, formatarHora, proximaSegunda } from '@/lib/datas'
import { somarDiasUteis } from '@/lib/diasUteis'
import { TIPO_PROJETO } from '@/lib/tipos'

export function AplicarModeloBotao({ clienteId, lojaId }: { clienteId: string; lojaId?: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Button onClick={() => setAberto(true)}><LayoutTemplate /> Aplicar modelo</Button>
      {aberto && <AplicarModeloDialog clienteId={clienteId} lojaId={lojaId} onFechar={() => setAberto(false)} />}
    </>
  )
}

function AplicarModeloDialog({ clienteId, lojaId, onFechar }: { clienteId: string; lojaId?: string; onFechar: () => void }) {
  const { data: modelos } = useModelos()
  const { data: lojas } = useLojas(clienteId)
  const { data: feriados } = useFeriados()
  const qc = useQueryClient()
  const navegar = useNavigate()

  const [modeloId, setModeloId] = useState('')
  const [selecionadas, setSelecionadas] = useState<string[]>(lojaId ? [lojaId] : [])
  const [clienteInteiro, setClienteInteiro] = useState(false)
  const [data, setData] = useState(proximaSegunda())
  const [nome, setNome] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!modeloId && modelos?.length) setModeloId(modelos[0].id)
  }, [modelos, modeloId])

  const { data: modelo } = useModelo(modeloId || undefined)
  const setFeriados = useMemo(() => new Set(feriados?.map((f) => f.data) ?? []), [feriados])

  const previa = useMemo(() => {
    if (!modelo || !data) return []
    return modelo.tarefas.map((t) => ({
      ...t,
      ini: somarDiasUteis(data, t.du_inicio, setFeriados),
      fim: somarDiasUteis(data, t.du_fim, setFeriados),
    }))
  }, [modelo, data, setFeriados])

  const alvos = clienteInteiro ? 0 : selecionadas.length

  async function aplicar() {
    if (!modeloId) return toast.error('Escolha um modelo.')
    if (!data) return toast.error('Escolha a data de início.')
    if (!clienteInteiro && selecionadas.length === 0) return toast.error('Marque ao menos uma loja ou “cliente inteiro”.')
    setOcupado(true)
    const { data: ids, error } = await supabase.rpc('aplicar_modelo', {
      p_modelo_id: modeloId,
      p_cliente_id: clienteId,
      p_loja_ids: clienteInteiro ? [] : selecionadas,
      p_data_inicio: data,
      p_nome: nome.trim() || undefined,
    })
    setOcupado(false)
    if (error) return toast.error(traduzirErro(error.message))
    for (const k of ['projetos', 'tarefas', 'progresso', 'lojas', 'colunas']) qc.invalidateQueries({ queryKey: [k] })
    toast.success(ids.length === 1 ? 'Projeto criado' : `${ids.length} projetos criados`)
    onFechar()
    if (ids.length === 1) navegar(`/projetos/${ids[0]}`)
  }

  return (
    <Dialog open onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aplicar modelo</DialogTitle>
          <DialogDescription>Gera colunas, tarefas, reuniões e checklists com as datas em dias úteis.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Modelo">
            <Select value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
              {modelos?.map((m) => <option key={m.id} value={m.id}>{m.nome} ({TIPO_PROJETO[m.tipo]})</option>)}
            </Select>
          </Campo>
          <Campo label="Data de início (DU 0)">
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <Campo label="Nome do projeto (opcional)" className="sm:col-span-2">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder={modelo?.modelo.nome ?? ''} />
          </Campo>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">Onde aplicar</div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-marinho">
              <Checkbox checked={clienteInteiro} onCheckedChange={(v) => setClienteInteiro(!!v)} /> Cliente inteiro (sem loja)
            </label>
            {lojas?.map((l) => (
              <label key={l.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  disabled={clienteInteiro}
                  checked={!clienteInteiro && selecionadas.includes(l.id)}
                  onCheckedChange={(v) => setSelecionadas((s) => (v ? [...s, l.id] : s.filter((x) => x !== l.id)))}
                />
                {l.nome}
              </label>
            ))}
            {!lojas?.length && <span className="text-sm text-muted-foreground">Este cliente ainda não tem lojas.</span>}
          </div>
          {!clienteInteiro && lojas && lojas.length > 1 && (
            <div className="flex gap-3 text-xs">
              <button className="text-primary hover:underline" onClick={() => setSelecionadas(lojas.map((l) => l.id))}>Marcar todas</button>
              <button className="text-muted-foreground hover:underline" onClick={() => setSelecionadas([])}>Limpar</button>
            </div>
          )}
        </div>

        {modelo && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Prévia das datas</span>
              <span>{modelo.colunas.length} colunas · {modelo.tarefas.length} itens</span>
            </div>
            {previa.length === 0 ? (
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                Este modelo só cria as colunas: {modelo.colunas.map((c) => c.nome).join(', ')}.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto rounded-lg border">
                <table className="w-full text-sm">
                  <tbody>
                    {previa.map((t) => (
                      <tr key={t.id} className="border-t first:border-t-0">
                        <td className="px-3 py-1.5">
                          {t.tipo === 'reuniao' && <Badge variant="marinho" className="mr-1.5">Reunião</Badge>}
                          {t.titulo}
                        </td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right text-muted-foreground">
                          {t.ini === t.fim ? formatarData(t.ini) : `${formatarData(t.ini)} – ${formatarData(t.fim)}`}
                          {t.tipo === 'reuniao' && t.hora_padrao ? ` · ${formatarHora(t.hora_padrao)}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onFechar}>Cancelar</Button>
          <Button onClick={aplicar} disabled={ocupado}>
            {ocupado && <Loader2 className="animate-spin" />}
            {clienteInteiro ? 'Aplicar no cliente' : `Aplicar em ${alvos} ${alvos === 1 ? 'loja' : 'lojas'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
