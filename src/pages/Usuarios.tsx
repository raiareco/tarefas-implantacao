import { useState } from 'react'
import { Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { Cabecalho, Campo, Carregando, Pagina } from '@/components/Comuns'
import { useAuth } from '@/hooks/useAuth'
import { traduzirErro, useInvalidar, usePerfis, useSalvar } from '@/hooks/useDados'
import { supabase } from '@/lib/supabase'

export default function Usuarios() {
  const { perfil: eu } = useAuth()
  const { data: perfis, isLoading } = usePerfis()
  const salvar = useSalvar('perfis')
  const [novo, setNovo] = useState(false)

  return (
    <Pagina className="max-w-5xl">
      <Cabecalho
        titulo="Usuários"
        subtitulo="Só entra no sistema quem estiver cadastrado aqui"
        acoes={<Button onClick={() => setNovo(true)}><UserPlus /> Adicionar usuário</Button>}
      />
      {isLoading ? <Carregando /> : (
        <Table>
          <THead><tr><TH>Nome</TH><TH>E-mail</TH><TH>Papel</TH><TH>Acesso</TH></tr></THead>
          <TBody>
            {perfis?.map((p) => {
              const souEu = p.id === eu?.id
              return (
                <TR key={p.id} className="bg-white">
                  <TD className="font-medium text-marinho">
                    {p.nome || '—'} {souEu && <Badge variant="cinza" className="ml-1">você</Badge>}
                    {!p.user_id && <Badge variant="outline" className="ml-1">nunca entrou</Badge>}
                  </TD>
                  <TD className="text-muted-foreground">{p.email}</TD>
                  <TD>
                    <Select
                      value={p.papel}
                      disabled={souEu}
                      className="h-8 w-36"
                      onChange={(e) => salvar.mutate({ tipo: 'alterar', id: p.id, valores: { papel: e.target.value } })}
                    >
                      <option value="admin">Administrador</option>
                      <option value="visualizador">Visualizador</option>
                    </Select>
                  </TD>
                  <TD>
                    <Button
                      size="sm"
                      variant={p.ativo ? 'outline' : 'default'}
                      disabled={souEu}
                      onClick={() => salvar.mutate({ tipo: 'alterar', id: p.id, valores: { ativo: !p.ativo } })}
                    >
                      {p.ativo ? 'Desativar' : 'Reativar'}
                    </Button>
                    {!p.ativo && <Badge variant="vermelho" className="ml-2">desativado</Badge>}
                  </TD>
                </TR>
              )
            })}
          </TBody>
        </Table>
      )}
      <p className="text-xs text-muted-foreground">Você não pode mudar o seu próprio papel nem se desativar, para não perder o acesso por engano.</p>
      {novo && <NovoUsuario onFechar={() => setNovo(false)} />}
    </Pagina>
  )
}

function NovoUsuario({ onFechar }: { onFechar: () => void }) {
  const invalidar = useInvalidar()
  const [f, setF] = useState({ nome: '', email: '', papel: 'visualizador' })
  const [ocupado, setOcupado] = useState(false)

  async function adicionar() {
    const email = f.email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast.error('E-mail inválido.')
    setOcupado(true)
    const { data, error } = await supabase.functions.invoke('adicionar-usuario', { body: { email, nome: f.nome.trim(), papel: f.papel } })
    setOcupado(false)
    if (error) {
      let msg = error.message
      try { msg = (await (error as { context?: Response }).context?.json())?.erro ?? msg } catch { /* sem corpo */ }
      return toast.error(traduzirErro(msg))
    }
    if (data?.erro) return toast.error(data.erro)
    invalidar('perfis')
    toast.success(`${email} pode entrar agora com o código por e-mail`)
    onFechar()
  }

  return (
    <Dialog open onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar usuário</DialogTitle>
          <DialogDescription>A pessoa entra com o e-mail e um código de 6 dígitos. Não há senha.</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); adicionar() }}>
          <Campo label="Nome"><Input autoFocus value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Campo>
          <Campo label="E-mail"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo>
          <Campo label="Papel">
            <Select value={f.papel} onChange={(e) => setF({ ...f, papel: e.target.value })}>
              <option value="visualizador">Visualizador (só acompanha)</option>
              <option value="admin">Administrador (cria, edita e apaga)</option>
            </Select>
          </Campo>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onFechar}>Cancelar</Button>
            <Button type="submit" disabled={ocupado}>{ocupado && <Loader2 className="animate-spin" />}Adicionar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
