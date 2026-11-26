import { useEffect, useState, type SubmitEvent } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { Checkbox } from '../ui/checkbox'
import { Input } from '../ui/input'
import { Button } from '../ui/button'
import type { CatalogParams } from '../../features/catalog/catalog.types'

const categories = ['Todas', 'Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Colecionáveis', 'Generativa', 'Jogos', 'Assinaturas']
const counts = [248, 52, 31, 65, 39, 23, 17, 19, 13]

interface FiltersSidebarProps {
  filters: CatalogParams
  onChange: (filters: Partial<CatalogParams>) => void
}

export function FiltersSidebar({ filters, onChange }: FiltersSidebarProps) {
  const [min, setMin] = useState(filters.min ?? '')
  const [max, setMax] = useState(filters.max ?? '')
  const [term, setTerm] = useState(filters.q ?? '')

  useEffect(() => {
    setTerm(filters.q ?? '')
    setMin(filters.min ?? '')
    setMax(filters.max ?? '')
  }, [filters.q, filters.min, filters.max])

  function submitSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onChange({ q: term || undefined })
  }

  return (
    <aside className="border-b border-[var(--border-soft)] pb-5 md:border-b-0 md:border-r md:pb-0 md:pr-5">
      <div className="mb-4 flex items-center gap-2"><SlidersHorizontal size={15} /><b className="font-display text-xs">Filtros</b><Button type="button" variant="link" size="xs" className="ml-auto text-[10px] text-[var(--accent)]" onClick={() => { setMin(''); setMax(''); setTerm(''); onChange({ q: undefined, category: 'Todas', min: undefined, max: undefined, available: undefined, auction: undefined }) }}>Limpar</Button></div>
      <form onSubmit={submitSearch} className="flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[var(--text-subtle)]"><Search size={15} /><Input aria-label="Buscar obras" value={term} onChange={(event) => setTerm(event.currentTarget.value)} className="h-full border-0 bg-transparent px-0 text-[10px] shadow-none focus-visible:ring-0" placeholder="Buscar obras..." /><Button variant="ghost" size="xs" className="sr-only" type="submit">Buscar</Button><kbd className="whitespace-nowrap rounded border border-[var(--border)] px-1 text-[8px]">↵</kbd></form>
      <div className="border-b border-[var(--border-soft)] py-5">
        <h3 className="mb-3 font-display text-[10px] font-bold">Categorias</h3>
        {categories.map((category, index) => (
          <Button type="button" variant="ghost" size="xs" aria-pressed={(filters.category ?? 'Todas') === category} onClick={() => onChange({ category })} className={`flex h-auto min-h-0 w-full items-center justify-between rounded px-2 py-1.5 text-left text-[10px] ${(filters.category ?? 'Todas') === category ? 'bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent-soft)]' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-hover)]'}`} key={category}>
            <span>{category}</span><small className="text-[9px] text-[var(--text-subtle)]">{counts[index]}</small>
          </Button>
        ))}
      </div>
      <form className="border-b border-[var(--border-soft)] py-5" onSubmit={(event) => { event.preventDefault(); onChange({ min: min || undefined, max: max || undefined }) }}>
        <h3 className="mb-3 flex justify-between font-display text-[10px] font-bold">Faixa de preço <span className="font-sans font-normal text-[var(--text-subtle)]">ETH</span></h3>
        <div className="flex items-center gap-2 text-[var(--text-subtle)]"><Input aria-label="Preço mínimo" type="number" min="0" step="0.01" value={min} onChange={(event) => setMin(event.currentTarget.value)} placeholder="Mín." className="h-8 min-w-0 bg-[var(--surface)] text-[9px]" /><span>—</span><Input aria-label="Preço máximo" type="number" min="0" step="0.01" value={max} onChange={(event) => setMax(event.currentTarget.value)} placeholder="Máx." className="h-8 min-w-0 bg-[var(--surface)] text-[9px]" /></div>
        <Button type="submit" size="xs" className="mt-2 h-7 bg-[var(--accent)] text-[9px] text-[#21150d]">Aplicar</Button>
      </form>
      <div className="py-5">
        <h3 className="mb-3 font-display text-[10px] font-bold">Rede e status</h3>
        <label className="my-2 flex items-center gap-2 text-[9px] text-[var(--text-muted)]"><Checkbox checked={filters.available ?? false} onCheckedChange={(checked) => onChange({ available: checked ? true : undefined })} /> Disponível para compra</label>
        <label className="my-2 flex items-center gap-2 text-[9px] text-[var(--text-muted)]"><Checkbox checked={filters.auction ?? false} onCheckedChange={(checked) => onChange({ auction: checked ? true : undefined })} /> Em leilão</label>
      </div>
    </aside>
  )
}
