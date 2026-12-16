import { Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { PainelTarefaProvider } from '@/hooks/usePainelTarefa'
import Layout from '@/components/Layout'
import Login from '@/pages/Login'
import SemAcesso from '@/pages/SemAcesso'
import Painel from '@/pages/Painel'
import Calendario from '@/pages/Calendario'
import MinhasTarefas from '@/pages/MinhasTarefas'
import Clientes from '@/pages/Clientes'
import ClientePagina from '@/pages/Cliente'
import LojaPagina from '@/pages/Loja'
import ProjetoPagina from '@/pages/Projeto'
import Modelos from '@/pages/Modelos'
import ModeloEditor from '@/pages/ModeloEditor'
import Usuarios from '@/pages/Usuarios'
import Configuracoes from '@/pages/Configuracoes'

function Carregando() {
  return (
    <div className="flex h-full items-center justify-center text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  )
}

export default function App() {
  const { session, carregandoSessao, perfil, carregandoPerfil, eAdmin } = useAuth()

  if (carregandoSessao) return <Carregando />
  if (!session) return <Login />
  if (carregandoPerfil) return <Carregando />
  if (!perfil || !perfil.ativo) return <SemAcesso />

  return (
    <PainelTarefaProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Painel />} />
          <Route path="/calendario" element={<Calendario />} />
          <Route path="/minhas-tarefas" element={<MinhasTarefas />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/clientes/:id" element={<ClientePagina />} />
          <Route path="/lojas/:id" element={<LojaPagina />} />
          <Route path="/projetos/:id" element={<ProjetoPagina />} />
          <Route path="/modelos" element={<Modelos />} />
          <Route path="/modelos/:id" element={<ModeloEditor />} />
          <Route path="/usuarios" element={eAdmin ? <Usuarios /> : <Navigate to="/" replace />} />
          <Route path="/configuracoes" element={eAdmin ? <Configuracoes /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </PainelTarefaProvider>
  )
}
