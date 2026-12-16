import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Cabecalho, Carregando, Pagina } from '@/components/Comuns'
import { EtiquetaChip } from '@/components/TarefaPainel'
import { useEtiquetas, useFeriados, useSalvar } from '@/hooks/useDados'
import { formatarData, hojeISO } from '@/lib/datas'

export default function Configuracoes() {
  return (
    <Pagina className="max-w-5xl">
      <Cabecalho titulo="Configurações" subtitulo="Feriados (para o cálculo de dias úteis) e etiquetas" />
      <div className="grid gap-4 md:grid-cols-2">
        <Feriados />
        <Etiquetas />
      </div>
    </Pagina>
  )
}

function Feriados() {
  const { data: feriados, isLoading } = useFeriados()
  const salvar = useSalvar('feriados')
  const [data, setData] = useState('')
  const [nome, setNome] = useState('')
  const [mostrarPassados, setMostrarPassados] = useState(false)
  const hoje = hojeISO()
  const lista = (feriados ?? []).filter((f) => mostrarPassados || f.data >= hoje)

  return (
    <Card>
      <CardHeader><CardTitle>Feriados</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!data || !nome.trim()) return toast.error('Informe a data e o nome.')
            await salvar.mutateAsync({ tipo: 'inserir', valores: { data, nome: nome.trim() } })
            setData(''); setNome('')
          }}
        >
          <Input type="date" value={data} onChange={(e) => setData(e.target.value)} className="w-40" />
          <Input placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
          <Button size="icon" className="h-9 w-9 shrink-0"><Plus /></Button>
        </form>
        <p className="text-xs text-muted-foreground">Mudanças valem para os próximos modelos aplicados; projetos já criados não mudam de data.</p>
        {isLoading ? <Carregando /> : (
          <ul className="divide-y rounded-md border">
            {lista.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-3 py-1.5 text-sm">
                <span className="w-24 text-muted-foreground">{formatarData(f.data)}</span>
                <span className="flex-1 text-marinho">{f.nome}</span>
                <Button variant="ghost" size="icon" onClick={() => salvar.mutate({ tipo: 'apagar', id: f.id })}><Trash2 className="text-destructive" /></Button>
              </li>
            ))}
            {lista.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">Nenhum feriado.</li>}
          </ul>
        )}
        <button className="text-xs text-primary hover:underline" onClick={() => setMostrarPassados((v) => !v)}>
          {mostrarPassados ? 'Esconder feriados passados' : 'Mostrar feriados passados'}
        </button>
      </CardContent>
    </Card>
  )
}

function Etiquetas() {
  const { data: etiquetas, isLoading } = useEtiquetas()
  const salvar = useSalvar('etiquetas')
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState('#F97316')
  return (
    <Card>
      <CardHeader><CardTitle>Etiquetas</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!nome.trim()) return
            await salvar.mutateAsync({ tipo: 'inserir', valores: { nome: nome.trim(), cor } })
            setNome('')
          }}
        >
          <input type="color" value={cor} onChange={(e) => setCor(e.target.value)} className="h-9 w-10 shrink-0 cursor-pointer rounded border" />
          <Input placeholder="Nome da etiqueta" value={nome} onChange={(e) => setNome(e.target.value)} />
          <Button size="icon" className="h-9 w-9 shrink-0"><Plus /></Button>
        </form>
        {isLoading ? <Carregando /> : (
          <ul className="divide-y rounded-md border">
            {etiquetas?.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-3 py-1.5">
                <input
                  type="color"
                  defaultValue={e.cor ?? '#1E2A4A'}
                  onBlur={(ev) => ev.target.value !== e.cor && salvar.mutate({ tipo: 'alterar', id: e.id, valores: { cor: ev.target.value } })}
                  className="h-7 w-7 cursor-pointer rounded border"
                />
                <span className="flex-1"><EtiquetaChip nome={e.nome} cor={e.cor} /></span>
                <Button variant="ghost" size="icon" onClick={() => salvar.mutate({ tipo: 'apagar', id: e.id })}><Trash2 className="text-destructive" /></Button>
              </li>
            ))}
            {!etiquetas?.length && <li className="px-3 py-3 text-sm text-muted-foreground">Nenhuma etiqueta.</li>}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
