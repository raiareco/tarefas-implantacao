import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, ChevronRight, Loader2, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { STATUS_CLIENTE, STATUS_LOJA, type TarefaCompleta } from '@/lib/tipos'
import { formatarData, formatarHora, hojeISO } from '@/lib/datas'
import { cn } from '@/lib/utils'

export function Pagina({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6', className)}>{children}</div>
}

export function Cabecalho({
  titulo, subtitulo, trilha, acoes,
}: { titulo: ReactNode; subtitulo?: ReactNode; trilha?: { label: string; to?: string }[]; acoes?: ReactNode }) {
  return (
    <div className="space-y-1">
      {trilha && trilha.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          {trilha.map((t, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3" />}
              {t.to ? <Link to={t.to} className="hover:text-primary">{t.label}</Link> : <span>{t.label}</span>}
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-marinho">{titulo}</h1>
          {subtitulo && <div className="text-sm text-muted-foreground">{subtitulo}</div>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>
    </div>
  )
}

export function Vazio({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-white px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
      {acao}
    </div>
  )
}

export function Carregando() {
  return (
    <div className="flex items-center justify-center py-10 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  )
}

export function StatusClienteBadge({ status }: { status: string | null }) {
  const v = status === 'ativo' ? 'verde' : status === 'pausado' ? 'default' : 'cinza'
  return <Badge variant={v}>{STATUS_CLIENTE[status ?? 'ativo']}</Badge>
}

export function StatusLojaBadge({ status }: { status: string | null }) {
  const s = status ?? 'nao_iniciada'
  const v = s === 'em_andamento' ? 'default' : s === 'concluida' ? 'verde' : s === 'pausada' ? 'marinho' : 'cinza'
  return <Badge variant={v}>{STATUS_LOJA[s]}</Badge>
}

export function estaAtrasada(t: Pick<TarefaCompleta, 'prazo' | 'e_concluida'>) {
  return !!t.prazo && t.prazo < hojeISO() && !t.e_concluida
}

export function PrazoTexto({ t }: { t: Pick<TarefaCompleta, 'prazo' | 'e_concluida' | 'data_inicio' | 'tipo' | 'hora_inicio'> }) {
  const atrasada = estaAtrasada(t)
  return (
    <span className={cn('whitespace-nowrap', atrasada && 'font-medium text-red-600')}>
      {t.data_inicio && t.prazo && t.data_inicio !== t.prazo ? `${formatarData(t.data_inicio)} – ` : ''}
      {formatarData(t.prazo ?? t.data_inicio)}
      {t.tipo === 'reuniao' && t.hora_inicio ? ` · ${formatarHora(t.hora_inicio)}` : ''}
    </span>
  )
}

export function TipoIcone({ tipo, className }: { tipo: string | null; className?: string }) {
  return tipo === 'reuniao' ? (
    <Video className={cn('h-3.5 w-3.5 shrink-0 text-marinho', className)} />
  ) : (
    <CalendarClock className={cn('h-3.5 w-3.5 shrink-0 text-primary', className)} />
  )
}

/** Botão que pede confirmação antes de uma ação destrutiva. */
export function Confirmar({
  titulo, descricao, onConfirmar, children, textoBotao = 'Excluir',
}: { titulo: string; descricao?: string; onConfirmar: () => Promise<unknown> | void; children: (abrir: () => void) => ReactNode; textoBotao?: string }) {
  const [aberto, setAberto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  return (
    <>
      {children(() => setAberto(true))}
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            {descricao && <DialogDescription>{descricao}</DialogDescription>}
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button
              variant="destructive"
              disabled={ocupado}
              onClick={async () => {
                setOcupado(true)
                try { await onConfirmar() } finally { setOcupado(false); setAberto(false) }
              }}
            >
              {ocupado && <Loader2 className="animate-spin" />}
              {textoBotao}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function Campo({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}
