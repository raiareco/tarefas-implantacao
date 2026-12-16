import { useMemo, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import interactionPlugin from '@fullcalendar/interaction'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import type { EventDropArg, EventInput } from '@fullcalendar/core'
import type { EventResizeDoneArg } from '@fullcalendar/interaction'
import { format } from 'date-fns'
import { ExternalLink, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Cabecalho, Pagina, TipoIcone } from '@/components/Comuns'
import { useAuth } from '@/hooks/useAuth'
import { traduzirErro, useClientes, useInvalidar, useLojas, useTarefas } from '@/hooks/useDados'
import { usePainelTarefa } from '@/hooks/usePainelTarefa'
import { supabase } from '@/lib/supabase'
import { diferencaDias, formatarDiaSemana, formatarHora, hojeISO, paraISO, somarDias } from '@/lib/datas'
import type { TarefaCompleta } from '@/lib/tipos'
import type { TablesUpdate } from '@/types/database'

const COR_TAREFA = '#F97316'
const COR_REUNIAO = '#1E2A4A'
const COR_ATRASO = '#DC2626'

export default function Calendario() {
  const { eAdmin } = useAuth()
  const { abrir, abrirNovoItem } = usePainelTarefa()
  const { data: tarefas } = useTarefas()
  const { data: clientes } = useClientes()
  const { data: lojas } = useLojas()
  const invalidar = useInvalidar()
  const [clienteId, setClienteId] = useState('')
  const [lojaId, setLojaId] = useState('')
  const [tipo, setTipo] = useState('')

  const filtradas = useMemo(
    () =>
      (tarefas ?? []).filter(
        (t) =>
          (!clienteId || t.cliente_id === clienteId) &&
          (!lojaId || t.loja_id === lojaId) &&
          (!tipo || t.tipo === tipo) &&
          (t.prazo || t.data_inicio),
      ),
    [tarefas, clienteId, lojaId, tipo],
  )

  const hoje = hojeISO()
  const eventos: EventInput[] = useMemo(
    () =>
      filtradas.map((t) => {
        const atrasada = !!t.prazo && t.prazo < hoje && !t.e_concluida
        const cor = atrasada ? COR_ATRASO : t.tipo === 'reuniao' ? COR_REUNIAO : COR_TAREFA
        const base = {
          id: t.id!,
          title: [t.titulo, t.loja_nome ?? t.cliente_nome].filter(Boolean).join(' · '),
          backgroundColor: cor,
          textColor: '#fff',
          classNames: t.e_concluida ? ['evento-concluido'] : [],
          extendedProps: { tarefa: t },
        }
        if (t.tipo === 'reuniao') {
          const d = t.prazo ?? t.data_inicio!
          if (t.hora_inicio) {
            return { ...base, start: `${d}T${t.hora_inicio}`, end: t.hora_fim ? `${d}T${t.hora_fim}` : undefined, allDay: false, durationEditable: true }
          }
          return { ...base, start: d, allDay: true }
        }
        if (t.data_inicio && t.prazo && t.data_inicio !== t.prazo) {
          return { ...base, start: t.data_inicio, end: somarDias(t.prazo, 1), allDay: true }
        }
        return { ...base, start: t.prazo ?? t.data_inicio!, allDay: true }
      }),
    [filtradas, hoje],
  )

  async function gravar(id: string, valores: TablesUpdate<'tarefas'>, desfazer: () => void) {
    const { error } = await supabase.from('tarefas').update(valores).eq('id', id)
    if (error) {
      desfazer()
      toast.error(traduzirErro(error.message))
    } else {
      toast.success('Data alterada')
    }
    invalidar('tarefas')
  }

  function aoMover(info: EventDropArg) {
    const t = info.event.extendedProps.tarefa as TarefaCompleta
    const novoInicio = paraISO(info.event.start!)
    if (t.tipo === 'reuniao') {
      const valores: TablesUpdate<'tarefas'> = { data_inicio: novoInicio, prazo: novoInicio }
      if (!info.event.allDay) {
        valores.hora_inicio = format(info.event.start!, 'HH:mm')
        if (info.event.end) valores.hora_fim = format(info.event.end, 'HH:mm')
      }
      return gravar(t.id!, valores, info.revert)
    }
    const antigo = t.data_inicio && t.prazo && t.data_inicio !== t.prazo ? t.data_inicio : t.prazo ?? t.data_inicio!
    const delta = diferencaDias(antigo, novoInicio)
    gravar(
      t.id!,
      {
        data_inicio: t.data_inicio ? somarDias(t.data_inicio, delta) : null,
        prazo: t.prazo ? somarDias(t.prazo, delta) : null,
      },
      info.revert,
    )
  }

  function aoRedimensionar(info: EventResizeDoneArg) {
    const t = info.event.extendedProps.tarefa as TarefaCompleta
    if (t.tipo === 'reuniao' && !info.event.allDay) {
      return gravar(t.id!, { hora_inicio: format(info.event.start!, 'HH:mm'), hora_fim: format(info.event.end!, 'HH:mm') }, info.revert)
    }
    const fim = paraISO(info.event.end!)
    gravar(t.id!, { data_inicio: paraISO(info.event.start!), prazo: somarDias(fim, -1) }, info.revert)
  }

  const hojeReunioes = filtradas
    .filter((t) => t.tipo === 'reuniao' && (t.prazo ?? t.data_inicio) === hoje)
    .sort((a, b) => (a.hora_inicio ?? '').localeCompare(b.hora_inicio ?? ''))
  const hojeTarefas = filtradas.filter((t) => t.tipo === 'tarefa' && t.prazo === hoje)

  return (
    <Pagina className="max-w-none">
      <Cabecalho
        titulo="Calendário"
        acoes={eAdmin && <Button onClick={() => abrirNovoItem({ data: hoje })}><Plus /> Novo item</Button>}
      />
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        <Select value={clienteId} onChange={(e) => { setClienteId(e.target.value); setLojaId('') }} className="bg-white sm:w-48">
          <option value="">Todos os clientes</option>
          {clientes?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </Select>
        <Select value={lojaId} onChange={(e) => setLojaId(e.target.value)} className="bg-white sm:w-44" disabled={!clienteId}>
          <option value="">Todas as lojas</option>
          {lojas?.filter((l) => l.cliente_id === clienteId).map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
        </Select>
        <Select value={tipo} onChange={(e) => setTipo(e.target.value)} className="bg-white sm:w-40">
          <option value="">Tarefas e reuniões</option>
          <option value="tarefa">Só tarefas</option>
          <option value="reuniao">Só reuniões</option>
        </Select>
        <div className="flex items-center gap-3 text-xs text-muted-foreground sm:ml-auto">
          <Legenda cor={COR_TAREFA}>Tarefa</Legenda>
          <Legenda cor={COR_REUNIAO}>Reunião</Legenda>
          <Legenda cor={COR_ATRASO}>Atrasada</Legenda>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="rounded-lg border bg-white p-3">
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            locale={ptBrLocale}
            timeZone="local"
            initialView="dayGridMonth"
            headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek' }}
            buttonText={{ today: 'Hoje', month: 'Mês', week: 'Semana', day: 'Dia', list: 'Lista' }}
            height="auto"
            firstDay={0}
            dayMaxEvents={4}
            slotMinTime="07:00:00"
            slotMaxTime="20:00:00"
            nowIndicator
            events={eventos}
            editable={eAdmin}
            eventStartEditable={eAdmin}
            eventDurationEditable={eAdmin}
            eventClick={(i) => { i.jsEvent.preventDefault(); abrir(i.event.id) }}
            dateClick={(i) => eAdmin && abrirNovoItem({ data: i.dateStr.slice(0, 10) })}
            eventDrop={aoMover}
            eventResize={aoRedimensionar}
            eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          />
        </div>

        <aside className="space-y-3">
          <div className="rounded-lg border bg-white">
            <div className="border-b px-4 py-3">
              <div className="text-sm font-semibold text-marinho">Hoje</div>
              <div className="text-xs capitalize text-muted-foreground">{formatarDiaSemana(hoje)}</div>
            </div>
            <div className="space-y-4 p-4">
              <div>
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Reuniões</div>
                {hojeReunioes.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma reunião hoje.</p> : (
                  <ul className="space-y-2">
                    {hojeReunioes.map((t) => (
                      <li key={t.id} className="rounded-md border-l-2 border-marinho bg-marinho-50/60 px-3 py-2">
                        <button onClick={() => abrir(t.id!)} className="block w-full text-left">
                          <div className="text-xs font-semibold text-marinho">
                            {formatarHora(t.hora_inicio) || 'Sem horário'}{t.hora_fim && ` – ${formatarHora(t.hora_fim)}`}
                          </div>
                          <div className="text-sm text-marinho">{t.titulo}</div>
                          <div className="text-xs text-muted-foreground">{t.loja_nome ?? t.cliente_nome}</div>
                        </button>
                        {t.link_reuniao && (
                          <a href={t.link_reuniao} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                            <ExternalLink className="h-3 w-3" /> Entrar na reunião
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Vencem hoje</div>
                {hojeTarefas.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma tarefa vence hoje.</p> : (
                  <ul className="space-y-1">
                    {hojeTarefas.map((t) => (
                      <li key={t.id}>
                        <button onClick={() => abrir(t.id!)} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted">
                          <TipoIcone tipo={t.tipo} className="mt-0.5" />
                          <span className="min-w-0">
                            <span className={`block text-sm ${t.e_concluida ? 'text-muted-foreground line-through' : 'text-marinho'}`}>{t.titulo}</span>
                            <span className="block text-xs text-muted-foreground">{t.loja_nome ?? t.cliente_nome}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </Pagina>
  )
}

function Legenda({ cor, children }: { cor: string; children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: cor }} />{children}</span>
}
