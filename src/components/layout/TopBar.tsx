import { Search, ShoppingCart, SquareArrowRightIcon } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Button } from '../ui/button'
import { useAuthSession } from '../../features/auth/auth.queries'

export function TopBar() {
  const { data: session } = useAuthSession()
  const userName = session?.user?.name

  return (
    <header className="grid h-16 grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--border-soft)]">
      <a className="font-sans text-[13px] font-bold tracking-[1.5px]" href="#inicio" aria-label="Kurio, início">KURIO</a>
      <nav className="hidden h-full items-center gap-8 sm:flex justify-self-center" aria-label="Navegação principal">
        <a className="relative grid h-full place-items-center text-xs text-[var(--accent)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--accent)]" href="#inicio" aria-current="page">Início</a>
        <a className="grid h-full place-items-center text-xs text-[var(--text-muted)] hover:text-[var(--text)]" href="#explorar">Mercado</a>
        <a className="grid h-full place-items-center text-xs text-[var(--text-muted)] hover:text-[var(--text)]" href="#artistas">Criadores</a>
        <a className="grid h-full place-items-center text-xs text-[var(--text-muted)] hover:text-[var(--text)]" href="#aprenda">Aprenda</a>
      </nav>
      <div className="justify-self-end flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" className="relative text-[var(--text-muted)]" aria-label="Buscar"><Search /></Button>
        <Button variant="ghost" size="icon-sm" className="relative text-[var(--text-muted)]" aria-label="Carrinho">
          <ShoppingCart />
          <i className="absolute -right-0.5 -top-0.5 grid size-3.5 place-items-center rounded-full bg-[var(--accent)] text-[9px] not-italic text-[#21150d]">6</i>
        </Button>
        {userName ? (
          <span className="max-w-28 truncate rounded bg-[var(--surface)] px-3 py-2 text-[10px] font-semibold text-[var(--text)]" aria-live="polite">{userName}</span>
        ) : (
          <Button asChild className="h-8 rounded bg-[var(--accent)] px-3 text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">
            <Link to="/" search={{ auth: 'login' }}><SquareArrowRightIcon />Entrar</Link>
          </Button>
        )}
      </div>
    </header>
  )
}
