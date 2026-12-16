import { LogOut, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

export default function SemAcesso() {
  const { sair, session } = useAuth()
  return (
    <div className="flex min-h-full items-center justify-center bg-muted/50 p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-white p-7 text-center shadow-sm">
        <ShieldOff className="mx-auto mb-3 h-8 w-8 text-primary" />
        <h1 className="text-lg font-semibold text-marinho">Acesso desativado</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          O e-mail {session?.user.email} não tem acesso ativo. Fale com o administrador.
        </p>
        <Button variant="outline" className="mt-5" onClick={sair}>
          <LogOut /> Sair
        </Button>
      </div>
    </div>
  )
}
