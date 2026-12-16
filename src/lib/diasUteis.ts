import { addDays } from 'date-fns'
import { deISO, paraISO } from '@/lib/datas'

/** Mesma regra da função somar_dias_uteis do banco (usada na prévia). */
export function somarDiasUteis(inicio: string, dias: number, feriados: Set<string>): string {
  let d = deISO(inicio)!
  const util = (x: Date) => x.getDay() !== 0 && x.getDay() !== 6 && !feriados.has(paraISO(x))
  while (!util(d)) d = addDays(d, 1)
  let n = 0
  while (n < dias) {
    d = addDays(d, 1)
    if (util(d)) n++
  }
  return paraISO(d)
}
