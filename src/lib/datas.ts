import { addDays, format, parseISO, startOfWeek, endOfWeek, isValid } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export const FUSO = 'America/Fortaleza'

/** Data de hoje (yyyy-MM-dd) no fuso de Fortaleza. */
export function hojeISO(): string {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return partes // en-CA já vem como yyyy-MM-dd
}

/** Converte 'yyyy-MM-dd' em Date local (sem passar por UTC, evitando o bug do "dia anterior"). */
export function deISO(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const d = parseISO(iso.slice(0, 10))
  return isValid(d) ? d : null
}

/** Date local -> 'yyyy-MM-dd'. */
export function paraISO(d: Date): string {
  return format(d, 'yyyy-MM-dd')
}

export function somarDias(iso: string, dias: number): string {
  return paraISO(addDays(deISO(iso)!, dias))
}

export function formatarData(iso: string | null | undefined): string {
  const d = deISO(iso)
  return d ? format(d, 'dd/MM/yyyy') : '—'
}

export function formatarDataCurta(iso: string | null | undefined): string {
  const d = deISO(iso)
  return d ? format(d, "dd 'de' MMM", { locale: ptBR }) : '—'
}

export function formatarDiaSemana(iso: string): string {
  const d = deISO(iso)
  return d ? format(d, "EEEE, dd 'de' MMMM", { locale: ptBR }) : ''
}

export function formatarHora(h: string | null | undefined): string {
  return h ? h.slice(0, 5) : ''
}

export function formatarDataHora(ts: string | null | undefined): string {
  if (!ts) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(ts))
}

export function semanaAtual(): { inicio: string; fim: string } {
  const hoje = deISO(hojeISO())!
  return {
    inicio: paraISO(startOfWeek(hoje, { weekStartsOn: 1 })),
    fim: paraISO(endOfWeek(hoje, { weekStartsOn: 1 })),
  }
}

export function proximaSegunda(): string {
  const hoje = deISO(hojeISO())!
  const dia = hoje.getDay() // 0 dom ... 6 sáb
  const falta = ((8 - dia) % 7) || 7
  return paraISO(addDays(hoje, falta))
}

export function diferencaDias(a: string, b: string): number {
  return Math.round((deISO(b)!.getTime() - deISO(a)!.getTime()) / 86400000)
}
