import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderKanban, GanttChart, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Vazio } from '@/components/Comuns'
import { ProjetoForm } from '@/components/Formularios'
import { useAuth } from '@/hooks/useAuth'
import { formatarData } from '@/lib/datas'
import { TIPO_PROJETO, type Loja, type Projeto, type TarefaCompleta } from '@/lib/tipos'

export function ListaProjetos({ projetos, lojas, tarefas, clienteId, lojaId }: {
  projetos: Projeto[]; lojas: Loja[]; tarefas: TarefaCompleta[]; clienteId: string; lojaId?: string
}) {
  const { eAdmin } = useAuth()
  const [novo, setNovo] = useState(false)
  return (
    <div className="space-y-3">
      {eAdmin && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={() => setNovo(true)}><Plus /> Projeto em branco</Button>
        </div>
      )}
      {projetos.length === 0 ? (
        <Vazio>Nenhum projeto ainda. Use “Aplicar modelo” ou crie um em branco.</Vazio>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projetos.map((p) => {
            const ts = tarefas.filter((t) => t.projeto_id === p.id)
            const feitas = ts.filter((t) => t.e_concluida).length
            const loja = lojas.find((l) => l.id === p.loja_id)
            return (
              <Link key={p.id} to={`/projetos/${p.id}`} className="group rounded-lg border bg-white p-4 transition hover:border-laranja-500/40 hover:shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {p.tipo === 'board' ? <FolderKanban className="h-4 w-4 text-marinho" /> : <GanttChart className="h-4 w-4 text-primary" />}
                    <span className="font-medium text-marinho group-hover:text-primary">{p.nome}</span>
                  </div>
                  <Badge variant={p.tipo === 'board' ? 'marinho' : 'default'}>{TIPO_PROJETO[p.tipo]}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {loja ? loja.nome : 'Cliente inteiro'}{p.data_inicio ? ` · início ${formatarData(p.data_inicio)}` : ''}
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Progress value={ts.length ? (feitas / ts.length) * 100 : 0} className="flex-1" />
                  {feitas}/{ts.length}
                </div>
              </Link>
            )
          })}
        </div>
      )}
      {novo && <ProjetoForm clienteId={clienteId} lojaId={lojaId} aberto onFechar={() => setNovo(false)} />}
    </div>
  )
}
