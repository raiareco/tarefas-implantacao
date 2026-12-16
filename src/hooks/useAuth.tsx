import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Perfil } from '@/lib/tipos'

interface AuthCtx {
  session: Session | null
  carregandoSessao: boolean
  perfil: Perfil | null
  carregandoPerfil: boolean
  eAdmin: boolean
  sair: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [carregandoSessao, setCarregando] = useState(true)
  const qc = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setCarregando(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  const { data: perfil, isLoading } = useQuery({
    queryKey: ['meu-perfil', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('perfis').select('*').eq('user_id', userId!).maybeSingle()
      if (error) throw error
      return data
    },
  })

  const sair = async () => {
    await supabase.auth.signOut()
    qc.clear()
  }

  const p = perfil ?? null
  return (
    <Ctx.Provider
      value={{
        session,
        carregandoSessao,
        perfil: p,
        carregandoPerfil: !!userId && isLoading,
        eAdmin: !!p && !!p.ativo && p.papel === 'admin',
        sair,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
