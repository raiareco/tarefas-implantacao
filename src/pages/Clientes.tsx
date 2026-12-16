import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { Cabecalho, Carregando, Pagina, StatusClienteBadge, Vazio } from '@/components/Comuns'
import { ClienteForm } from '@/components/Formularios'
import { useAuth } from '@/hooks/useAuth'
import { useClientes, useLojas, useProgressoLojas } from '@/hooks/useDados'

export default function Clientes() {
  const { eAdmin } = useAuth()
  const { data: clientes, isLoading } = useClientes()
  const { data: lojas } = useLojas()
  const { data: progresso } = useProgressoLojas()
  const [novo, setNovo] = useState(false)
  const [busca, setBusca] = useState('')
  const navegar = useNavigate()

  const linhas = useMemo(
    () =>
      (clientes ?? [])
        .filter((c) => c.nome.toLowerCase().includes(busca.toLowerCase()))
        .map((c) => {
          const pr = progresso?.filter((p) => p.cliente_id === c.id && (p.total ?? 0) > 0) ?? []
          const media = pr.length ? Math.round(pr.reduce((s, p) => s + (p.percentual ?? 0), 0) / pr.length) : 0
          return { c, nLojas: lojas?.filter((l) => l.cliente_id === c.id).length ?? 0, media, temCronograma: pr.length > 0 }
        }),
    [clientes, lojas, progresso, busca],
  )

  return (
    <Pagina>
      <Cabecalho titulo="Clientes" subtitulo="Grupos atendidos e as suas lojas" acoes={eAdmin && <Button onClick={() => setNovo(true)}><Plus /> Novo cliente</Button>} />
      <Input placeholder="Buscar cliente…" value={busca} onChange={(e) => setBusca(e.target.value)} className="max-w-xs bg-white" />
      {isLoading ? (
        <Carregando />
      ) : linhas.length === 0 ? (
        <Vazio acao={eAdmin && <Button size="sm" onClick={() => setNovo(true)}><Plus /> Novo cliente</Button>}>Nenhum cliente cadastrado.</Vazio>
      ) : (
        <Table>
          <THead>
            <tr><TH>Cliente</TH><TH>Lojas</TH><TH>Status</TH><TH className="w-56">Progresso médio</TH></tr>
          </THead>
          <TBody>
            {linhas.map(({ c, nLojas, media, temCronograma }) => (
              <TR key={c.id} className="cursor-pointer bg-white hover:bg-laranja-50/50" onClick={() => navegar(`/clientes/${c.id}`)}>
                <TD className="font-medium text-marinho">{c.nome}</TD>
                <TD className="text-muted-foreground">{nLojas}</TD>
                <TD><StatusClienteBadge status={c.status} /></TD>
                <TD>
                  {temCronograma ? (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Progress value={media} className="flex-1" />{media}%</div>
                  ) : <span className="text-xs text-muted-foreground">Sem cronograma</span>}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      {novo && <ClienteForm aberto onFechar={() => setNovo(false)} />}
    </Pagina>
  )
}
