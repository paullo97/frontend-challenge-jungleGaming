import { useEffect, useMemo, useRef, useState, type ReactNode, type SubmitEvent } from 'react'
import axios from 'axios'
import { Link, useNavigate } from '@tanstack/react-router'
import { AlertTriangle, ArrowLeft, Check, ChevronRight, CreditCard, Wallet } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { useAuthSession } from '../features/auth/auth.queries'
import type { ApiErrorBody } from '../features/auth/auth.types'
import { nfts } from '../features/catalog/catalog.data'
import { useWallets, useProfile, useUpdateProfile } from '../features/profile/profile.queries'
import { couponStorageKey, ordersStorageKey, readCart, readOrders, writeCart, type MockOrder } from '../features/cart/cart.storage'
import { api } from '../lib/api'

const fee = 0.016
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
  const subtotal = items.reduce((sum, { line, nft }) => sum + Number(nft.price) * Math.min(line.quantity, nft.available), 0)
  const coupon = localStorage.getItem(couponStorageKey(userId))
  const discount = coupon === 'KURIO10' ? subtotal * 0.1 : 0
  const total = subtotal - discount + (items.length ? fee : 0)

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
      const order: MockOrder = {
        id: pendingOrderId.current ?? `KUR-${Date.now().toString().slice(-8)}`,
        transactionId: `0x${crypto.randomUUID().replaceAll('-', '')}`,
        createdAt: new Date().toISOString(),
        items: items.map(({ line, nft }) => ({ nftId: nft.id, name: nft.name, image: nft.image, quantity: line.quantity, unitPrice: nft.price, subtotal: (Number(nft.price) * line.quantity).toFixed(2) })),
        subtotal: subtotal.toFixed(2),
        discount: discount.toFixed(2),
        networkFee: (items.length ? fee : 0).toFixed(3),
        total: total.toFixed(2),
        walletName: selectedWallet.name,
        network: selectedWallet.network,
        paymentMethod,
      }
      pendingOrderId.current = order.id
      const { data: confirmedOrder } = await api.post<MockOrder>('/orders', order)
      localStorage.setItem(ordersStorageKey(userId), JSON.stringify([confirmedOrder, ...readOrders(userId).filter((saved) => saved.id !== order.id)]))
      writeCart(userId, [])
      localStorage.removeItem(couponStorageKey(userId))
      pendingOrderId.current = null
      window.dispatchEvent(new CustomEvent('kurio:order-created', { detail: confirmedOrder }))
      void navigate({ to: '/order-confirmation', search: { orderId: confirmedOrder.id } })
    } catch (submitError) {
      const message = axios.isAxiosError<ApiErrorBody>(submitError) ? submitError.response?.data?.error?.message : undefined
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
      {items.length === 0 ? <div className="rounded-sm border border-[var(--border-soft)] bg-[var(--surface)] p-8 text-center"><p className="font-display text-sm font-bold">Seu carrinho está vazio</p><Button asChild className="mt-3 bg-[var(--accent)] text-[#21150d]"><Link to="/" hash="explorar">Voltar ao mercado</Link></Button></div> : <form onSubmit={confirmOrder} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
        <section className="space-y-5 max-sm:space-y-3">
          {profileQuery.isPending || walletsQuery.isPending ? <div className="h-52 animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" /> : <>
            {!profileComplete && <div className="flex gap-3 rounded-sm border border-[#a96f2c] bg-[var(--accent-soft)] p-3 text-[10px] leading-4"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" /><div><p className="mb-1 font-bold text-[var(--text)]">Complete seu perfil antes de pagar</p><p className="mb-2 text-[var(--text-muted)]">Faltam: {missingProfileFields.join(', ')}.</p><Button asChild variant="link" className="h-auto p-0 text-[10px] text-[var(--accent)]"><Link to="/profile">Completar dados do perfil <ChevronRight size={12} /></Link></Button></div></div>}
            {profileComplete && wallets.length === 0 && <div className="flex gap-3 rounded-sm border border-[#a96f2c] bg-[var(--accent-soft)] p-3 text-[10px] leading-4"><Wallet size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" /><div><p className="mb-1 font-bold text-[var(--text)]">Cadastre uma carteira para continuar</p><p className="mb-2 text-[var(--text-muted)]">A compra será vinculada à carteira cadastrada no seu perfil.</p><Button asChild variant="link" className="h-auto p-0 text-[10px] text-[var(--accent)]"><Link to="/profile/wallets">Cadastrar carteira <ChevronRight size={12} /></Link></Button></div></div>}
            {profileQuery.isError || walletsQuery.isError ? <p role="alert" className="text-[10px] text-[#ff9b8f]">Não foi possível carregar os dados da conta. Recarregue a página e tente novamente.</p> : null}
            <section className="rounded-sm border border-[var(--border-soft)] bg-[var(--surface)] p-4 max-sm:rounded-lg max-sm:p-3"><h2 className="mb-4 font-display text-xs font-bold max-sm:mb-3 max-sm:font-mono max-sm:text-[9px]">Perfil do colecionador</h2><div className="grid gap-3 sm:grid-cols-2 max-sm:grid-cols-2 max-sm:gap-2"><FormField label="Nome de exibição *"><Input name="displayName" required minLength={2} defaultValue={profile?.displayName ?? ''} className={inputClass} /></FormField><FormField label="Nome de usuário *"><Input name="username" required minLength={3} defaultValue={profile?.username ?? ''} className={inputClass} /></FormField><FormField label="Rede *"><select name="network" value={selectedWallet?.network ?? ''} disabled className="h-8 w-full rounded-sm border border-[var(--border)] bg-[#160e0b] px-2 text-[9px] text-[var(--text-muted)]"><option value="">Selecione uma carteira</option>{selectedWallet && <option value={selectedWallet.network}>{selectedWallet.network}</option>}</select></FormField><FormField label="Nome do perfil *"><Input name="ensName" required defaultValue={profile?.ensName ?? ''} className={inputClass} /></FormField><FormField label="Endereço da carteira *"><Input readOnly value={selectedWallet?.address ?? ''} placeholder="Cadastre uma carteira" className={`${inputClass} read-only:opacity-75`} /></FormField><FormField label="Tipo de carteira *"><select value={selectedWallet?.kind ?? ''} disabled className="h-8 w-full rounded-sm border border-[var(--border)] bg-[#160e0b] px-2 text-[9px] text-[var(--text-muted)]"><option value="">Selecione uma carteira</option>{selectedWallet && <option value={selectedWallet.kind}>{selectedWallet.kind === 'principal' ? 'Carteira principal' : 'Carteira secundária'}</option>}</select></FormField><FormField label="Apelido da carteira *"><Input name="walletAlias" required defaultValue={profile?.walletAlias ?? ''} className={inputClass} /></FormField><FormField label="Código de indicação *"><Input readOnly value={selectedWallet?.referralCode ?? ''} placeholder="Cadastre uma carteira" className={`${inputClass} read-only:opacity-75`} /></FormField><FormField label="E-mail *"><Input name="email" type="email" required defaultValue={profile?.email ?? ''} className={inputClass} /></FormField><FormField label="Nome ENS *"><Input readOnly value={selectedWallet?.ensName ?? ''} placeholder="Cadastre uma carteira" className={`${inputClass} read-only:opacity-75`} /></FormField></div><label className="mt-3 block space-y-1 text-[9px] text-[var(--text-muted)]">Observação do colecionador (opcional)<textarea name="notes" rows={3} className="w-full resize-y rounded-sm border border-[var(--border)] bg-[#160e0b] p-2 text-[9px] text-[var(--text)]" /></label></section>
          </>}
        </section>
        <aside className="space-y-4 rounded-sm border border-[var(--border-soft)] bg-[var(--surface)] p-4"><div><h2 className="mb-3 font-display text-xs font-bold">Seus NFTs</h2><ul className="space-y-2">{items.map(({ line, nft }) => <li key={line.nftId} className="flex items-center gap-2 border-b border-[var(--border-soft)] pb-2"><img src={nft.image} alt="" className="size-10 rounded-sm object-cover" /><div className="min-w-0 flex-1"><p className="m-0 truncate text-[9px] font-semibold">{nft.name}</p><p className="m-0 text-[8px] text-[var(--text-subtle)]">{line.quantity} edição(ões)</p></div><strong className="text-[9px] text-[var(--accent)]">{(Number(nft.price) * line.quantity).toFixed(2).replace('.', ',')} ETH</strong></li>)}</ul></div><div><h3 className="mb-2 text-[10px] font-bold">Carteira</h3><div className="space-y-1.5">{wallets.map((wallet) => <label key={wallet.id} className={`flex cursor-pointer items-center gap-2 rounded-sm border p-2 text-[8px] ${walletId === wallet.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}><input type="radio" name="wallet" value={wallet.id} checked={walletId === wallet.id} onChange={() => setWalletId(wallet.id)} className="accent-[var(--accent)]" /><span className="min-w-0 flex-1 truncate">{wallet.name} · {wallet.network}</span><span className="text-[var(--text-subtle)]">{wallet.isPrimary ? 'Principal' : 'Selecionar'}</span></label>)}</div>{wallets.length === 0 && <p className="text-[9px] text-[var(--text-muted)]">Nenhuma carteira cadastrada</p>}</div><div className="space-y-2 border-t border-[var(--border-soft)] pt-3 text-[9px]"><div className="flex justify-between"><span className="text-[var(--text-muted)]">Subtotal</span><span>{subtotal.toFixed(2).replace('.', ',')} ETH</span></div><div className="flex justify-between"><span className="text-[var(--text-muted)]">Desconto do lançamento</span><span>− {discount.toFixed(2).replace('.', ',')} ETH</span></div><div className="flex justify-between"><span className="text-[var(--text-muted)]">Taxa de rede</span><span>{fee.toFixed(3).replace('.', ',')} ETH</span></div><div className="flex justify-between border-t border-[var(--border-soft)] pt-2 font-bold"><span>Total</span><span className="text-[var(--accent)]">{total.toFixed(2).replace('.', ',')} ETH</span></div></div><div><h3 className="mb-2 text-[10px] font-bold">Carteira de rede</h3><div className="space-y-1">{['MetaMask', 'WalletConnect', 'Coinbase Wallet'].map((method) => <label key={method} className={`flex cursor-pointer items-center gap-2 rounded-sm border px-2 py-2 text-[9px] ${paymentMethod === method ? 'border-[var(--accent)]' : 'border-[var(--border)]'}`}><input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="accent-[var(--accent)]" /><CreditCard size={12} className="text-[var(--accent)]" />{method}</label>)}</div></div>{error && <p role="alert" className="text-[9px] text-[#ff9b8f]">{error}</p>}<Button type="submit" disabled={!profileComplete || !selectedWallet || items.length === 0 || isSubmitting || profileQuery.isPending || walletsQuery.isPending} className="h-9 w-full bg-[var(--accent)] text-[9px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)] max-sm:fixed max-sm:bottom-3 max-sm:left-3 max-sm:right-3 max-sm:z-40 max-sm:h-10 max-sm:w-auto max-sm:rounded-full">{isSubmitting ? 'Processando compra…' : 'Confirmar compra'} <Check size={13} /></Button><p className="m-0 text-center text-[8px] text-[var(--text-subtle)]">Pagamento simulado para demonstração.</p></aside>
      </form>}
    </main>
  )
}
