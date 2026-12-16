import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Rocket, Video } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Cabecalho, Carregando, Pagina, StatusLojaBadge } from '@/components/Comuns'
import { LinhaTarefa } from '@/pages/MinhasTarefas'
import { useAuth } from '@/hooks/useAuth'
import { useProgressoLojas, useTarefas } from '@/hooks/useDados'
import { formatarDiaSemana, hojeISO, semanaAtual } from '@/lib/datas'

export default function Painel() {
  const { perfil } = useAuth()
  const { data: progresso, isLoading } = useProgressoLojas()
  const { data: tarefas } = useTarefas()

  const { atrasadas, reunioes, andamento } = useMemo(() => {
    const hoje = hojeISO()
    const sem = semanaAtual()
    const ts = tarefas ?? []
    return {
      atrasadas: ts.filter((t) => t.prazo && t.prazo < hoje && !t.e_concluida).sort((a, b) => a.prazo!.localeCompare(b.prazo!)),
      reunioes: ts
        .filter((t) => t.tipo === 'reuniao' && t.prazo && t.prazo >= sem.inicio && t.prazo <= sem.fim)
        .sort((a, b) => (a.prazo! + (a.hora_inicio ?? '')).localeCompare(b.prazo! + (b.hora_inicio ?? ''))),
      andamento: (progresso ?? []).filter((p) => p.status_implantacao === 'em_andamento'),
    }
  }, [tarefas, progresso])

  const primeiroNome = (perfil?.nome ?? '').split(' ')[0]

  return (
    <Pagina>
      <Cabecalho titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Painel'} subtitulo={<span className="capitalize">{formatarDiaSemana(hojeISO())}</span>} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Numero icone={Rocket} valor={andamento.length} rotulo="Implantações em andamento" />
        <Numero icone={AlertTriangle} valor={atrasadas.length} rotulo="Tarefas atrasadas" destaque={atrasadas.length > 0} />
        <Numero icone={Video} valor={reunioes.length} rotulo="Reuniões nesta semana" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Tarefas atrasadas</CardTitle></CardHeader>
          <CardContent className="p-0 pb-2">
            {atrasadas.length === 0 ? <p className="px-4 pb-3 text-sm text-muted-foreground">Nada atrasado.</p> : (
              <ul className="max-h-80 divide-y overflow-y-auto">{atrasadas.map((t) => <LinhaTarefa key={t.id} t={t} compacta />)}</ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Reuniões da semana</CardTitle></CardHeader>
          <CardContent className="p-0 pb-2">
            {reunioes.length === 0 ? <p className="px-4 pb-3 text-sm text-muted-foreground">Nenhuma reunião nesta semana.</p> : (
              <ul className="max-h-80 divide-y overflow-y-auto">{reunioes.map((t) => <LinhaTarefa key={t.id} t={t} compacta />)}</ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Progresso por loja</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <Carregando /> : !progresso?.some((p) => (p.total ?? 0) > 0) ? (
            <p className="text-sm text-muted-foreground">Nenhum cronograma aplicado ainda.</p>
          ) : (
            <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
              {progresso.filter((p) => (p.total ?? 0) > 0).map((p) => (
                <Link key={p.loja_id} to={`/lojas/${p.loja_id}`} className="group block">
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">
                      <span className="text-muted-foreground">{p.cliente_nome} · </span>
                      <span className="font-medium text-marinho group-hover:text-primary">{p.loja_nome}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                      {(p.atrasadas ?? 0) > 0 && <span className="text-red-600">{p.atrasadas} atrasada(s)</span>}
                      <StatusLojaBadge status={p.status_implantacao} /> {p.percentual}%
                    </span>
                  </div>
                  <Progress value={p.percentual ?? 0} />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Pagina>
  )
}

function Numero({ icone: Icone, valor, rotulo, destaque }: { icone: typeof Rocket; valor: number; rotulo: string; destaque?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-white p-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${destaque ? 'bg-red-50 text-red-600' : 'bg-laranja-50 text-primary'}`}>
        <Icone className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-semibold text-marinho">{valor}</div>
        <div className="text-xs text-muted-foreground">{rotulo}</div>
      </div>
    </div>
  )
}
