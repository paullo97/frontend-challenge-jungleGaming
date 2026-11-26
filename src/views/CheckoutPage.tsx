import { useEffect, useMemo, useRef, useState, type ReactNode, type SubmitEvent } from 'react'
import axios from 'axios'
import { Link, useNavigate } from '@tanstack/react-router'
import { AlertTriangle, ArrowLeft, Check, ChevronRight, CreditCard, Wallet } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card } from '../components/ui/card'
import { useAuthSession } from '../features/auth/auth.queries'
import type { ApiErrorBody } from '../features/auth/auth.types'
import { nfts } from '../features/catalog/catalog.data'
import { useWallets, useProfile, useUpdateProfile } from '../features/profile/profile.queries'
import { couponStorageKey, ordersStorageKey, orderIdempotencyKey, pendingOrderStorageKey, readCart, readOrders, writeCart, type MockOrder } from '../features/cart/cart.storage'
import { createOrder, getQuote } from '../features/cart/cart.api'
import type { CartQuote } from '../features/cart/cart.types'
import { useCartQuote } from '../features/cart/cart.queries'
import { formatETH, multiplyETH } from '../features/cart/eth'

const inputClass = 'h-8 rounded-sm border-[var(--border)] bg-[#160e0b] text-[9px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus-visible:ring-[var(--accent)]'

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1 text-[9px] text-[var(--text-muted)]"><span>{label}</span>{children}</label>
}

export function CheckoutPage() {
  const { data: session } = useAuthSession()
  const userId = session?.user.id ?? ''
  const navigate = useNavigate()
  const profileQuery = useProfile(userId)
  const walletsQuery = useWallets(userId)
  const updateProfile = useUpdateProfile(userId)
  const [cart, setCart] = useState(() => userId ? readCart(userId) : [])
  const [walletId, setWalletId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('MetaMask')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const pendingOrderId = useRef<string | null>(null)

  useEffect(() => {
    if (!userId) return
    const sync = () => setCart(readCart(userId))
    sync()
    window.addEventListener('kurio:cart-updated', sync)
    return () => window.removeEventListener('kurio:cart-updated', sync)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let active = true
    const onOrderUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string; status?: string }>).detail
      if (!detail?.id || (detail.status !== 'confirmed' && detail.status !== 'rejected')) return
      void import('../features/cart/cart.api').then(({ getOrder }) => getOrder(detail.id!)).then((current) => {
        if (!active || current.userId && current.userId !== userId) return
        const saved = readOrders(userId)
        localStorage.setItem(ordersStorageKey(userId), JSON.stringify([current, ...saved.filter((item) => item.id !== current.id)]))
        if (current.status === 'rejected') {
          localStorage.removeItem(pendingOrderStorageKey(userId))
          setError('Pagamento recusado pela carteira simulada. Seus itens continuam no carrinho.')
          return
        }
        const purchased = new Map(current.items.map((item) => [item.nftId, item.quantity]))
        writeCart(userId, readCart(userId).flatMap((line) => { const quantity = line.quantity - (purchased.get(line.nftId) ?? 0); return quantity > 0 ? [{ ...line, quantity }] : [] }))
        localStorage.removeItem(couponStorageKey(userId))
        localStorage.removeItem(pendingOrderStorageKey(userId))
        localStorage.removeItem(orderIdempotencyKey(userId))
        void navigate({ to: '/order-confirmation', search: { orderId: current.id } })
      }).catch(() => undefined)
    }
    window.addEventListener('kurio:order-updated', onOrderUpdated)
    return () => { active = false; window.removeEventListener('kurio:order-updated', onOrderUpdated) }
  }, [navigate, userId])

  const wallets = useMemo(() => walletsQuery.data ?? [], [walletsQuery.data])
  useEffect(() => {
    if (!walletId && wallets.length) setWalletId(wallets.find((wallet) => wallet.isPrimary)?.id ?? wallets[0].id)
  }, [walletId, wallets])
  const selectedWallet = wallets.find((wallet) => wallet.id === walletId)
  const profile = profileQuery.data
  const missingProfileFields = profile ? [
    !profile.displayName && 'nome de exibição',
    !profile.username && 'nome de usuário',
    !profile.email && 'e-mail',
    !profile.ensName && 'nome ENS',
    !profile.walletAlias && 'apelido da carteira',
  ].filter(Boolean) : ['dados do perfil']
  const profileComplete = missingProfileFields.length === 0
  const items = useMemo(() => cart.map((line) => ({ line, nft: nfts.find((nft) => nft.id === line.nftId) })).filter((row): row is { line: (typeof cart)[number]; nft: (typeof nfts)[number] } => Boolean(row.nft)), [cart])
  const coupon = localStorage.getItem(couponStorageKey(userId))
  const quoteQuery = useCartQuote(cart, coupon || undefined)

  async function confirmOrder(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || !profileComplete || !selectedWallet || items.length === 0) return
    setError('')
    setIsSubmitting(true)
    const values = new FormData(event.currentTarget)
    try {
      await updateProfile.mutateAsync({
        displayName: String(values.get('displayName') ?? ''),
        username: String(values.get('username') ?? ''),
        email: String(values.get('email') ?? ''),
        ensName: String(values.get('ensName') ?? ''),
        walletAlias: String(values.get('walletAlias') ?? ''),
        avatarUrl: profile.avatarUrl,
      })
      const pendingKey = pendingOrderStorageKey(userId)
      const pending = JSON.parse(localStorage.getItem(pendingKey) ?? 'null') as { order: MockOrder; idempotencyKey: string } | null
      let order: MockOrder
      let idempotencyKey: string
      if (pending) {
        order = pending.order
        idempotencyKey = pending.idempotencyKey
      } else {
        const quote: CartQuote = await getQuote(cart, coupon ?? undefined)
        const lines = quote.items.map((item) => ({ ...item, available: item.available, version: item.version }))
        const id = `KUR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
        order = {
          id, createdAt: new Date().toISOString(), quoteId: quote.id, couponCode: quote.couponCode,
          items: lines, subtotal: quote.subtotal, discount: quote.discount, networkFee: quote.networkFee, total: quote.total,
          walletName: selectedWallet.name, network: selectedWallet.network, paymentMethod, status: 'pending', version: 1,
        }
        idempotencyKey = crypto.randomUUID()
        localStorage.setItem(pendingKey, JSON.stringify({ order, idempotencyKey }))
      }
      pendingOrderId.current = order.id
      localStorage.setItem(ordersStorageKey(userId), JSON.stringify([order, ...readOrders(userId).filter((saved) => saved.id !== order.id)]))
      window.dispatchEvent(new CustomEvent('kurio:order-created', { detail: order }))
      const confirmedOrder = await createOrder(order, idempotencyKey)
      localStorage.setItem(ordersStorageKey(userId), JSON.stringify([confirmedOrder, ...readOrders(userId).filter((saved) => saved.id !== order.id)]))
      if (confirmedOrder.status === 'pending') {
        setError('Seu pedido está pendente. Aguardando a confirmação da carteira…')
        return
      }
      if (confirmedOrder.status === 'rejected') {
        localStorage.removeItem(pendingOrderStorageKey(userId))
        setError('Pagamento recusado pela carteira simulada. Seus itens continuam no carrinho.')
        return
      }
      const purchased = new Map(confirmedOrder.items.map((item) => [item.nftId, item.quantity]))
      const remaining = readCart(userId).flatMap((line) => {
        const quantity = line.quantity - (purchased.get(line.nftId) ?? 0)
        return quantity > 0 ? [{ ...line, quantity }] : []
      })
      writeCart(userId, remaining)
      localStorage.removeItem(couponStorageKey(userId))
      localStorage.removeItem(pendingKey)
      localStorage.removeItem(orderIdempotencyKey(userId))
      pendingOrderId.current = null
      window.dispatchEvent(new CustomEvent('kurio:order-created', { detail: confirmedOrder }))
      void navigate({ to: '/order-confirmation', search: { orderId: confirmedOrder.id } })
    } catch (submitError) {
      const message = axios.isAxiosError<ApiErrorBody>(submitError) ? submitError.response?.data?.error?.message : undefined
      const code = axios.isAxiosError<ApiErrorBody>(submitError) ? submitError.response?.data?.error?.code : undefined
      if (code === 'PAYMENT_DECLINED') {
        localStorage.removeItem(pendingOrderStorageKey(userId))
        pendingOrderId.current = null
      }
      setError(message ?? 'Não foi possível concluir a compra. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-[1440px] px-[6.4%] py-7 max-sm:px-[14px] max-sm:pb-24 max-sm:pt-3">
      <div className="mb-5 hidden items-center gap-2 text-[10px] text-[var(--text-muted)] sm:flex"><Link to="/">Início</Link><ChevronRight size={12} /><Link to="/" hash="explorar">Mercado</Link><ChevronRight size={12} /><span>Carrinho</span><ChevronRight size={12} /><span className="text-[var(--text)]">Pagamento</span></div>
      <div className="mb-4 flex items-center gap-3 sm:hidden"><Link to="/cart" aria-label="Voltar ao carrinho" className="grid size-8 place-items-center rounded-full bg-[var(--surface)]"><ArrowLeft size={15} /></Link><h1 className="m-0 flex-1 font-mono text-[11px]">Pagamento com carteira</h1><span className="text-[8px] text-[var(--accent)]">Trocar carteira</span></div>
      <h1 className="mb-5 hidden font-display text-base font-bold sm:block">Pagamento</h1>
      {items.length === 0 ? <Card className="items-center rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-8 text-center"><p className="font-display text-sm font-bold">Seu carrinho está vazio</p><Button asChild className="mt-3 bg-[var(--accent)] text-[#21150d]"><Link to="/" hash="explorar">Voltar ao mercado</Link></Button></Card> : <form onSubmit={confirmOrder} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
        <section className="space-y-5 max-sm:space-y-3">
          {profileQuery.isPending || walletsQuery.isPending ? <div className="h-52 animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" /> : <>
            {!profileComplete && <div className="flex gap-3 rounded-sm border border-[#a96f2c] bg-[var(--accent-soft)] p-3 text-[10px] leading-4"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" /><div><p className="mb-1 font-bold text-[var(--text)]">Complete seu perfil antes de pagar</p><p className="mb-2 text-[var(--text-muted)]">Faltam: {missingProfileFields.join(', ')}.</p><Button asChild variant="link" className="h-auto p-0 text-[10px] text-[var(--accent)]"><Link to="/profile">Completar dados do perfil <ChevronRight size={12} /></Link></Button></div></div>}
            {profileComplete && wallets.length === 0 && <div className="flex gap-3 rounded-sm border border-[#a96f2c] bg-[var(--accent-soft)] p-3 text-[10px] leading-4"><Wallet size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" /><div><p className="mb-1 font-bold text-[var(--text)]">Cadastre uma carteira para continuar</p><p className="mb-2 text-[var(--text-muted)]">A compra será vinculada à carteira cadastrada no seu perfil.</p><Button asChild variant="link" className="h-auto p-0 text-[10px] text-[var(--accent)]"><Link to="/profile/wallets">Cadastrar carteira <ChevronRight size={12} /></Link></Button></div></div>}
            {profileQuery.isError || walletsQuery.isError ? <p role="alert" className="text-[10px] text-[#ff9b8f]">Não foi possível carregar os dados da conta. Recarregue a página e tente novamente.</p> : null}
            <section className="rounded-sm border border-[var(--border-soft)] bg-[var(--surface)] p-4 max-sm:rounded-lg max-sm:p-3"><h2 className="mb-4 font-display text-xs font-bold max-sm:mb-3 max-sm:font-mono max-sm:text-[9px]">Perfil do colecionador</h2><div className="grid gap-3 sm:grid-cols-2 max-sm:grid-cols-2 max-sm:gap-2"><FormField label="Nome de exibição *"><Input name="displayName" required minLength={2} defaultValue={profile?.displayName ?? ''} className={inputClass} /></FormField><FormField label="Nome de usuário *"><Input name="username" required minLength={3} defaultValue={profile?.username ?? ''} className={inputClass} /></FormField><FormField label="Rede *"><select name="network" value={selectedWallet?.network ?? ''} disabled className="h-8 w-full rounded-sm border border-[var(--border)] bg-[#160e0b] px-2 text-[9px] text-[var(--text-muted)]"><option value="">Selecione uma carteira</option>{selectedWallet && <option value={selectedWallet.network}>{selectedWallet.network}</option>}</select></FormField><FormField label="Nome do perfil *"><Input name="ensName" required defaultValue={profile?.ensName ?? ''} className={inputClass} /></FormField><FormField label="Endereço da carteira *"><Input readOnly value={selectedWallet?.address ?? ''} placeholder="Cadastre uma carteira" className={`${inputClass} read-only:opacity-75`} /></FormField><FormField label="Tipo de carteira *"><select value={selectedWallet?.kind ?? ''} disabled className="h-8 w-full rounded-sm border border-[var(--border)] bg-[#160e0b] px-2 text-[9px] text-[var(--text-muted)]"><option value="">Selecione uma carteira</option>{selectedWallet && <option value={selectedWallet.kind}>{selectedWallet.kind === 'principal' ? 'Carteira principal' : 'Carteira secundária'}</option>}</select></FormField><FormField label="Apelido da carteira *"><Input name="walletAlias" required defaultValue={profile?.walletAlias ?? ''} className={inputClass} /></FormField><FormField label="Código de indicação *"><Input readOnly value={selectedWallet?.referralCode ?? ''} placeholder="Cadastre uma carteira" className={`${inputClass} read-only:opacity-75`} /></FormField><FormField label="E-mail *"><Input name="email" type="email" required defaultValue={profile?.email ?? ''} className={inputClass} /></FormField><FormField label="Nome ENS *"><Input readOnly value={selectedWallet?.ensName ?? ''} placeholder="Cadastre uma carteira" className={`${inputClass} read-only:opacity-75`} /></FormField></div><label className="mt-3 block space-y-1 text-[9px] text-[var(--text-muted)]">Observação do colecionador (opcional)<textarea name="notes" rows={3} className="w-full resize-y rounded-sm border border-[var(--border)] bg-[#160e0b] p-2 text-[9px] text-[var(--text)]" /></label></section>
          </>}
        </section>
        <Card role="complementary" aria-label="Resumo do pagamento" className="space-y-4 gap-0 rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-none"><div><h2 className="mb-3 font-display text-xs font-bold">Seus NFTs</h2><ul className="space-y-2">{items.map(({ line, nft }) => {
          const quoteItem = quoteQuery.data?.items.find((item) => item.nftId === line.nftId)
          const lineTotal = quoteItem?.subtotal ?? multiplyETH(nft.price, line.quantity)
          return <li key={line.nftId} className="flex items-center gap-2 border-b border-[var(--border-soft)] pb-2"><img src={nft.image} alt="" className="size-10 rounded-sm object-cover" /><div className="min-w-0 flex-1"><p className="m-0 truncate text-[9px] font-semibold">{nft.name}</p><p className="m-0 text-[8px] text-[var(--text-subtle)]">{line.quantity} edição(ões)</p></div><strong className="text-[9px] text-[var(--accent)]">{formatETH(lineTotal)} ETH</strong></li>
        })}</ul></div><div><h3 className="mb-2 text-[10px] font-bold">Carteira</h3><div className="space-y-1.5">{wallets.map((wallet) => <label key={wallet.id} className={`flex cursor-pointer items-center gap-2 rounded-sm border p-2 text-[8px] ${walletId === wallet.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}><input type="radio" name="wallet" value={wallet.id} checked={walletId === wallet.id} onChange={() => setWalletId(wallet.id)} className="accent-[var(--accent)]" /><span className="min-w-0 flex-1 truncate">{wallet.name} · {wallet.network}</span><span className="text-[var(--text-subtle)]">{wallet.isPrimary ? 'Principal' : 'Selecionar'}</span></label>)}</div>{wallets.length === 0 && <p className="text-[9px] text-[var(--text-muted)]">Nenhuma carteira cadastrada</p>}</div><div className="space-y-2 border-t border-[var(--border-soft)] pt-3 text-[9px]"><div className="flex justify-between"><span className="text-[var(--text-muted)]">Subtotal</span><span>{quoteQuery.data ? formatETH(quoteQuery.data.subtotal) : '—'} ETH</span></div><div className="flex justify-between"><span className="text-[var(--text-muted)]">Desconto do lançamento</span><span>− {quoteQuery.data ? formatETH(quoteQuery.data.discount) : '—'} ETH</span></div><div className="flex justify-between"><span className="text-[var(--text-muted)]">Taxa de rede</span><span>{quoteQuery.data ? formatETH(quoteQuery.data.networkFee) : '—'} ETH</span></div><div className="flex justify-between border-t border-[var(--border-soft)] pt-2 font-bold"><span>Total</span><span className="text-[var(--accent)]">{quoteQuery.data ? formatETH(quoteQuery.data.total) : '—'} ETH</span></div></div><div><h3 className="mb-2 text-[10px] font-bold">Carteira de rede</h3><div className="space-y-1">{['MetaMask', 'WalletConnect', 'Coinbase Wallet'].map((method) => <label key={method} className={`flex cursor-pointer items-center gap-2 rounded-sm border px-2 py-2 text-[9px] ${paymentMethod === method ? 'border-[var(--accent)]' : 'border-[var(--border)]'}`}><input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="accent-[var(--accent)]" /><CreditCard size={12} className="text-[var(--accent)]" />{method}</label>)}</div></div>{quoteQuery.isError && <p role="alert" className="text-[9px] text-[#ff9b8f]">Não foi possível carregar a cotação atual.</p>}{error && <p role="alert" className="text-[9px] text-[#ff9b8f]">{error}</p>}<Button type="submit" disabled={!profileComplete || !selectedWallet || items.length === 0 || isSubmitting || profileQuery.isPending || walletsQuery.isPending} className="h-9 w-full bg-[var(--accent)] text-[9px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)] max-sm:fixed max-sm:bottom-3 max-sm:left-3 max-sm:right-3 max-sm:z-40 max-sm:h-10 max-sm:w-auto max-sm:rounded-full">{isSubmitting ? 'Processando compra…' : 'Confirmar compra'} <Check size={13} /></Button><p className="m-0 text-center text-[8px] text-[var(--text-subtle)]">Pagamento simulado para demonstração.</p></Card>
      </form>}
    </main>
  )
}
