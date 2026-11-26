import { useEffect, useState } from 'react'
import { ChevronDown, LogOut, Search, ShoppingCart, SquareArrowRightIcon, UserRound } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { useAuthSession, useLogoutAccount } from '../../features/auth/auth.queries'
import { addETH, formatETH, multiplyETH } from '../../features/cart/eth'
import { nfts } from '../../features/catalog/catalog.data'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

export function TopBar() {
  const { data: session } = useAuthSession()
  const logoutMutation = useLogoutAccount()
  const navigate = useNavigate()
  const userName = session?.user?.name
  const [cartOpen, setCartOpen] = useState(false)
  const [cart, setCart] = useState<{ nftId: string; quantity: number }[]>([])
  const cartKey = session ? `kurio.cart.${session.user.id}` : ''

  useEffect(() => {
    const syncCart = () => {
      if (!cartKey) { setCart([]); return }
      try { setCart(JSON.parse(localStorage.getItem(cartKey) ?? '[]')) } catch { setCart([]) }
    }
    syncCart()
    window.addEventListener('kurio:cart-updated', syncCart)
    window.addEventListener('storage', syncCart)
    return () => {
      window.removeEventListener('kurio:cart-updated', syncCart)
      window.removeEventListener('storage', syncCart)
    }
  }, [cartKey])

  function removeFromCart(nftId: string) {
    const next = cart.filter((line) => line.nftId !== nftId)
    setCart(next)
    if (cartKey) localStorage.setItem(cartKey, JSON.stringify(next))
    window.dispatchEvent(new Event('kurio:cart-updated'))
  }

  const estimatedSubtotal = formatETH(addETH(cart.flatMap((line) => {
    const nft = nfts.find((item) => item.id === line.nftId)
    return nft ? [multiplyETH(nft.price, line.quantity)] : []
  })))

  return (
    <header className="mx-auto grid h-16 w-full max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--border-soft)] px-[4%] max-sm:px-[18px]">
      <Link className="font-sans text-[13px] font-bold tracking-[1.5px]" to="/" hash="inicio" aria-label="Kurio, início">KURIO</Link>
      <nav className="hidden h-full items-center gap-8 sm:flex justify-self-center" aria-label="Navegação principal">
        <Link className="relative grid h-full place-items-center text-xs text-[var(--accent)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--accent)]" to="/" hash="inicio">Início</Link>
        <Link className="grid h-full place-items-center text-xs text-[var(--text-muted)] hover:text-[var(--text)]" to="/" hash="explorar">Mercado</Link>
        <Link className="grid h-full place-items-center text-xs text-[var(--text-muted)] hover:text-[var(--text)]" to="/" hash="criadores">Criadores</Link>
        <Link className="grid h-full place-items-center text-xs text-[var(--text-muted)] hover:text-[var(--text)]" to="/" hash="aprenda">Aprenda</Link>
      </nav>
      <div className="justify-self-end flex items-center gap-2">
        <Button asChild variant="ghost" size="icon-sm" className="relative text-[var(--text-muted)]"><Link to="/" hash="explorar" aria-label="Buscar"><Search /></Link></Button>
        <div className="relative">
          <Button type="button" variant="ghost" size="icon-sm" className="relative text-[var(--text-muted)]" aria-label={`Carrinho, ${cart.reduce((sum, line) => sum + line.quantity, 0)} itens`} aria-expanded={cartOpen} onClick={() => setCartOpen((open) => !open)}>
            <ShoppingCart />
            {cart.length > 0 && <i className="absolute -right-0.5 -top-0.5 grid size-3.5 place-items-center rounded-full bg-[var(--accent)] text-[9px] not-italic text-[#21150d]">{cart.reduce((sum, line) => sum + line.quantity, 0)}</i>}
          </Button>
          {cartOpen && <Card role="region" aria-label="Resumo rápido do carrinho" className="absolute right-0 top-11 z-50 w-72 gap-0 rounded-sm border-[var(--border)] bg-[var(--surface)] p-3 py-3 shadow-xl"><div className="mb-2 flex items-center justify-between"><strong className="font-display text-xs">Meu carrinho</strong><Button type="button" variant="ghost" size="xs" onClick={() => setCartOpen(false)} className="h-6 px-1 text-[10px] text-[var(--text-muted)]">Fechar</Button></div>{cart.length ? <ul className="max-h-64 space-y-2 overflow-auto">{cart.map((line) => { const nft = nfts.find((item) => item.id === line.nftId); return nft ? <li key={line.nftId} className="flex items-center gap-2 border-t border-[var(--border-soft)] pt-2"><img src={nft.image} alt="" className="size-10 rounded-sm object-cover" /><div className="min-w-0 flex-1"><Link to="/nft/$nftId" params={{ nftId: nft.id }} onClick={() => setCartOpen(false)} className="block truncate text-[10px] hover:text-[var(--accent)]">{nft.name}</Link><p className="m-0 text-[9px] text-[var(--text-muted)]">{line.quantity} × {formatETH(nft.price)} ETH</p></div><Button type="button" variant="ghost" size="xs" onClick={() => removeFromCart(line.nftId)} aria-label={`Remover ${nft.name}`} className="h-6 px-1 text-[9px] text-[#ff9b8f]">Remover</Button></li> : null })}</ul> : <p className="py-5 text-center text-[10px] text-[var(--text-muted)]">Seu carrinho está vazio.</p>}{cart.length > 0 && <><p className="mb-0 mt-3 border-t border-[var(--border-soft)] pt-2 text-right text-[10px] text-[var(--text-muted)]">Subtotal estimado <b className="text-[var(--accent)]">{estimatedSubtotal} ETH</b></p><Button asChild className="mt-3 h-8 w-full bg-[var(--accent)] text-[9px] font-bold text-[#21150d]"><Link to="/cart" onClick={() => setCartOpen(false)}>Ver carrinho completo</Link></Button></>}</Card>}
        </div>
        {session && userName ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-8 max-w-36 gap-2 truncate border-[var(--border)] bg-[var(--surface)] px-2.5 text-[10px] font-semibold text-[var(--text)]">
                <span className="truncate">{userName}</span><ChevronDown size={13} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
              <DropdownMenuLabel className="truncate text-[10px] text-[var(--text-muted)]">{session.user.email}</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-[var(--border-soft)]" />
              <DropdownMenuItem asChild className="cursor-pointer text-xs focus:bg-[var(--surface-hover)] focus:text-[var(--text)]">
                <Link to="/profile"><UserRound />Meu perfil</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                disabled={logoutMutation.isPending}
                onSelect={(event) => {
                  event.preventDefault()
                  logoutMutation.mutate(undefined, {
                    onSuccess: () => { void navigate({ to: '/' }) },
                  })
                }}
                className="cursor-pointer text-xs"
              >
                <LogOut />{logoutMutation.isPending ? 'Saindo…' : 'Sair'}
              </DropdownMenuItem>
              {logoutMutation.isError && (
                <p role="alert" className="px-2 py-1.5 text-[10px] text-[#ff9b8f]">Não foi possível sair. Tente novamente.</p>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button asChild className="h-8 rounded bg-[var(--accent)] px-3 text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">
            <Link to="/" search={{ auth: 'login' }}><SquareArrowRightIcon />Entrar</Link>
          </Button>
        )}
      </div>
    </header>
  )
}
