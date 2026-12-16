import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Campo } from '@/components/Comuns'
import { useLojas, useSalvar } from '@/hooks/useDados'
import { STATUS_CLIENTE, STATUS_LOJA, TIPO_PROJETO, type Cliente, type Loja, type Projeto } from '@/lib/tipos'
import { hojeISO } from '@/lib/datas'

function Janela({ titulo, aberto, onFechar, onSalvar, ocupado, children }: {
  titulo: string; aberto: boolean; onFechar: () => void; onSalvar: () => void; ocupado: boolean; children: ReactNode
}) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{titulo}</DialogTitle></DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSalvar() }}>
          {children}
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onFechar}>Cancelar</Button>
            <Button type="submit" disabled={ocupado}>{ocupado && <Loader2 className="animate-spin" />}Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ClienteForm({ cliente, aberto, onFechar }: { cliente?: Cliente; aberto: boolean; onFechar: () => void }) {
  const salvar = useSalvar('clientes')
  const navegar = useNavigate()
  const [f, setF] = useState({
    nome: cliente?.nome ?? '', contato_nome: cliente?.contato_nome ?? '', contato_telefone: cliente?.contato_telefone ?? '',
    contato_email: cliente?.contato_email ?? '', plano: cliente?.plano ?? '', observacoes: cliente?.observacoes ?? '', status: cliente?.status ?? 'ativo',
  })
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))
  async function gravar() {
    if (!f.nome.trim()) return toast.error('Informe o nome do cliente.')
    const valores = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() || null : v]))
    if (cliente) {
      await salvar.mutateAsync({ tipo: 'alterar', id: cliente.id, valores })
      onFechar()
    } else {
      const r = await salvar.mutateAsync({ tipo: 'inserir', valores })
      onFechar()
      if (r[0]) navegar(`/clientes/${r[0].id}`)
    }
  }
  return (
    <Janela titulo={cliente ? 'Editar cliente' : 'Novo cliente'} aberto={aberto} onFechar={onFechar} onSalvar={gravar} ocupado={salvar.isPending}>
      <Campo label="Nome do cliente (grupo)"><Input autoFocus value={f.nome} onChange={(e) => set('nome', e.target.value)} placeholder="Ex.: Águia" /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Contato"><Input value={f.contato_nome} onChange={(e) => set('contato_nome', e.target.value)} /></Campo>
        <Campo label="Telefone"><Input value={f.contato_telefone} onChange={(e) => set('contato_telefone', e.target.value)} /></Campo>
        <Campo label="E-mail do contato"><Input type="email" value={f.contato_email} onChange={(e) => set('contato_email', e.target.value)} /></Campo>
        <Campo label="Plano"><Input value={f.plano} onChange={(e) => set('plano', e.target.value)} /></Campo>
      </div>
      <Campo label="Status">
        <Select value={f.status} onChange={(e) => set('status', e.target.value)}>
          {Object.entries(STATUS_CLIENTE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Campo>
      <Campo label="Observações"><Textarea value={f.observacoes} onChange={(e) => set('observacoes', e.target.value)} /></Campo>
    </Janela>
  )
}

export function LojaForm({ clienteId, loja, aberto, onFechar }: { clienteId: string; loja?: Loja; aberto: boolean; onFechar: () => void }) {
  const salvar = useSalvar('lojas')
  const [f, setF] = useState({ nome: loja?.nome ?? '', cidade: loja?.cidade ?? '', status_implantacao: loja?.status_implantacao ?? 'nao_iniciada' })
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))
  async function gravar() {
    if (!f.nome.trim()) return toast.error('Informe o nome da loja.')
    const valores = { nome: f.nome.trim(), cidade: f.cidade.trim() || null, status_implantacao: f.status_implantacao }
    if (loja) await salvar.mutateAsync({ tipo: 'alterar', id: loja.id, valores })
    else await salvar.mutateAsync({ tipo: 'inserir', valores: { ...valores, cliente_id: clienteId } })
    onFechar()
  }
  return (
    <Janela titulo={loja ? 'Editar loja' : 'Nova loja'} aberto={aberto} onFechar={onFechar} onSalvar={gravar} ocupado={salvar.isPending}>
      <Campo label="Nome da loja"><Input autoFocus value={f.nome} onChange={(e) => set('nome', e.target.value)} placeholder="Ex.: Loja 1" /></Campo>
      <Campo label="Cidade"><Input value={f.cidade} onChange={(e) => set('cidade', e.target.value)} /></Campo>
      <Campo label="Status da implantação">
        <Select value={f.status_implantacao} onChange={(e) => set('status_implantacao', e.target.value)}>
          {Object.entries(STATUS_LOJA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Campo>
    </Janela>
  )
}

const COLUNAS_PADRAO: Record<string, { nome: string; cor: string; e_concluida?: boolean }[]> = {
  cronograma: [
    { nome: 'A fazer', cor: '#94A3B8' }, { nome: 'Em andamento', cor: '#F97316' },
    { nome: 'Aguardando cliente', cor: '#1E3A5F' }, { nome: 'Concluído', cor: '#16A34A', e_concluida: true },
  ],
  board: [{ nome: 'A fazer', cor: '#94A3B8' }, { nome: 'Fazendo', cor: '#F97316' }, { nome: 'Feito', cor: '#16A34A', e_concluida: true }],
}

export function ProjetoForm({ clienteId, lojaId, projeto, aberto, onFechar }: { clienteId: string; lojaId?: string; projeto?: Projeto; aberto: boolean; onFechar: () => void }) {
  const salvar = useSalvar('projetos')
  const salvarColunas = useSalvar('colunas', { mensagem: false })
  const { data: lojas } = useLojas(clienteId)
  const navegar = useNavigate()
  const [f, setF] = useState({
    nome: projeto?.nome ?? '', tipo: projeto?.tipo ?? 'cronograma',
    loja_id: projeto ? projeto.loja_id ?? '' : lojaId ?? '', data_inicio: projeto?.data_inicio ?? hojeISO(),
  })
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))
  async function gravar() {
    if (!f.nome.trim()) return toast.error('Informe o nome do projeto.')
    const valores = { nome: f.nome.trim(), tipo: f.tipo, loja_id: f.loja_id || null, data_inicio: f.data_inicio || null }
    if (projeto) {
      await salvar.mutateAsync({ tipo: 'alterar', id: projeto.id, valores })
      onFechar()
      return
    }
    const r = await salvar.mutateAsync({ tipo: 'inserir', valores: { ...valores, cliente_id: clienteId } })
    const id = r[0]?.id
    if (id) {
      await salvarColunas.mutateAsync({
        tipo: 'inserir',
        valores: COLUNAS_PADRAO[f.tipo].map((c, i) => ({ projeto_id: id, nome: c.nome, cor: c.cor, ordem: i, e_concluida: !!c.e_concluida })),
      })
      onFechar()
      navegar(`/projetos/${id}`)
    }
  }
  return (
    <Janela titulo={projeto ? 'Editar projeto' : 'Novo projeto em branco'} aberto={aberto} onFechar={onFechar} onSalvar={gravar} ocupado={salvar.isPending}>
      <Campo label="Nome"><Input autoFocus value={f.nome} onChange={(e) => set('nome', e.target.value)} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Tipo">
          <Select value={f.tipo} onChange={(e) => set('tipo', e.target.value)} disabled={!!projeto}>
            {Object.entries(TIPO_PROJETO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Campo>
        <Campo label="Data de início"><Input type="date" value={f.data_inicio} onChange={(e) => set('data_inicio', e.target.value)} /></Campo>
      </div>
      <Campo label="Loja">
        <Select value={f.loja_id} onChange={(e) => set('loja_id', e.target.value)}>
          <option value="">Cliente inteiro</option>
          {lojas?.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
        </Select>
      </Campo>
    </Janela>
  )
}
