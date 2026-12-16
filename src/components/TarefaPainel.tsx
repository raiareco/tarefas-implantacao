import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, Loader2, Paperclip, Plus, Send, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Campo, Carregando, Confirmar, PrazoTexto, TipoIcone, estaAtrasada } from '@/components/Comuns'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { useAuth } from '@/hooks/useAuth'
import {
  traduzirErro, useAnexos, useChecklist, useColunas, useComentarios, useEtiquetas, useHistorico,
  useInvalidar, usePerfis, useSalvar, useTarefa,
} from '@/hooks/useDados'
import { supabase } from '@/lib/supabase'
import { PRIORIDADES, type TarefaCompleta } from '@/lib/tipos'
import { formatarData, formatarDataHora, formatarHora } from '@/lib/datas'
import { cn } from '@/lib/utils'

export function TarefaPainel() {
  const { tarefaId, fechar } = usePainelTarefa()
  const { data: tarefa, isLoading } = useTarefa(tarefaId)

  return (
    <Sheet open={!!tarefaId} onOpenChange={(a) => !a && fechar()}>
      <SheetContent className="sm:max-w-2xl">
        <SheetTitle className="sr-only">Tarefa</SheetTitle>
        <SheetDescription className="sr-only">Detalhes da tarefa</SheetDescription>
        {isLoading ? (
          <Carregando />
        ) : !tarefa ? (
          <div className="p-6 text-sm text-muted-foreground">Esta tarefa não existe mais.</div>
        ) : (
          <Conteudo key={tarefa.id} tarefa={tarefa} />
        )}
      </SheetContent>
    </Sheet>
  )
}

function Conteudo({ tarefa }: { tarefa: TarefaCompleta }) {
  const { eAdmin } = useAuth()
  const { fechar } = usePainelTarefa()
  const salvar = useSalvar('tarefas')
  const atrasada = estaAtrasada(tarefa)

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-5 pb-4 pt-5 pr-12">
        <div className="mb-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <Link to={`/clientes/${tarefa.cliente_id}`} onClick={fechar} className="hover:text-primary">{tarefa.cliente_nome}</Link>
          {tarefa.loja_nome && (
            <>
              <span>/</span>
              <Link to={`/lojas/${tarefa.loja_id}`} onClick={fechar} className="hover:text-primary">{tarefa.loja_nome}</Link>
            </>
          )}
          <span>/</span>
          <Link to={`/projetos/${tarefa.projeto_id}`} onClick={fechar} className="hover:text-primary">{tarefa.projeto_nome}</Link>
        </div>
        <div className="flex items-start gap-2">
          <TipoIcone tipo={tarefa.tipo} className="mt-1.5 h-4 w-4" />
          <h2 className="text-lg font-semibold leading-snug text-marinho">{tarefa.titulo}</h2>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={tarefa.tipo === 'reuniao' ? 'marinho' : 'default'}>{tarefa.tipo === 'reuniao' ? 'Reunião' : 'Tarefa'}</Badge>
          {tarefa.coluna_nome && <Badge variant={tarefa.e_concluida ? 'verde' : 'outline'}>{tarefa.coluna_nome}</Badge>}
          {atrasada && <Badge variant="vermelho">Atrasada</Badge>}
          <span className="text-muted-foreground"><PrazoTexto t={tarefa} /></span>
        </div>
        {tarefa.tipo === 'reuniao' && (
          <div className="mt-3 rounded-lg border border-marinho-100 bg-marinho-50/60 px-3 py-2 text-sm">
            <div className="font-medium text-marinho">
              {formatarData(tarefa.prazo ?? tarefa.data_inicio)}
              {tarefa.hora_inicio && ` · ${formatarHora(tarefa.hora_inicio)}`}
              {tarefa.hora_fim && ` às ${formatarHora(tarefa.hora_fim)}`}
            </div>
            {tarefa.link_reuniao ? (
              <a href={tarefa.link_reuniao} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 break-all text-primary hover:underline">
                <ExternalLink className="h-3.5 w-3.5 shrink-0" /> {tarefa.link_reuniao}
              </a>
            ) : (
              <div className="text-muted-foreground">Sem link da reunião</div>
            )}
          </div>
        )}
      </div>

      <Tabs defaultValue="detalhes" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="px-5">
          <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
          <TabsTrigger value="checklist">Checklist</TabsTrigger>
          <TabsTrigger value="comentarios">Comentários</TabsTrigger>
          <TabsTrigger value="anexos">Anexos</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          <TabsContent value="detalhes">
            <Detalhes tarefa={tarefa} />
            {eAdmin && (
              <div className="mt-6 border-t pt-4">
                <Confirmar
                  titulo="Excluir este item?"
                  descricao="O checklist, os comentários e os anexos também serão apagados."
                  onConfirmar={async () => {
                    await salvar.mutateAsync({ tipo: 'apagar', id: tarefa.id! })
                    fechar()
                  }}
                >
                  {(abrir) => (
                    <Button variant="ghost" size="sm" className="text-destructive hover:bg-red-50" onClick={abrir}>
                      <Trash2 /> Excluir item
                    </Button>
                  )}
                </Confirmar>
              </div>
            )}
          </TabsContent>
          <TabsContent value="checklist"><ChecklistTarefa tarefaId={tarefa.id!} /></TabsContent>
          <TabsContent value="comentarios"><Comentarios tarefaId={tarefa.id!} /></TabsContent>
          <TabsContent value="anexos"><Anexos tarefaId={tarefa.id!} /></TabsContent>
          <TabsContent value="historico"><HistoricoTarefa tarefaId={tarefa.id!} /></TabsContent>
        </div>
      </Tabs>
    </div>
  )
}

function Detalhes({ tarefa }: { tarefa: TarefaCompleta }) {
  const { eAdmin } = useAuth()
  const { data: colunas } = useColunas(tarefa.projeto_id ?? undefined)
  const { data: perfis } = usePerfis()
  const { data: etiquetas } = useEtiquetas()
  const salvar = useSalvar('tarefas')

  const inicial = {
    titulo: tarefa.titulo ?? '',
    tipo: tarefa.tipo ?? 'tarefa',
    coluna_id: tarefa.coluna_id ?? '',
    responsavel_id: tarefa.responsavel_id ?? '',
    data_inicio: tarefa.data_inicio ?? '',
    prazo: tarefa.prazo ?? '',
    hora_inicio: formatarHora(tarefa.hora_inicio),
    hora_fim: formatarHora(tarefa.hora_fim),
    link_reuniao: tarefa.link_reuniao ?? '',
    prioridade: tarefa.prioridade ?? 'media',
    etiquetas: tarefa.etiquetas ?? [],
    descricao: tarefa.descricao ?? '',
  }
  const [f, setF] = useState(inicial)
  const mudou = JSON.stringify(f) !== JSON.stringify(inicial)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  if (!eAdmin) {
    const resp = perfis?.find((p) => p.id === tarefa.responsavel_id)
    return (
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Info label="Responsável">{resp ? resp.nome || resp.email : '—'}</Info>
        <Info label="Prioridade">{PRIORIDADES[tarefa.prioridade ?? 'media']}</Info>
        <Info label="Início">{formatarData(tarefa.data_inicio)}</Info>
        <Info label="Prazo">{formatarData(tarefa.prazo)}</Info>
        <Info label="Etiquetas" className="col-span-2">
          {tarefa.etiquetas?.length ? (
            <div className="flex flex-wrap gap-1">{tarefa.etiquetas.map((e) => <EtiquetaChip key={e} nome={e} cor={etiquetas?.find((x) => x.nome === e)?.cor} />)}</div>
          ) : '—'}
        </Info>
        <Info label="Descrição" className="col-span-2">
          <p className="whitespace-pre-wrap">{tarefa.descricao || '—'}</p>
        </Info>
      </dl>
    )
  }

  async function gravar() {
    if (!f.titulo.trim()) return toast.error('Informe o título.')
    if (f.data_inicio && f.prazo && f.prazo < f.data_inicio) return toast.error('O prazo não pode ser antes do início.')
    await salvar.mutateAsync({
      tipo: 'alterar',
      id: tarefa.id!,
      valores: {
        titulo: f.titulo.trim(),
        tipo: f.tipo,
        coluna_id: f.coluna_id || null,
        responsavel_id: f.responsavel_id || null,
        data_inicio: f.data_inicio || null,
        prazo: f.prazo || null,
        hora_inicio: f.tipo === 'reuniao' && f.hora_inicio ? f.hora_inicio : null,
        hora_fim: f.tipo === 'reuniao' && f.hora_fim ? f.hora_fim : null,
        link_reuniao: f.tipo === 'reuniao' ? f.link_reuniao.trim() || null : null,
        prioridade: f.prioridade,
        etiquetas: f.etiquetas,
        descricao: f.descricao.trim() || null,
      },
    })
  }

  return (
    <div className="space-y-4">
      <Campo label="Título"><Input value={f.titulo} onChange={(e) => set('titulo', e.target.value)} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Tipo">
          <Select value={f.tipo} onChange={(e) => set('tipo', e.target.value)}>
            <option value="tarefa">Tarefa</option>
            <option value="reuniao">Reunião</option>
          </Select>
        </Campo>
        <Campo label="Coluna / status">
          <Select value={f.coluna_id} onChange={(e) => set('coluna_id', e.target.value)}>
            <option value="">—</option>
            {colunas?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Select>
        </Campo>
        <Campo label="Responsável">
          <Select value={f.responsavel_id} onChange={(e) => set('responsavel_id', e.target.value)}>
            <option value="">Ninguém</option>
            {perfis?.filter((p) => p.ativo).map((p) => <option key={p.id} value={p.id}>{p.nome || p.email}</option>)}
          </Select>
        </Campo>
        <Campo label="Prioridade">
          <Select value={f.prioridade} onChange={(e) => set('prioridade', e.target.value)}>
            {Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Campo>
        <Campo label={f.tipo === 'reuniao' ? 'Data' : 'Início'}>
          <Input type="date" value={f.data_inicio} onChange={(e) => {
            const v = e.target.value
            setF((x) => ({ ...x, data_inicio: v, prazo: x.tipo === 'reuniao' || !x.prazo || x.prazo < v ? v : x.prazo }))
          }} />
        </Campo>
        {f.tipo === 'tarefa' ? (
          <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></Campo>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Campo label="Das"><Input type="time" value={f.hora_inicio} onChange={(e) => set('hora_inicio', e.target.value)} /></Campo>
            <Campo label="Às"><Input type="time" value={f.hora_fim} onChange={(e) => set('hora_fim', e.target.value)} /></Campo>
          </div>
        )}
      </div>
      {f.tipo === 'reuniao' && (
        <Campo label="Link da reunião"><Input value={f.link_reuniao} placeholder="https://meet.google.com/..." onChange={(e) => set('link_reuniao', e.target.value)} /></Campo>
      )}
      {!!etiquetas?.length && (
        <Campo label="Etiquetas">
          <div className="flex flex-wrap gap-1.5">
            {etiquetas.map((et) => {
              const ativa = f.etiquetas.includes(et.nome)
              return (
                <button
                  type="button"
                  key={et.id}
                  onClick={() => set('etiquetas', ativa ? f.etiquetas.filter((x) => x !== et.nome) : [...f.etiquetas, et.nome])}
                  className={cn('rounded-full border px-2.5 py-0.5 text-xs transition', ativa ? 'border-transparent text-white' : 'text-muted-foreground hover:bg-muted')}
                  style={ativa ? { backgroundColor: et.cor ?? '#1E2A4A' } : undefined}
                >
                  {et.nome}
                </button>
              )
            })}
          </div>
        </Campo>
      )}
      <Campo label="Descrição"><Textarea rows={4} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} /></Campo>
      <div className="flex justify-end gap-2">
        {mudou && <Button variant="ghost" onClick={() => setF(inicial)}>Descartar</Button>}
        <Button onClick={gravar} disabled={!mudou || salvar.isPending}>
          {salvar.isPending && <Loader2 className="animate-spin" />} Salvar alterações
        </Button>
      </div>
    </div>
  )
}

function Info({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-marinho">{children}</dd>
    </div>
  )
}

export function EtiquetaChip({ nome, cor }: { nome: string; cor?: string | null }) {
  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium text-white" style={{ backgroundColor: cor ?? '#1E2A4A' }}>
      {nome}
    </span>
  )
}

function ChecklistTarefa({ tarefaId }: { tarefaId: string }) {
  const { eAdmin } = useAuth()
  const { data: itens, isLoading } = useChecklist(tarefaId)
  const salvar = useSalvar('checklist_itens', { mensagem: false })
  const [novo, setNovo] = useState('')
  if (isLoading) return <Carregando />
  const feitos = itens?.filter((i) => i.feito).length ?? 0
  const total = itens?.length ?? 0

  return (
    <div className="space-y-3">
      {total > 0 && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <Progress value={(feitos / total) * 100} className="flex-1" />
          {feitos}/{total}
        </div>
      )}
      <ul className="space-y-1">
        {itens?.map((i) => (
          <li key={i.id} className="group flex items-center gap-2.5 rounded-md px-1.5 py-1.5 hover:bg-muted/60">
            <Checkbox
              checked={!!i.feito}
              disabled={!eAdmin}
              onCheckedChange={(v) => salvar.mutate({ tipo: 'alterar', id: i.id, valores: { feito: !!v } })}
            />
            <span className={cn('flex-1 text-sm', i.feito && 'text-muted-foreground line-through')}>{i.texto}</span>
            {eAdmin && (
              <button className="opacity-0 transition group-hover:opacity-100" onClick={() => salvar.mutate({ tipo: 'apagar', id: i.id })} aria-label="Remover">
                <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
              </button>
            )}
          </li>
        ))}
        {total === 0 && <li className="py-3 text-sm text-muted-foreground">Nenhum item no checklist.</li>}
      </ul>
      {eAdmin && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!novo.trim()) return
            salvar.mutate({ tipo: 'inserir', valores: { tarefa_id: tarefaId, texto: novo.trim(), ordem: total } })
            setNovo('')
          }}
        >
          <Input placeholder="Novo item" value={novo} onChange={(e) => setNovo(e.target.value)} />
          <Button variant="outline" size="icon" className="h-9 w-9 shrink-0"><Plus /></Button>
        </form>
      )}
    </div>
  )
}

function Comentarios({ tarefaId }: { tarefaId: string }) {
  const { eAdmin, perfil } = useAuth()
  const { data: comentarios, isLoading } = useComentarios(tarefaId)
  const { data: perfis } = usePerfis()
  const salvar = useSalvar('comentarios', { mensagem: false })
  const [texto, setTexto] = useState('')
  if (isLoading) return <Carregando />

  return (
    <div className="space-y-4">
      {!comentarios?.length && <p className="py-3 text-sm text-muted-foreground">Nenhum comentário ainda.</p>}
      <ul className="space-y-3">
        {comentarios?.map((c) => {
          const autor = perfis?.find((p) => p.id === c.autor_id)
          return (
            <li key={c.id} className="group rounded-lg border bg-white px-3 py-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium text-marinho">{autor?.nome || autor?.email || 'Alguém'}</span>
                <span className="flex items-center gap-2">
                  {formatarDataHora(c.criado_em)}
                  {eAdmin && (
                    <button className="opacity-0 group-hover:opacity-100" onClick={() => salvar.mutate({ tipo: 'apagar', id: c.id })} aria-label="Apagar">
                      <Trash2 className="h-3.5 w-3.5 hover:text-destructive" />
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm">{c.texto}</p>
            </li>
          )
        })}
      </ul>
      {eAdmin && (
        <div className="space-y-2">
          <Textarea placeholder="Escreva um comentário" value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} />
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={!texto.trim() || salvar.isPending}
              onClick={async () => {
                await salvar.mutateAsync({ tipo: 'inserir', valores: { tarefa_id: tarefaId, texto: texto.trim(), autor_id: perfil?.id } })
                setTexto('')
              }}
            >
              <Send /> Comentar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function Anexos({ tarefaId }: { tarefaId: string }) {
  const { eAdmin, perfil } = useAuth()
  const { data: anexos, isLoading } = useAnexos(tarefaId)
  const invalidar = useInvalidar()
  const [enviando, setEnviando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  async function enviar(arquivos: FileList | null) {
    if (!arquivos?.length) return
    setEnviando(true)
    try {
      for (const arq of Array.from(arquivos)) {
        if (arq.size > 20 * 1024 * 1024) {
          toast.error(`${arq.name} passa de 20 MB.`)
          continue
        }
        const nomeLimpo = arq.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '_')
        const caminho = `${tarefaId}/${crypto.randomUUID()}-${nomeLimpo}`
        const up = await supabase.storage.from('anexos').upload(caminho, arq)
        if (up.error) throw new Error(up.error.message)
        const r = await supabase.from('anexos').insert({
          tarefa_id: tarefaId, autor_id: perfil?.id, caminho, nome_arquivo: arq.name, tamanho_bytes: arq.size,
        })
        if (r.error) {
          await supabase.storage.from('anexos').remove([caminho])
          throw new Error(r.error.message)
        }
      }
      toast.success('Anexo enviado')
    } catch (e) {
      toast.error(traduzirErro((e as Error).message))
    } finally {
      setEnviando(false)
      invalidar('anexos')
      if (input.current) input.current.value = ''
    }
  }

  async function baixar(caminho: string) {
    const { data, error } = await supabase.storage.from('anexos').createSignedUrl(caminho, 60)
    if (error || !data) return toast.error('Não foi possível gerar o link.')
    window.open(data.signedUrl, '_blank', 'noopener')
  }

  async function apagar(id: string, caminho: string) {
    const s = await supabase.storage.from('anexos').remove([caminho])
    if (s.error) return toast.error(traduzirErro(s.error.message))
    const r = await supabase.from('anexos').delete().eq('id', id)
    if (r.error) return toast.error(traduzirErro(r.error.message))
    invalidar('anexos')
    toast.success('Anexo excluído')
  }

  if (isLoading) return <Carregando />
  return (
    <div className="space-y-3">
      {!anexos?.length && <p className="py-3 text-sm text-muted-foreground">Nenhum anexo.</p>}
      <ul className="space-y-1.5">
        {anexos?.map((a) => (
          <li key={a.id} className="flex items-center gap-3 rounded-md border bg-white px-3 py-2 text-sm">
            <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-marinho">{a.nome_arquivo}</div>
              <div className="text-xs text-muted-foreground">
                {a.tamanho_bytes ? `${(a.tamanho_bytes / 1024 / 1024).toFixed(2)} MB · ` : ''}
                {formatarDataHora(a.criado_em)}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => baixar(a.caminho)} title="Baixar"><Download /></Button>
            {eAdmin && (
              <Button variant="ghost" size="icon" onClick={() => apagar(a.id, a.caminho)} title="Excluir"><Trash2 className="text-destructive" /></Button>
            )}
          </li>
        ))}
      </ul>
      {eAdmin && (
        <>
          <input ref={input} type="file" multiple className="hidden" onChange={(e) => enviar(e.target.files)} />
          <Button variant="outline" size="sm" disabled={enviando} onClick={() => input.current?.click()}>
            {enviando ? <Loader2 className="animate-spin" /> : <Paperclip />} Anexar arquivo (até 20 MB)
          </Button>
        </>
      )}
    </div>
  )
}

const ROTULO_CAMPO: Record<string, string> = {
  titulo: 'Título', coluna: 'Coluna', prazo: 'Prazo', data_inicio: 'Início', responsavel: 'Responsável',
}

function valorHist(campo: string, v: unknown) {
  if (v === null || v === undefined || v === '') return '—'
  if (campo === 'prazo' || campo === 'data_inicio') return formatarData(String(v))
  return String(v)
}

function HistoricoTarefa({ tarefaId }: { tarefaId: string }) {
  const { data: hist, isLoading } = useHistorico(tarefaId)
  const { data: perfis } = usePerfis()
  if (isLoading) return <Carregando />
  if (!hist?.length) return <p className="py-3 text-sm text-muted-foreground">Sem histórico.</p>
  return (
    <ol className="relative space-y-4 border-l pl-4">
      {hist.map((h) => {
        const autor = perfis?.find((p) => p.id === h.autor_id)
        const det = (h.detalhes ?? {}) as Record<string, { de?: unknown; para?: unknown } | unknown>
        return (
          <li key={h.id} className="text-sm">
            <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
            <div className="text-xs text-muted-foreground">{formatarDataHora(h.criado_em)}</div>
            <div className="text-marinho">
              <span className="font-medium">{autor?.nome || autor?.email || 'Sistema'}</span>{' '}
              {h.acao === 'criou' ? 'criou o item' : h.acao === 'excluiu' ? 'excluiu o item' : 'alterou'}
            </div>
            {h.acao === 'alterou' && (
              <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                {Object.entries(det).map(([campo, v]) => {
                  const m = v as { de?: unknown; para?: unknown }
                  return (
                    <li key={campo}>
                      {ROTULO_CAMPO[campo] ?? campo}: <span className="line-through">{valorHist(campo, m?.de)}</span> → <span className="text-marinho">{valorHist(campo, m?.para)}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}
