import { useMemo } from 'react'
import { Cabecalho, Carregando, Pagina, PrazoTexto, TipoIcone, Vazio } from '@/components/Comuns'
import { useAuth } from '@/hooks/useAuth'
import { useTarefas } from '@/hooks/useDados'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { hojeISO, semanaAtual } from '@/lib/datas'
import type { TarefaCompleta } from '@/lib/tipos'
import { cn } from '@/lib/utils'

export default function MinhasTarefas() {
  const { perfil } = useAuth()
  const { data: tarefas, isLoading } = useTarefas({ responsavelId: perfil?.id }, !!perfil?.id)

  const grupos = useMemo(() => {
    const hoje = hojeISO()
    const { fim } = semanaAtual()
    const abertas = (tarefas ?? []).filter((t) => !t.e_concluida)
    return [
      { nome: 'Atrasadas', cor: 'text-red-600', itens: abertas.filter((t) => t.prazo && t.prazo < hoje) },
      { nome: 'Hoje', cor: 'text-primary', itens: abertas.filter((t) => t.prazo === hoje || (!t.prazo && t.data_inicio === hoje)) },
      { nome: 'Esta semana', cor: 'text-marinho', itens: abertas.filter((t) => t.prazo && t.prazo > hoje && t.prazo <= fim) },
      { nome: 'Depois', cor: 'text-muted-foreground', itens: abertas.filter((t) => !t.prazo ? t.data_inicio !== hoje : t.prazo > fim) },
    ]
  }, [tarefas])

  return (
    <Pagina className="max-w-4xl">
      <Cabecalho titulo="Minhas tarefas" subtitulo="Itens em aberto em que você é o responsável" />
      {isLoading ? (
        <Carregando />
      ) : grupos.every((g) => g.itens.length === 0) ? (
        <Vazio>Nada pendente com você. 🎉</Vazio>
      ) : (
        grupos.map((g) => g.itens.length > 0 && (
          <section key={g.nome} className="space-y-2">
            <h2 className={cn('text-sm font-semibold', g.cor)}>{g.nome} <span className="font-normal text-muted-foreground">({g.itens.length})</span></h2>
            <ul className="divide-y rounded-lg border bg-white">{g.itens.map((t) => <LinhaTarefa key={t.id} t={t} />)}</ul>
          </section>
        ))
      )}
    </Pagina>
  )
}

export function LinhaTarefa({ t, compacta }: { t: TarefaCompleta; compacta?: boolean }) {
  const { abrir } = usePainelTarefa()
  return (
    <li>
      <button onClick={() => abrir(t.id!)} className={cn('flex w-full items-center gap-3 px-3 text-left hover:bg-laranja-50/50', compacta ? 'py-2' : 'py-2.5')}>
        <TipoIcone tipo={t.tipo} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-marinho">{t.titulo}</div>
          <div className="truncate text-xs text-muted-foreground">{[t.cliente_nome, t.loja_nome, t.projeto_nome].filter(Boolean).join(' · ')}</div>
        </div>
        <span className="text-xs text-muted-foreground"><PrazoTexto t={t} /></span>
      </button>
    </li>
  )
}
