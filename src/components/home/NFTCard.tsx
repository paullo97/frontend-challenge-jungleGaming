import { ArrowRight } from 'lucide-react'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

export interface NFTCardData {
  name: string
  artist: string
  price: string
  image: string
}

interface NFTCardProps {
  item: NFTCardData
  index: number
}

export function NFTCard({ item, index }: NFTCardProps) {
  const initials = ['LC', 'RM', 'NS'][index % 3]

  return (
    <Card className="group min-w-0 gap-0 overflow-hidden rounded-lg border-[var(--border-soft)] bg-[var(--surface)] p-1.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#68482f]">
      <div className="relative h-[137px] overflow-hidden rounded bg-[var(--surface-raised)]">
        <img className="size-full object-cover" src={item.image} alt={item.name} />
        <Button variant="ghost" size="icon-xs" className="absolute right-1.5 top-1.5 rounded-full bg-[#17110fbf] text-lg text-[var(--text)] hover:bg-[#17110f]" aria-label={`Adicionar ${item.name} aos favoritos`}>♡</Button>
        {index === 0 && <Badge className="absolute left-1.5 top-1.5 rounded bg-[var(--accent)] px-1.5 py-1 text-[7px] font-extrabold tracking-wide text-[#21150d]">EM ALTA</Badge>}
      </div>
      <div className="my-2.5 flex items-center gap-1.5">
        <span className={`grid size-[23px] shrink-0 place-items-center rounded-full text-[7px] font-bold ${index % 3 === 1 ? 'bg-[#495d61] text-[#d4e5df]' : index % 3 === 2 ? 'bg-[#6a5278] text-[#ede0f3]' : 'bg-[#704b37] text-[#f6d7b6]'}`}>{initials}</span>
        <span className="min-w-0 text-[9px] text-[#e9dfd7]">{item.artist}<small className="mt-0.5 block text-[8px] text-[var(--text-subtle)]">Artista verificado</small></span>
        <span className="ml-auto grid size-[13px] place-items-center rounded-full bg-[#375a4b] text-[8px] text-[#91d3b2]" aria-label="Artista verificado">✓</span>
      </div>
      <h3 className="mb-3 truncate font-display text-[10px] font-semibold">{item.name}</h3>
      <div className="flex items-center justify-between border-t border-[var(--border-soft)] pt-2">
        <span className="flex flex-col gap-0.5"><small className="text-[8px] text-[var(--text-subtle)]">Preço atual</small><b className="text-[10px] text-[var(--accent)]">{item.price} ETH</b></span>
        <Button variant="outline" size="icon-xs" className="rounded bg-[var(--surface-raised)] text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[#21150d]" aria-label={`Ver ${item.name}`}><ArrowRight /></Button>
      </div>
    </Card>
  )
}
