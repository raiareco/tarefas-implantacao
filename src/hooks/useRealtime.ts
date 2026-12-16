import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

/** Atualiza a tela de todos quando uma tarefa muda. */
export function useRealtimeTarefas(ativo: boolean) {
  const qc = useQueryClient()
  useEffect(() => {
    if (!ativo) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const canal = supabase
      .channel('tarefas-mudancas')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tarefas' }, () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          qc.invalidateQueries({ queryKey: ['tarefas'] })
          qc.invalidateQueries({ queryKey: ['progresso'] })
        }, 300)
      })
      .subscribe()
    return () => {
      clearTimeout(timer)
      supabase.removeChannel(canal)
    }
  }, [ativo, qc])
}
