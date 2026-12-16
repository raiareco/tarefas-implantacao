import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Campo } from '@/components/Comuns'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { useClientes, useColunas, useLojas, usePerfis, useProjetos, useSalvar } from '@/hooks/useDados'
import { hojeISO } from '@/lib/datas'

export function NovoItemDialog() {
  const { novoItem, fecharNovoItem, abrir } = usePainelTarefa()
  const aberto = !!novoItem
  const { data: clientes } = useClientes()
  const { data: lojas } = useLojas()
  const { data: projetos } = useProjetos()
  const { data: perfis } = usePerfis()
  const salvar = useSalvar('tarefas', { mensagem: 'Item criado' })

  const [clienteId, setClienteId] = useState('')
  const [lojaId, setLojaId] = useState('')
  const [projetoId, setProjetoId] = useState('')
  const [colunaId, setColunaId] = useState('')
  const [f, setF] = useState({ tipo: 'tarefa', titulo: '', data_inicio: '', prazo: '', hora_inicio: '09:00', hora_fim: '10:00', link_reuniao: '', responsavel_id: '', descricao: '' })

  useEffect(() => {
    if (!novoItem) return
    const proj = projetos?.find((p) => p.id === novoItem.projetoId)
    setClienteId(novoItem.clienteId ?? proj?.cliente_id ?? '')
    setLojaId(novoItem.lojaId ?? proj?.loja_id ?? '')
    setProjetoId(novoItem.projetoId ?? '')
    setColunaId(novoItem.colunaId ?? '')
    const d = novoItem.data ?? hojeISO()
    setF({ tipo: 'tarefa', titulo: '', data_inicio: d, prazo: d, hora_inicio: '09:00', hora_fim: '10:00', link_reuniao: '', responsavel_id: '', descricao: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novoItem])

  const { data: colunas } = useColunas(projetoId || undefined)
  useEffect(() => {
    if (colunas && !colunas.some((c) => c.id === colunaId)) setColunaId(colunas[0]?.id ?? '')
  }, [colunas, colunaId])

  const lojasDoCliente = useMemo(() => lojas?.filter((l) => l.cliente_id === clienteId) ?? [], [lojas, clienteId])
  const projetosFiltrados = useMemo(
    () => projetos?.filter((p) => p.cliente_id === clienteId && (lojaId ? p.loja_id === lojaId : true)) ?? [],
    [projetos, clienteId, lojaId],
  )
  const fixo = !!novoItem?.projetoId
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  async function criar() {
    if (!projetoId) return toast.error('Escolha o projeto.')
    if (!f.titulo.trim()) return toast.error('Informe o título.')
    const reuniao = f.tipo === 'reuniao'
    if (!reuniao && f.prazo && f.data_inicio && f.prazo < f.data_inicio) return toast.error('O prazo não pode ser antes do início.')
    const r = await salvar.mutateAsync({
      tipo: 'inserir',
      valores: {
        projeto_id: projetoId,
        coluna_id: colunaId || null,
        tipo: f.tipo,
        titulo: f.titulo.trim(),
        descricao: f.descricao.trim() || null,
        responsavel_id: f.responsavel_id || null,
        data_inicio: f.data_inicio || null,
        prazo: reuniao ? f.data_inicio || null : f.prazo || null,
        hora_inicio: reuniao ? f.hora_inicio || null : null,
        hora_fim: reuniao ? f.hora_fim || null : null,
        link_reuniao: reuniao ? f.link_reuniao.trim() || null : null,
        ordem: Date.now() / 1000,
      },
    })
    fecharNovoItem()
    if (r[0]?.id) abrir(r[0].id)
  }

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && fecharNovoItem()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo item</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {!fixo && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Campo label="Cliente">
                <Select value={clienteId} onChange={(e) => { setClienteId(e.target.value); setLojaId(''); setProjetoId('') }}>
                  <option value="">Escolha…</option>
                  {clientes?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </Select>
              </Campo>
              <Campo label="Loja">
                <Select value={lojaId} onChange={(e) => { setLojaId(e.target.value); setProjetoId('') }} disabled={!clienteId}>
                  <option value="">Todas</option>
                  {lojasDoCliente.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                </Select>
              </Campo>
              <Campo label="Projeto">
                <Select value={projetoId} onChange={(e) => setProjetoId(e.target.value)} disabled={!clienteId}>
                  <option value="">Escolha…</option>
                  {projetosFiltrados.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}{!lojaId && p.loja_id ? ` · ${lojas?.find((l) => l.id === p.loja_id)?.nome ?? ''}` : ''}
                    </option>
                  ))}
                </Select>
              </Campo>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Tipo">
              <Select value={f.tipo} onChange={(e) => set('tipo', e.target.value)}>
                <option value="tarefa">Tarefa</option>
                <option value="reuniao">Reunião</option>
              </Select>
            </Campo>
            <Campo label="Coluna">
              <Select value={colunaId} onChange={(e) => setColunaId(e.target.value)} disabled={!colunas?.length}>
                {colunas?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </Select>
            </Campo>
          </div>
          <Campo label="Título"><Input autoFocus value={f.titulo} onChange={(e) => set('titulo', e.target.value)} /></Campo>
          {f.tipo === 'tarefa' ? (
            <div className="grid grid-cols-2 gap-3">
              <Campo label="Início"><Input type="date" value={f.data_inicio} onChange={(e) => { set('data_inicio', e.target.value); if (!f.prazo || f.prazo < e.target.value) set('prazo', e.target.value) }} /></Campo>
              <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></Campo>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Campo label="Data"><Input type="date" value={f.data_inicio} onChange={(e) => set('data_inicio', e.target.value)} /></Campo>
                <Campo label="Das"><Input type="time" value={f.hora_inicio} onChange={(e) => set('hora_inicio', e.target.value)} /></Campo>
                <Campo label="Às"><Input type="time" value={f.hora_fim} onChange={(e) => set('hora_fim', e.target.value)} /></Campo>
              </div>
              <Campo label="Link da reunião"><Input value={f.link_reuniao} placeholder="https://" onChange={(e) => set('link_reuniao', e.target.value)} /></Campo>
            </>
          )}
          <Campo label="Responsável">
            <Select value={f.responsavel_id} onChange={(e) => set('responsavel_id', e.target.value)}>
              <option value="">Ninguém</option>
              {perfis?.filter((p) => p.ativo).map((p) => <option key={p.id} value={p.id}>{p.nome || p.email}</option>)}
            </Select>
          </Campo>
          <Campo label="Descrição"><Textarea rows={2} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} /></Campo>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={fecharNovoItem}>Cancelar</Button>
          <Button onClick={criar} disabled={salvar.isPending}>{salvar.isPending && <Loader2 className="animate-spin" />}Criar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
