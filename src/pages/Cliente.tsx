import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Mail, Pencil, Phone, Plus, Store, Trash2, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { Cabecalho, Carregando, Confirmar, Pagina, StatusClienteBadge, StatusLojaBadge, Vazio } from '@/components/Comuns'
import { ClienteForm, LojaForm } from '@/components/Formularios'
import { AplicarModeloBotao } from '@/components/AplicarModeloDialog'
import { ListaProjetos } from '@/components/ListaProjetos'
import { TabelaTarefas } from '@/components/TabelaTarefas'
import { useAuth } from '@/hooks/useAuth'
import { useCliente, useLojas, useProgressoLojas, useProjetos, useSalvar, useTarefas } from '@/hooks/useDados'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import type { Loja } from '@/lib/tipos'

export default function ClientePagina() {
  const { id } = useParams()
  const { eAdmin } = useAuth()
  const { abrirNovoItem } = usePainelTarefa()
  const { data: cliente, isLoading } = useCliente(id)
  const { data: lojas } = useLojas(id)
  const { data: projetos } = useProjetos({ clienteId: id })
  const { data: tarefas } = useTarefas({ clienteId: id })
  const { data: progresso } = useProgressoLojas(id)
  const salvar = useSalvar('clientes')
  const navegar = useNavigate()
  const [editar, setEditar] = useState(false)

  if (isLoading) return <Carregando />
  if (!cliente) return <Pagina><Vazio>Cliente não encontrado.</Vazio></Pagina>

  return (
    <Pagina>
      <Cabecalho
        trilha={[{ label: 'Clientes', to: '/clientes' }, { label: cliente.nome }]}
        titulo={<span className="flex items-center gap-2">{cliente.nome} <StatusClienteBadge status={cliente.status} /></span>}
        subtitulo={`${lojas?.length ?? 0} lojas · ${projetos?.length ?? 0} projetos`}
        acoes={
          eAdmin && (
            <>
              <Button variant="outline" onClick={() => abrirNovoItem({ clienteId: cliente.id })}><Plus /> Novo item</Button>
              <AplicarModeloBotao clienteId={cliente.id} />
            </>
          )
        }
      />
      <Tabs defaultValue="geral">
        <TabsList>
          <TabsTrigger value="geral">Visão geral</TabsTrigger>
          <TabsTrigger value="lojas">Lojas</TabsTrigger>
          <TabsTrigger value="projetos">Projetos</TabsTrigger>
          <TabsTrigger value="tarefas">Tarefas</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Dados do cliente</CardTitle>
              {eAdmin && <Button variant="ghost" size="icon" onClick={() => setEditar(true)}><Pencil /></Button>}
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Linha icone={User}>{cliente.contato_nome}</Linha>
              <Linha icone={Phone}>{cliente.contato_telefone}</Linha>
              <Linha icone={Mail}>{cliente.contato_email}</Linha>
              {cliente.plano && <div><span className="text-muted-foreground">Plano: </span>{cliente.plano}</div>}
              {cliente.observacoes && <p className="whitespace-pre-wrap border-t pt-2 text-muted-foreground">{cliente.observacoes}</p>}
              {eAdmin && (
                <div className="border-t pt-3">
                  <Confirmar
                    titulo={`Excluir ${cliente.nome}?`}
                    descricao="Todas as lojas, projetos e tarefas deste cliente serão apagados. Não dá para desfazer."
                    onConfirmar={async () => { await salvar.mutateAsync({ tipo: 'apagar', id: cliente.id }); navegar('/clientes') }}
                  >
                    {(abrir) => <Button variant="ghost" size="sm" className="text-destructive hover:bg-red-50" onClick={abrir}><Trash2 /> Excluir cliente</Button>}
                  </Confirmar>
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Progresso das lojas</CardTitle></CardHeader>
            <CardContent>
              {!progresso?.length ? (
                <p className="text-sm text-muted-foreground">Nenhuma loja cadastrada.</p>
              ) : (
                <ul className="space-y-3">
                  {progresso.map((p) => (
                    <li key={p.loja_id}>
                      <Link to={`/lojas/${p.loja_id}`} className="group block">
                        <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                          <span className="flex items-center gap-2 font-medium text-marinho group-hover:text-primary">
                            {p.loja_nome} <StatusLojaBadge status={p.status_implantacao} />
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {p.concluidas}/{p.total} · {p.percentual}%
                            {(p.atrasadas ?? 0) > 0 && <span className="ml-2 text-red-600">{p.atrasadas} atrasada(s)</span>}
                          </span>
                        </div>
                        <Progress value={p.percentual ?? 0} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lojas"><Lojas clienteId={cliente.id} lojas={lojas ?? []} /></TabsContent>
        <TabsContent value="projetos">
          <ListaProjetos projetos={projetos ?? []} lojas={lojas ?? []} tarefas={tarefas ?? []} clienteId={cliente.id} />
        </TabsContent>
        <TabsContent value="tarefas"><TabelaTarefas tarefas={tarefas ?? []} mostrarLoja /></TabsContent>
      </Tabs>
      {editar && <ClienteForm cliente={cliente} aberto onFechar={() => setEditar(false)} />}
    </Pagina>
  )
}

function Linha({ icone: Icone, children }: { icone: typeof User; children: React.ReactNode }) {
  if (!children) return null
  return <div className="flex items-center gap-2"><Icone className="h-3.5 w-3.5 text-muted-foreground" />{children}</div>
}

function Lojas({ clienteId, lojas }: { clienteId: string; lojas: Loja[] }) {
  const { eAdmin } = useAuth()
  const salvar = useSalvar('lojas')
  const [form, setForm] = useState<{ loja?: Loja } | null>(null)
  return (
    <div className="space-y-3">
      {eAdmin && <div className="flex justify-end"><Button variant="outline" size="sm" onClick={() => setForm({})}><Plus /> Nova loja</Button></div>}
      {lojas.length === 0 ? (
        <Vazio>Nenhuma loja ainda.</Vazio>
      ) : (
        <Table>
          <THead><tr><TH>Loja</TH><TH>Cidade</TH><TH>Implantação</TH>{eAdmin && <TH className="w-24" />}</tr></THead>
          <TBody>
            {lojas.map((l) => (
              <TR key={l.id} className="bg-white">
                <TD><Link to={`/lojas/${l.id}`} className="flex items-center gap-2 font-medium text-marinho hover:text-primary"><Store className="h-3.5 w-3.5" />{l.nome}</Link></TD>
                <TD className="text-muted-foreground">{l.cidade ?? '—'}</TD>
                <TD><StatusLojaBadge status={l.status_implantacao} /></TD>
                {eAdmin && (
                  <TD className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setForm({ loja: l })}><Pencil /></Button>
                    <Confirmar titulo={`Excluir ${l.nome}?`} descricao="Os projetos e tarefas desta loja também serão apagados." onConfirmar={() => salvar.mutateAsync({ tipo: 'apagar', id: l.id })}>
                      {(abrir) => <Button variant="ghost" size="icon" onClick={abrir}><Trash2 className="text-destructive" /></Button>}
                    </Confirmar>
                  </TD>
                )}
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      {form && <LojaForm clienteId={clienteId} loja={form.loja} aberto onFechar={() => setForm(null)} />}
    </div>
  )
}
