import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Mail } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Marca } from '@/components/Marca'

const ESPERA = 60

export default function Login() {
  const [passo, setPasso] = useState<1 | 2>(1)
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [restante, setRestante] = useState(0)

  useEffect(() => {
    if (restante <= 0) return
    const t = setTimeout(() => setRestante((r) => r - 1), 1000)
    return () => clearTimeout(t)
  }, [restante])

  async function enviarCodigo(e?: FormEvent) {
    e?.preventDefault()
    setErro('')
    setAviso('')
    const em = email.trim().toLowerCase()
    if (!em) return setErro('Informe o seu e-mail.')
    setCarregando(true)
    const { error } = await supabase.auth.signInWithOtp({ email: em, options: { shouldCreateUser: false } })
    setCarregando(false)
    if (error) {
      const m = error.message.toLowerCase()
      if (error.status === 429 || m.includes('rate limit') || m.includes('security purposes')) {
        const s = Number(m.match(/after (\d+) seconds?/)?.[1] ?? ESPERA)
        setRestante(s)
        setErro(`Aguarde ${s} segundos para pedir um novo código.`)
      } else if (m.includes('signups not allowed') || m.includes('not found') || m.includes('user not found') || error.status === 422 || error.status === 400) {
        setErro('Este e-mail não está cadastrado. Peça acesso ao administrador.')
      } else {
        setErro('Não foi possível enviar o código agora. Tente de novo em instantes.')
      }
      return
    }
    setEmail(em)
    setPasso(2)
    setRestante(ESPERA)
    setAviso(`Enviamos um código de 6 dígitos para ${em}.`)
  }

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const token = codigo.replace(/\D/g, '')
    if (token.length !== 6) return setErro('O código tem 6 dígitos.')
    setCarregando(true)
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    setCarregando(false)
    if (error) setErro('Código errado ou vencido. Confira o e-mail ou peça um novo código.')
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-muted/50 p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-white p-7 shadow-sm">
        <Marca className="mb-6" />
        <h1 className="text-lg font-semibold text-marinho">Entrar</h1>
        <p className="mb-5 text-sm text-muted-foreground">
          {passo === 1 ? 'Digite seu e-mail para receber um código de acesso.' : 'Digite o código que chegou no seu e-mail.'}
        </p>

        {passo === 1 ? (
          <form onSubmit={enviarCodigo} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" />
            </div>
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button className="w-full" disabled={carregando || restante > 0}>
              {carregando ? <Loader2 className="animate-spin" /> : <Mail />}
              {restante > 0 ? `Aguarde ${restante}s` : 'Receber código'}
            </Button>
          </form>
        ) : (
          <form onSubmit={entrar} className="space-y-4">
            {aviso && <p className="rounded-md bg-laranja-50 px-3 py-2 text-sm text-marinho">{aviso}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="codigo">Código de 6 dígitos</Label>
              <Input
                id="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                className="text-center text-lg tracking-[0.5em]"
                placeholder="000000"
              />
            </div>
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button className="w-full" disabled={carregando}>
              {carregando && <Loader2 className="animate-spin" />}
              Entrar
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" className="text-muted-foreground hover:text-marinho" onClick={() => { setPasso(1); setCodigo(''); setErro('') }}>
                Trocar e-mail
              </button>
              <button type="button" className="font-medium text-primary disabled:text-muted-foreground" disabled={restante > 0 || carregando} onClick={() => enviarCodigo()}>
                {restante > 0 ? `Reenviar em ${restante}s` : 'Reenviar código'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
