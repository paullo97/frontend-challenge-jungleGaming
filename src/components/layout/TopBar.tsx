import { ChevronDown, LogOut, Search, ShoppingCart, SquareArrowRightIcon, UserRound } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '../ui/button'
import { useAuthSession, useLogoutAccount } from '../../features/auth/auth.queries'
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

  return (
    <header className="mx-auto grid h-16 w-full max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--border-soft)] px-[4%] max-sm:px-[18px]">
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
