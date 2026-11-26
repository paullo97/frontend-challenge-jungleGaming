import { Search, SlidersHorizontal } from 'lucide-react'
import { Checkbox } from '../ui/checkbox'
import { Input } from '../ui/input'
import { Button } from '../ui/button'

const categories = ['Todas as obras', 'Arte 3D', 'Ilustração', 'Fotografia', 'Animação']
const categoryCounts = ['248', '86', '64', '52', '46']

export function FiltersSidebar() {
  return (
    <aside className="border-b border-[var(--border-soft)] pb-5 md:border-b-0 md:border-r md:pb-0 md:pr-5">
      <div className="mb-4 flex items-center gap-2"><SlidersHorizontal size={15} /><b className="font-[Manrope] text-xs">Filtros</b><Button variant="link" size="xs" className="ml-auto text-[10px] text-[var(--accent)]">Limpar</Button></div>
      <label className="flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[var(--text-subtle)]"><Search size={15} /><Input aria-label="Buscar obras" className="h-full border-0 bg-transparent px-0 text-[10px] shadow-none focus-visible:ring-0" placeholder="Buscar obras..." /><kbd className="whitespace-nowrap rounded border border-[var(--border)] px-1 text-[8px]">⌘ K</kbd></label>
      <div className="border-b border-[var(--border-soft)] py-5">
        <h3 className="mb-3 font-display text-[10px] font-bold">Categorias</h3>
        {categories.map((category, index) => (
          <a className={`flex items-center justify-between rounded px-2 py-1.5 text-[10px] ${index === 0 ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)]'}`} href="#explorar" key={category}>
            <span>{category}</span><small className="text-[9px] text-[var(--text-subtle)]">{categoryCounts[index]}</small>
          </a>
        ))}
      </div>
      <div className="border-b border-[var(--border-soft)] py-5">
        <h3 className="mb-3 flex justify-between font-display text-[10px] font-bold">Faixa de preço <span className="font-sans font-normal text-[var(--text-subtle)]">ETH</span></h3>
        <div className="flex items-center gap-2 text-[var(--text-subtle)]"><Input aria-label="Preço mínimo" placeholder="Mín." className="h-8 min-w-0 bg-[var(--surface)] text-[9px]" /><span>—</span><Input aria-label="Preço máximo" placeholder="Máx." className="h-8 min-w-0 bg-[var(--surface)] text-[9px]" /></div>
        <div className="relative mx-1 mt-4 h-[3px] rounded bg-[#493830]"><span className="relative block h-full w-[68%] bg-[var(--accent)] before:absolute before:-left-0.5 before:-top-[3px] before:size-[9px] before:rounded-full before:bg-[var(--accent)] after:absolute after:-right-1 after:-top-[3px] after:size-[9px] after:rounded-full after:bg-[var(--accent)]" /></div>
      </div>
      <div className="py-5">
        <h3 className="mb-3 font-display text-[10px] font-bold">Status</h3>
        <label className="my-2 flex items-center gap-2 text-[9px] text-[var(--text-muted)]"><Checkbox defaultChecked /> Disponível para compra</label>
        <label className="my-2 flex items-center gap-2 text-[9px] text-[var(--text-muted)]"><Checkbox /> Em leilão</label>
      </div>
    </aside>
  )
}
