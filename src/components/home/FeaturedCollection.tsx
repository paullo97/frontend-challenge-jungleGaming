import { ArrowDownUp, ChevronDown } from 'lucide-react'
import { Button } from '../ui/button'
import macaco1 from '../../img/macaco1.png'
import macaco2 from '../../img/macaco2.png'
import macaco3 from '../../img/macaco3.png'
import macaco4 from '../../img/macaco4.png'
import { FiltersSidebar } from './FiltersSidebar'
import { NFTCard, type NFTCardData } from './NFTCard'

const artworks: NFTCardData[] = [
  { name: 'Macaco Cósmico #01', artist: 'Luna Costa', price: '0,85', image: macaco1 },
  { name: 'Explorador Lunar #02', artist: 'Rafa Mello', price: '1,20', image: macaco2 },
  { name: 'Guardião Noturno #03', artist: 'Nina Sato', price: '0,64', image: macaco3 },
  { name: 'Frequência Solar #04', artist: 'Theo Luz', price: '1,45', image: macaco4 },
  { name: 'Macaco Cósmico #05', artist: 'Luna Costa', price: '0,72', image: macaco1 },
  { name: 'Explorador Lunar #06', artist: 'Bia Nunes', price: '0,95', image: macaco2 },
]
const categories = ['Todas', 'Arte 3D', 'Ilustração', 'Fotografia', 'Animação']

export function FeaturedCollection() {
  return (
    <section className="grid grid-cols-1 gap-7 border-t border-[var(--border-soft)] py-8 md:grid-cols-[190px_minmax(0,1fr)] md:gap-9 lg:grid-cols-[210px_minmax(0,1fr)]" id="explorar">
      <FiltersSidebar />
      <div className="min-w-0">
        <div className="flex items-end justify-between gap-3">
          <div><div className="font-mono text-[9px] font-bold tracking-[1.4px] text-[var(--accent)]">CURADORIA KURIO</div><h2 className="mb-1 mt-2 font-display text-xl font-bold tracking-tight">Obras em destaque</h2><p className="m-0 text-[10px] text-[var(--text-muted)]">Peças selecionadas para inspirar sua próxima coleção.</p></div>
          <Button variant="outline" className="h-8 shrink-0 gap-2 border-[var(--border)] bg-[var(--surface)] px-2.5 text-[9px] text-[var(--text-muted)]"><ArrowDownUp size={14} /> Mais recentes <ChevronDown size={13} /></Button>
        </div>
        <div className="my-4 flex gap-2 overflow-x-auto">
          {categories.map((category, index) => <Button key={category} variant={index === 0 ? 'default' : 'outline'} size="sm" className={`h-8 shrink-0 rounded text-[9px] ${index === 0 ? 'border-[var(--accent)] bg-[var(--accent)] text-[#26190f] hover:bg-[var(--accent-hover)]' : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--text-muted)]'}`}>{category}</Button>)}
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">{artworks.map((item, index) => <NFTCard item={item} index={index} key={item.name} />)}</div>
        <Button variant="outline" className="mx-auto mt-6 flex h-9 border-[var(--border)] bg-transparent text-[var(--text-muted)]">Carregar mais obras <ChevronDown size={15} /></Button>
      </div>
    </section>
  )
}
