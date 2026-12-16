import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Cabecalho, Carregando, Confirmar, Pagina, StatusLojaBadge, Vazio } from '@/components/Comuns'
import { LojaForm } from '@/components/Formularios'
import { AplicarModeloBotao } from '@/components/AplicarModeloDialog'
import { ListaProjetos } from '@/components/ListaProjetos'
import { TabelaTarefas } from '@/components/TabelaTarefas'
import { useAuth } from '@/hooks/useAuth'
import { useCliente, useLoja, useProgressoLojas, useProjetos, useSalvar, useTarefas } from '@/hooks/useDados'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { STATUS_LOJA } from '@/lib/tipos'

export default function LojaPagina() {
  const { id } = useParams()
  const { eAdmin } = useAuth()
  const { abrirNovoItem } = usePainelTarefa()
  const { data: loja, isLoading } = useLoja(id)
  const { data: cliente } = useCliente(loja?.cliente_id)
  const { data: projetos } = useProjetos({ lojaId: id })
  const { data: tarefas } = useTarefas({ lojaId: id })
  const { data: progresso } = useProgressoLojas(loja?.cliente_id)
  const salvar = useSalvar('lojas')
  const navegar = useNavigate()
  const [editar, setEditar] = useState(false)

  if (isLoading) return <Carregando />
  if (!loja) return <Pagina><Vazio>Loja não encontrada.</Vazio></Pagina>
  const pr = progresso?.find((p) => p.loja_id === loja.id)

  return (
    <Pagina>
      <Cabecalho
        trilha={[{ label: 'Clientes', to: '/clientes' }, { label: cliente?.nome ?? '…', to: `/clientes/${loja.cliente_id}` }, { label: loja.nome }]}
        titulo={<span className="flex items-center gap-2">{loja.nome} <StatusLojaBadge status={loja.status_implantacao} /></span>}
        subtitulo={[cliente?.nome, loja.cidade].filter(Boolean).join(' · ')}
        acoes={
          eAdmin && (
            <>
              <Button variant="outline" onClick={() => abrirNovoItem({ clienteId: loja.cliente_id, lojaId: loja.id })}><Plus /> Novo item</Button>
              <AplicarModeloBotao clienteId={loja.cliente_id} lojaId={loja.id} />
            </>
          )
        }
      />
      <Tabs defaultValue="geral">
        <TabsList>
          <TabsTrigger value="geral">Visão geral</TabsTrigger>
          <TabsTrigger value="projetos">Projetos</TabsTrigger>
          <TabsTrigger value="tarefas">Tarefas</TabsTrigger>
        </TabsList>
        <TabsContent value="geral" className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Dados da loja</CardTitle>
              {eAdmin && <Button variant="ghost" size="icon" onClick={() => setEditar(true)}><Pencil /></Button>}
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div><span className="text-muted-foreground">Cidade: </span>{loja.cidade ?? '—'}</div>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">Status da implantação</span>
                <Select
                  value={loja.status_implantacao ?? 'nao_iniciada'}
                  disabled={!eAdmin}
                  onChange={(e) => salvar.mutate({ tipo: 'alterar', id: loja.id, valores: { status_implantacao: e.target.value } })}
                >
                  {Object.entries(STATUS_LOJA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </label>
              {eAdmin && (
                <div className="border-t pt-3">
                  <Confirmar
                    titulo={`Excluir ${loja.nome}?`}
                    descricao="Os projetos e tarefas desta loja também serão apagados."
                    onConfirmar={async () => { await salvar.mutateAsync({ tipo: 'apagar', id: loja.id }); navegar(`/clientes/${loja.cliente_id}`) }}
                  >
                    {(abrir) => <Button variant="ghost" size="sm" className="text-destructive hover:bg-red-50" onClick={abrir}><Trash2 /> Excluir loja</Button>}
                  </Confirmar>
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Progresso do cronograma</CardTitle></CardHeader>
            <CardContent>
              {pr && (pr.total ?? 0) > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-end justify-between">
                    <span className="text-3xl font-semibold text-marinho">{pr.percentual}%</span>
                    <span className="text-sm text-muted-foreground">{pr.concluidas} de {pr.total} itens concluídos</span>
                  </div>
                  <Progress value={pr.percentual ?? 0} className="h-2" />
                  {(pr.atrasadas ?? 0) > 0 && <p className="text-sm text-red-600">{pr.atrasadas} item(ns) atrasado(s)</p>}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum cronograma aplicado nesta loja.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="projetos">
          <ListaProjetos projetos={projetos ?? []} lojas={[loja]} tarefas={tarefas ?? []} clienteId={loja.cliente_id} lojaId={loja.id} />
        </TabsContent>
        <TabsContent value="tarefas"><TabelaTarefas tarefas={tarefas ?? []} /></TabsContent>
      </Tabs>
      {editar && <LojaForm clienteId={loja.cliente_id} loja={loja} aberto onFechar={() => setEditar(false)} />}
    </Pagina>
  )
}
