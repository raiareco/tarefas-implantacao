import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Cabecalho, Campo, Carregando, Pagina, Vazio } from '@/components/Comuns'
import { useAuth } from '@/hooks/useAuth'
import { traduzirErro, useInvalidar, useModelos, useSalvar } from '@/hooks/useDados'
import { duplicarModelo } from '@/lib/modelos'
import { TIPO_PROJETO } from '@/lib/tipos'

export default function Modelos() {
  const { eAdmin } = useAuth()
  const { data: modelos, isLoading } = useModelos()
  const invalidar = useInvalidar()
  const navegar = useNavigate()
  const [duplicando, setDuplicando] = useState<string | null>(null)
  const [novo, setNovo] = useState(false)

  async function duplicar(id: string) {
    setDuplicando(id)
    try {
      const novoId = await duplicarModelo(id)
      invalidar('modelos')
      toast.success('Modelo duplicado')
      navegar(`/modelos/${novoId}`)
    } catch (e) {
      toast.error(traduzirErro((e as Error).message))
    } finally {
      setDuplicando(null)
    }
  }

  return (
    <Pagina className="max-w-5xl">
      <Cabecalho
        titulo="Modelos"
        subtitulo="Cronogramas e boards prontos para aplicar nas lojas"
        acoes={eAdmin && <Button onClick={() => setNovo(true)}><Plus /> Novo modelo</Button>}
      />
      {isLoading ? <Carregando /> : !modelos?.length ? <Vazio>Nenhum modelo.</Vazio> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {modelos.map((m) => (
            <div key={m.id} className="flex flex-col rounded-lg border bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/modelos/${m.id}`} className="font-medium text-marinho hover:text-primary">{m.nome}</Link>
                <Badge variant={m.tipo === 'board' ? 'marinho' : 'default'}>{TIPO_PROJETO[m.tipo]}</Badge>
              </div>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{m.descricao || 'Sem descrição.'}</p>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" size="sm" asChild><Link to={`/modelos/${m.id}`}>{eAdmin ? 'Editar' : 'Ver'}</Link></Button>
                {eAdmin && (
                  <Button variant="ghost" size="sm" onClick={() => duplicar(m.id)} disabled={!!duplicando}>
                    {duplicando === m.id ? <Loader2 className="animate-spin" /> : <Copy />} Duplicar
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {novo && <NovoModelo onFechar={() => setNovo(false)} />}
    </Pagina>
  )
}

function NovoModelo({ onFechar }: { onFechar: () => void }) {
  const salvar = useSalvar('modelos', { mensagem: 'Modelo criado' })
  const salvarCol = useSalvar('modelo_colunas', { mensagem: false })
  const navegar = useNavigate()
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('cronograma')
  async function criar() {
    if (!nome.trim()) return toast.error('Informe o nome.')
    const r = await salvar.mutateAsync({ tipo: 'inserir', valores: { nome: nome.trim(), tipo } })
    const id = r[0].id
    await salvarCol.mutateAsync({
      tipo: 'inserir',
      valores: [
        { modelo_id: id, nome: 'A fazer', ordem: 0, cor: '#94A3B8' },
        { modelo_id: id, nome: 'Em andamento', ordem: 1, cor: '#F97316' },
        { modelo_id: id, nome: 'Concluído', ordem: 2, cor: '#16A34A', e_concluida: true },
      ],
    })
    onFechar()
    navegar(`/modelos/${id}`)
  }
  return (
    <Dialog open onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Novo modelo</DialogTitle></DialogHeader>
        <Campo label="Nome"><Input autoFocus value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
        <Campo label="Tipo">
          <Select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="cronograma">Cronograma</option>
            <option value="board">Board</option>
          </Select>
        </Campo>
        <DialogFooter>
          <Button variant="outline" onClick={onFechar}>Cancelar</Button>
          <Button onClick={criar} disabled={salvar.isPending}>Criar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
