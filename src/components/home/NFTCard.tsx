import { Heart, MoveUpRight } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { useAuthSession } from '../../features/auth/auth.queries'
import type { NFTItem } from '../../features/catalog/catalog.types'

interface NFTCardProps {
  item: NFTItem
  index: number
}

export function NFTCard({ item, index }: NFTCardProps) {
  const { data: session } = useAuthSession()
  const navigate = useNavigate()
  const key = session ? `kurio.favorites.${session.user.id}` : 'kurio.favorites.guest'
  const [isFavorite, setIsFavorite] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? '[]').includes(item.id) } catch { return false }
  })

  useEffect(() => {
    try { setIsFavorite(JSON.parse(localStorage.getItem(key) ?? '[]').includes(item.id)) } catch { setIsFavorite(false) }
  }, [key, item.id])

  function toggleFavorite() {
    if (!session) {
      void navigate({ to: '/', search: { auth: 'login', returnNftId: item.id } })
      return
    }
    const favorites: string[] = JSON.parse(localStorage.getItem(key) ?? '[]')
    const next = isFavorite ? favorites.filter((id) => id !== item.id) : [...new Set([...favorites, item.id])]
    localStorage.setItem(key, JSON.stringify(next))
    setIsFavorite(!isFavorite)
  }

  return (
    <Card className="group min-w-0 gap-0 overflow-hidden rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-1.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#68482f]">
      <div className="relative aspect-square overflow-hidden rounded bg-[var(--surface-raised)]">
        <Link to="/nft/$nftId" params={{ nftId: item.id }} aria-label={`Ver detalhes de ${item.name}`} className="block size-full">
          <img className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" src={item.image} alt={item.name} loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : undefined} />
        </Link>
        <Button type="button" variant="ghost" size="icon-xs" onClick={toggleFavorite} className={`absolute right-1.5 top-1.5 rounded-full bg-[#17110fbf] ${isFavorite ? 'text-[var(--accent)]' : 'text-[var(--text)]'}`} aria-label={isFavorite ? `Remover ${item.name} dos favoritos` : `Adicionar ${item.name} aos favoritos`}><Heart fill={isFavorite ? 'currentColor' : 'none'} /></Button>
        {index === 0 && <Badge className="absolute left-1.5 top-1.5 rounded bg-[var(--accent)] px-1.5 py-1 text-[7px] font-extrabold tracking-wide text-[#21150d]">EM ALTA</Badge>}
        {item.auction && <Badge className="absolute bottom-1.5 left-1.5 rounded border border-[var(--accent)] bg-[#17110fcf] text-[7px] text-[var(--accent)]">LEILÃO</Badge>}
      </div>
      <div className="my-2.5 flex items-center gap-1.5">
        <span className={`grid size-[23px] shrink-0 place-items-center rounded-full text-[7px] font-bold ${index % 3 === 1 ? 'bg-[#495d61] text-[#d4e5df]' : index % 3 === 2 ? 'bg-[#6a5278] text-[#ede0f3]' : 'bg-[#704b37] text-[#f6d7b6]'}`}>{item.artist.split(' ').map((part) => part[0]).join('')}</span>
        <span className="min-w-0 truncate text-[9px] text-[#e9dfd7]">{item.artist}<small className="mt-0.5 block text-[8px] text-[var(--text-subtle)]">Criador verificado</small></span>
        <span className="ml-auto grid size-[13px] place-items-center rounded-full bg-[#375a4b] text-[8px] text-[#91d3b2]" aria-label="Artista verificado">✓</span>
      </div>
      <Link to="/nft/$nftId" params={{ nftId: item.id }} className="mb-3 truncate font-display text-[10px] font-semibold hover:text-[var(--accent)]">{item.name}</Link>
      <div className="flex items-center justify-between border-t border-[var(--border-soft)] pt-2">
        <span className="flex flex-col gap-0.5"><small className="text-[8px] text-[var(--text-subtle)]">Preço atual</small><b className="text-[10px] text-[var(--accent)]">{item.price.replace('.', ',')} ETH</b></span>
        <Button asChild variant="outline" size="icon-xs" className="rounded bg-[var(--surface-raised)] text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[#21150d]" aria-label={`Ver ${item.name}`}><Link to="/nft/$nftId" params={{ nftId: item.id }}><MoveUpRight /></Link></Button>
      </div>
    </Card>
  )
}
