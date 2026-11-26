import { useEffect, useMemo, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Minus, Plus, Trash2 } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { NFTCard } from '../components/home/NFTCard'
import { useAuthSession } from '../features/auth/auth.queries'
import { nfts } from '../features/catalog/catalog.data'
import { couponStorageKey, readCart, writeCart, type CartLine } from '../features/cart/cart.storage'

const fee = 0.016

export function CartPage() {
  const { data: session } = useAuthSession()
  const navigate = useNavigate()
  const userId = session?.user.id ?? ''
  const [cart, setCart] = useState<CartLine[]>([])
  const [coupon, setCoupon] = useState('')
  const [couponApplied, setCouponApplied] = useState(false)
  const [couponMessage, setCouponMessage] = useState('')

  useEffect(() => {
    if (!userId) return
    const sync = () => setCart(readCart(userId))
    sync()
    setCoupon(localStorage.getItem(couponStorageKey(userId)) ?? '')
    setCouponApplied(localStorage.getItem(couponStorageKey(userId)) === 'KURIO10')
    window.addEventListener('kurio:cart-updated', sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener('kurio:cart-updated', sync); window.removeEventListener('storage', sync) }
  }, [userId])

  const cartItems = useMemo(() => cart.map((line) => ({ line, nft: nfts.find((item) => item.id === line.nftId) })).filter((item): item is { line: CartLine; nft: (typeof nfts)[number] } => Boolean(item.nft)), [cart])
  const subtotal = cartItems.reduce((sum, { line, nft }) => sum + Number(nft.price) * Math.min(line.quantity, nft.available), 0)
  const discount = couponApplied ? subtotal * 0.1 : 0
  const total = subtotal - discount + (cartItems.length ? fee : 0)

  function updateQuantity(nftId: string, quantity: number) {
    const nft = nfts.find((item) => item.id === nftId)
    const next = cart.map((line) => line.nftId === nftId ? { ...line, quantity: Math.max(1, Math.min(quantity, nft?.available ?? 1)) } : line)
    setCart(next)
    if (userId) writeCart(userId, next)
  }

  function removeItem(nftId: string) {
    const next = cart.filter((line) => line.nftId !== nftId)
    setCart(next)
    if (userId) writeCart(userId, next)
  }

  function applyCoupon(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const valid = coupon.trim().toUpperCase() === 'KURIO10'
    setCouponApplied(valid)
    setCouponMessage(valid ? 'Cupom KURIO10 aplicado: 10% de desconto.' : 'Cupom não reconhecido.')
    if (userId) localStorage.setItem(couponStorageKey(userId), valid ? 'KURIO10' : '')
  }

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-[1440px] px-[6.4%] py-8 max-sm:px-[14px] max-sm:pb-24 max-sm:pt-3">
      <div className="mb-6 hidden items-center gap-2 text-[10px] text-[var(--text-muted)] sm:flex"><Link to="/" className="hover:text-[var(--accent)]">Início</Link><span>/</span><Link to="/" hash="explorar" className="hover:text-[var(--accent)]">Mercado</Link><span>/</span><span className="text-[var(--text)]">Carrinho</span></div>
      <div className="mb-4 flex items-center gap-3 sm:hidden"><Link to="/" hash="explorar" aria-label="Voltar ao mercado" className="grid size-8 place-items-center rounded-full bg-[var(--surface)]"><ArrowLeft size={15} /></Link><h1 className="m-0 flex-1 font-mono text-[11px]">Carrinho de NFTs</h1><span className="text-[8px] text-[var(--text-muted)]">{cartItems.reduce((sum, item) => sum + item.line.quantity, 0)} itens</span></div>
      <div className="mb-5 hidden items-end justify-between sm:flex"><div><p className="mb-1 text-[9px] font-bold tracking-widest text-[var(--accent)]">SUA SELEÇÃO</p><h1 className="font-display text-xl font-bold">Carrinho de NFTs</h1></div><span className="text-[10px] text-[var(--text-muted)]">{cartItems.reduce((sum, item) => sum + item.line.quantity, 0)} itens</span></div>
      {cartItems.length ? <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
        <section className="min-w-0" aria-label="Itens no carrinho">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_85px_110px_95px_32px] gap-3 border-b border-[var(--border-soft)] px-3 pb-2 text-[9px] text-[var(--text-muted)] sm:grid"><span>NFTs</span><span>Preço</span><span>Edições</span><span>Total</span><span /></div>
          <ul className="space-y-2">{cartItems.map(({ line, nft }) => <li key={line.nftId} className="grid grid-cols-1 items-center gap-3 rounded-sm border border-[var(--border-soft)] bg-[var(--surface)] p-3 sm:grid-cols-[minmax(0,1.4fr)_85px_110px_95px_32px] max-sm:grid-cols-[44px_minmax(0,1fr)_auto] max-sm:gap-x-2 max-sm:gap-y-1 max-sm:rounded-lg max-sm:p-2"><div className="flex min-w-0 items-center gap-3"><img src={nft.image} alt="" className="size-12 shrink-0 rounded-sm object-cover max-sm:size-11 max-sm:rounded-md" /><div className="min-w-0"><Link to="/nft/$nftId" params={{ nftId: nft.id }} className="block truncate text-[10px] font-semibold hover:text-[var(--accent)]">{nft.name}</Link><small className="block text-[8px] text-[var(--text-subtle)]">ID do token: #{nft.tokenId}</small></div></div><div className="text-[10px] text-[var(--accent)] sm:text-[9px] max-sm:col-start-2 max-sm:row-start-2">{nft.price.replace('.', ',')} ETH</div><div className="flex items-center gap-1.5 max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1"><Button type="button" variant="outline" size="icon-xs" aria-label={`Diminuir quantidade de ${nft.name}`} disabled={line.quantity <= 1} onClick={() => updateQuantity(nft.id, line.quantity - 1)} className="size-6 border-[var(--border)]"><Minus size={11} /></Button><span className="min-w-4 text-center text-[9px]">{line.quantity}</span><Button type="button" variant="outline" size="icon-xs" aria-label={`Aumentar quantidade de ${nft.name}`} disabled={line.quantity >= nft.available} onClick={() => updateQuantity(nft.id, line.quantity + 1)} className="size-6 border-[var(--border)]"><Plus size={11} /></Button><small className="ml-1 text-[8px] text-[var(--text-subtle)]">/ {nft.available}</small></div><strong className="text-[10px] text-[var(--accent)] max-sm:hidden">{(Number(nft.price) * line.quantity).toFixed(2).replace('.', ',')} ETH</strong><Button type="button" variant="ghost" size="icon-xs" aria-label={`Remover ${nft.name}`} onClick={() => removeItem(nft.id)} className="text-[var(--text-subtle)] hover:text-[#ff9b8f]"><Trash2 size={13} /></Button></li>)}</ul>
        </section>
        <aside className="rounded-sm bg-[var(--surface)] p-4"><h2 className="mb-4 font-display text-xs font-bold">Resumo do carrinho</h2><form onSubmit={applyCoupon} className="mb-4"><label htmlFor="coupon" className="mb-1.5 block text-[9px] text-[var(--text-muted)]">Código promocional</label><div className="flex gap-1"><Input id="coupon" value={coupon} onChange={(event) => setCoupon(event.currentTarget.value)} placeholder="Digite o código" className="h-8 min-w-0 bg-[#160e0b] text-[9px]" /><Button type="submit" className="h-8 bg-[var(--accent)] px-2 text-[9px] text-[#21150d]">Aplicar</Button></div>{couponMessage && <p role="status" className={`mt-1 text-[8px] ${couponApplied ? 'text-[var(--success)]' : 'text-[#ff9b8f]'}`}>{couponMessage}</p>}</form><dl className="space-y-2 border-t border-[var(--border-soft)] pt-3 text-[9px]"><div className="flex justify-between"><dt className="text-[var(--text-muted)]">Subtotal</dt><dd>{subtotal.toFixed(2).replace('.', ',')} ETH</dd></div><div className="flex justify-between"><dt className="text-[var(--text-muted)]">Desconto</dt><dd className="text-[var(--success)]">− {discount.toFixed(2).replace('.', ',')} ETH</dd></div><div className="flex justify-between"><dt className="text-[var(--text-muted)]">Taxa de rede</dt><dd>{fee.toFixed(3).replace('.', ',')} ETH</dd></div><div className="flex justify-between border-t border-[var(--border-soft)] pt-3 text-[11px] font-bold"><dt>Total</dt><dd className="text-[var(--accent)]">{total.toFixed(2).replace('.', ',')} ETH</dd></div></dl><Button type="button" onClick={() => void navigate({ to: '/checkout' })} className="mt-4 h-9 w-full bg-[var(--accent)] text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)] max-sm:fixed max-sm:bottom-3 max-sm:left-3 max-sm:right-3 max-sm:z-40 max-sm:mt-0 max-sm:h-10 max-sm:w-auto max-sm:rounded-full">Conectar e finalizar <ArrowRight size={14} /></Button><Button asChild variant="link" className="mt-1 w-full text-[9px] text-[var(--text-muted)]"><Link to="/" hash="explorar">Continuar explorando</Link></Button></aside>
      </div> : <div className="grid min-h-56 place-items-center rounded-sm border border-dashed border-[var(--border)] p-8 text-center"><div><h2 className="font-display text-base font-bold">Seu carrinho está vazio</h2><p className="mb-4 mt-2 text-[10px] text-[var(--text-muted)]">Explore o mercado e adicione obras à sua seleção.</p><Button asChild className="bg-[var(--accent)] text-[#21150d]"><Link to="/" hash="explorar">Explorar NFTs</Link></Button></div></div>}
      <section className="mt-12 border-t border-[var(--border-soft)] pt-5"><div className="mb-4 flex items-end justify-between"><div><p className="mb-1 text-[9px] font-bold tracking-widest text-[var(--accent)]">CURADORIA KURIO</p><h2 className="font-display text-base font-bold">Colecionadores também viram</h2></div><div className="flex gap-2 text-[var(--accent)]" aria-hidden="true">‹ · ›</div></div><div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">{nfts.filter((nft) => !cart.some((line) => line.nftId === nft.id)).slice(0, 5).map((nft, index) => <NFTCard key={nft.id} item={nft} index={index} />)}</div></section>
    </main>
  )
}
