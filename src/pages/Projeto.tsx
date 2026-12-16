import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { GanttChart, KanbanSquare, List, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Cabecalho, Carregando, Confirmar, Pagina, Vazio } from '@/components/Comuns'
import { ProjetoForm } from '@/components/Formularios'
import { Kanban } from '@/components/Kanban'
import { LinhaDoTempo } from '@/components/LinhaDoTempo'
import { TabelaTarefas } from '@/components/TabelaTarefas'
import { useAuth } from '@/hooks/useAuth'
import { useCliente, useColunas, useLoja, useProjeto, useSalvar, useTarefas } from '@/hooks/useDados'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { formatarData } from '@/lib/datas'
import { TIPO_PROJETO } from '@/lib/tipos'
import { cn } from '@/lib/utils'

type Visao = 'lista' | 'kanban' | 'tempo'

export default function ProjetoPagina() {
  const { id } = useParams()
  const { eAdmin } = useAuth()
  const { abrirNovoItem } = usePainelTarefa()
  const { data: projeto, isLoading } = useProjeto(id)
  const { data: cliente } = useCliente(projeto?.cliente_id)
  const { data: loja } = useLoja(projeto?.loja_id ?? undefined)
  const { data: colunas } = useColunas(id)
  const { data: tarefas } = useTarefas({ projetoId: id })
  const salvar = useSalvar('projetos')
  const navegar = useNavigate()
  const [editar, setEditar] = useState(false)
  const [visao, setVisao] = useState<Visao>('lista')

  useEffect(() => {
    if (projeto) setVisao(projeto.tipo === 'board' ? 'kanban' : 'lista')
  }, [projeto?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <Carregando />
  if (!projeto) return <Pagina><Vazio>Projeto não encontrado.</Vazio></Pagina>

  const trilha = [
    { label: 'Clientes', to: '/clientes' },
    { label: cliente?.nome ?? '…', to: `/clientes/${projeto.cliente_id}` },
    ...(loja ? [{ label: loja.nome, to: `/lojas/${loja.id}` }] : []),
    { label: projeto.nome },
  ]
  const visoes: { v: Visao; label: string; icone: typeof List }[] = [
    { v: 'lista', label: 'Lista', icone: List },
    { v: 'kanban', label: 'Kanban', icone: KanbanSquare },
    { v: 'tempo', label: 'Linha do tempo', icone: GanttChart },
  ]

  return (
    <Pagina className="max-w-none">
      <Cabecalho
        trilha={trilha}
        titulo={<span className="flex items-center gap-2">{projeto.nome} <Badge variant={projeto.tipo === 'board' ? 'marinho' : 'default'}>{TIPO_PROJETO[projeto.tipo]}</Badge></span>}
        subtitulo={[loja ? loja.nome : 'Cliente inteiro', projeto.data_inicio && `início ${formatarData(projeto.data_inicio)}`].filter(Boolean).join(' · ')}
        acoes={
          eAdmin && (
            <>
              <Button variant="ghost" size="icon" onClick={() => setEditar(true)} title="Editar projeto"><Pencil /></Button>
              <Confirmar
                titulo={`Excluir o projeto "${projeto.nome}"?`}
                descricao="Todas as colunas e tarefas dele serão apagadas."
                onConfirmar={async () => { await salvar.mutateAsync({ tipo: 'apagar', id: projeto.id }); navegar(loja ? `/lojas/${loja.id}` : `/clientes/${projeto.cliente_id}`) }}
              >
                {(abrir) => <Button variant="ghost" size="icon" onClick={abrir} title="Excluir projeto"><Trash2 className="text-destructive" /></Button>}
              </Confirmar>
              <Button onClick={() => abrirNovoItem({ projetoId: projeto.id })}><Plus /> Novo item</Button>
            </>
          )
        }
      />

      <div className="inline-flex rounded-lg border bg-white p-0.5">
        {visoes.map(({ v, label, icone: Icone }) => (
          <button
            key={v}
            onClick={() => setVisao(v)}
            className={cn('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm', visao === v ? 'bg-marinho text-white' : 'text-muted-foreground hover:text-marinho')}
          >
            <Icone className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {!tarefas || !colunas ? (
        <Carregando />
      ) : visao === 'lista' ? (
        <TabelaTarefas tarefas={tarefas} mostrarProjeto={false} />
      ) : visao === 'kanban' ? (
        <Kanban projetoId={projeto.id} colunas={colunas} tarefas={tarefas} />
      ) : (
        <LinhaDoTempo tarefas={tarefas} />
      )}
      {editar && <ProjetoForm clienteId={projeto.cliente_id} projeto={projeto} aberto onFechar={() => setEditar(false)} />}
    </Pagina>
  )
}
