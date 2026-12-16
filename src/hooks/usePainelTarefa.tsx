import { createContext, useContext, useState, type ReactNode } from 'react'

export interface NovoItemPadrao {
  projetoId?: string
  clienteId?: string
  lojaId?: string
  colunaId?: string
  data?: string
}

interface Ctx {
  tarefaId: string | null
  abrir: (id: string) => void
  fechar: () => void
  novoItem: NovoItemPadrao | null
  abrirNovoItem: (p?: NovoItemPadrao) => void
  fecharNovoItem: () => void
}

const C = createContext<Ctx | null>(null)

export function PainelTarefaProvider({ children }: { children: ReactNode }) {
  const [tarefaId, setId] = useState<string | null>(null)
  const [novoItem, setNovo] = useState<NovoItemPadrao | null>(null)
  return (
    <C.Provider
      value={{
        tarefaId,
        abrir: setId,
        fechar: () => setId(null),
        novoItem,
        abrirNovoItem: (p) => setNovo(p ?? {}),
        fecharNovoItem: () => setNovo(null),
      }}
    >
      {children}
    </C.Provider>
  )
}

export function usePainelTarefa() {
  const c = useContext(C)
  if (!c) throw new Error('usePainelTarefa fora do provider')
  return c
}
