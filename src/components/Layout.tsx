import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Building2, CalendarDays, ChevronDown, ChevronRight, LayoutDashboard, LayoutTemplate,
  ListChecks, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings, Store, Users,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useClientes, useLojas } from '@/hooks/useDados'
import { useRealtimeTarefas } from '@/hooks/useRealtime'
import { Marca } from '@/components/Marca'
import { Button } from '@/components/ui/button'
import { TarefaPainel } from '@/components/TarefaPainel'
import { NovoItemDialog } from '@/components/NovoItemDialog'
import { cn } from '@/lib/utils'

function Item({ to, icon: Icon, label, recolhido, end }: { to: string; icon: typeof Menu; label: string; recolhido: boolean; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={recolhido ? label : undefined}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors',
          isActive ? 'bg-laranja-50 font-medium text-marinho' : 'text-slate-600 hover:bg-muted hover:text-marinho',
          recolhido && 'justify-center px-0',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn('h-4 w-4 shrink-0', isActive && 'text-primary')} />
          {!recolhido && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  )
}

function ArvoreClientes() {
  const { data: clientes } = useClientes()
  const { data: lojas } = useLojas()
  const [abertos, setAbertos] = useState<Record<string, boolean>>({})
  if (!clientes?.length) return null
  return (
    <div className="ml-3 mt-0.5 space-y-0.5 border-l pl-2">
      {clientes.map((c) => {
        const ls = lojas?.filter((l) => l.cliente_id === c.id) ?? []
        const aberto = abertos[c.id]
        return (
          <div key={c.id}>
            <div className="flex items-center">
              <button
                className="flex h-6 w-5 shrink-0 items-center justify-center text-slate-400 hover:text-marinho"
                onClick={() => setAbertos((a) => ({ ...a, [c.id]: !a[c.id] }))}
                aria-label={aberto ? 'Recolher' : 'Expandir'}
              >
                {ls.length > 0 && (aberto ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />)}
              </button>
              <NavLink
                to={`/clientes/${c.id}`}
                className={({ isActive }) =>
                  cn('flex-1 truncate rounded px-1.5 py-1 text-[13px]', isActive ? 'font-medium text-primary' : 'text-slate-600 hover:text-marinho')
                }
              >
                {c.nome}
              </NavLink>
            </div>
            {aberto &&
              ls.map((l) => (
                <NavLink
                  key={l.id}
                  to={`/lojas/${l.id}`}
                  className={({ isActive }) =>
                    cn(
                      'ml-5 flex items-center gap-1.5 truncate rounded px-1.5 py-1 text-[12.5px]',
                      isActive ? 'font-medium text-primary' : 'text-slate-500 hover:text-marinho',
                    )
                  }
                >
                  <Store className="h-3 w-3 shrink-0" />
                  <span className="truncate">{l.nome}</span>
                </NavLink>
              ))}
          </div>
        )
      })}
    </div>
  )
}

export default function Layout() {
  const { perfil, eAdmin, sair } = useAuth()
  const [recolhido, setRecolhido] = useState(() => localStorage.getItem('menu-recolhido') === '1')
  const [abertoCelular, setAbertoCelular] = useState(false)
  const local = useLocation()
  useRealtimeTarefas(true)

  useEffect(() => setAbertoCelular(false), [local.pathname])
  useEffect(() => {
    try { localStorage.setItem('menu-recolhido', recolhido ? '1' : '0') } catch { /* sem storage */ }
  }, [recolhido])

  const menu = (rec: boolean) => (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-3">
      <Item to="/" end icon={LayoutDashboard} label="Painel" recolhido={rec} />
      <Item to="/calendario" icon={CalendarDays} label="Calendário" recolhido={rec} />
      <Item to="/minhas-tarefas" icon={ListChecks} label="Minhas tarefas" recolhido={rec} />
      <Item to="/clientes" end icon={Building2} label="Clientes" recolhido={rec} />
      {!rec && <ArvoreClientes />}
      <Item to="/modelos" icon={LayoutTemplate} label="Modelos" recolhido={rec} />
      {eAdmin && <Item to="/usuarios" icon={Users} label="Usuários" recolhido={rec} />}
      {eAdmin && <Item to="/configuracoes" icon={Settings} label="Configurações" recolhido={rec} />}
    </nav>
  )

  return (
    <div className="flex h-full">
      {/* Menu lateral (notebook) */}
      <aside className={cn('hidden shrink-0 flex-col border-r bg-white transition-all md:flex', recolhido ? 'w-14' : 'w-60')}>
        <div className={cn('flex h-14 items-center border-b px-3', recolhido ? 'justify-center' : 'justify-between')}>
          {!recolhido && <Marca />}
          <Button variant="ghost" size="icon" onClick={() => setRecolhido((r) => !r)} title={recolhido ? 'Abrir menu' : 'Recolher menu'}>
            {recolhido ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        {menu(recolhido)}
      </aside>

      {/* Menu no celular */}
      {abertoCelular && (
        <div className="fixed inset-0 z-30 md:hidden">
          <div className="absolute inset-0 bg-marinho-900/30" onClick={() => setAbertoCelular(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center border-b px-3"><Marca /></div>
            {menu(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-white px-4">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setAbertoCelular(true)}>
            <Menu />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium text-marinho">{perfil?.nome || perfil?.email}</div>
              <div className="text-[11px] text-muted-foreground">{perfil?.papel === 'admin' ? 'Administrador' : 'Visualizador'}</div>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-marinho text-xs font-semibold text-white">
              {(perfil?.nome || perfil?.email || '?').slice(0, 1).toUpperCase()}
            </div>
            <Button variant="ghost" size="sm" onClick={sair}>
              <LogOut /> <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60">
          <Outlet />
        </main>
      </div>

      <TarefaPainel />
      <NovoItemDialog />
    </div>
  )
}
