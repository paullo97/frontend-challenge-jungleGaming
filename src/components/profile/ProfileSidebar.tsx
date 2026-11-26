import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { AlertTriangle, Archive, Heart, LogOut, MapPin, ShoppingCart, UserRound, WandSparkles } from 'lucide-react'
import { useLogoutAccount } from '../../features/auth/auth.queries'
import { Button } from '../ui/button'

export type ProfileSection = 'profile' | 'wallets'

interface ProfileSidebarProps {
  active: ProfileSection
}

const comingSoon = [
  { label: 'Atividade', icon: ShoppingCart },
  { label: 'Lista de interesse', icon: Heart },
  { label: 'Ofertas', icon: WandSparkles },
  { label: 'Arquivos baixados', icon: Archive },
  { label: 'Suporte', icon: AlertTriangle },
]

export function ProfileSidebar({ active }: ProfileSidebarProps) {
  const logoutMutation = useLogoutAccount()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')

  function logout() {
    setLogoutError('')
    logoutMutation.mutate(undefined, {
      onSuccess: () => { void navigate({ to: '/' }) },
      onError: () => setLogoutError('Não foi possível sair. Tente novamente.'),
    })
  }

  const linkClass = (selected: boolean) => `flex min-h-9 items-center gap-2.5 border-l-[3px] px-3 text-xs transition-colors ${selected ? 'border-[var(--accent)] bg-[var(--surface-raised)] text-[var(--accent)]' : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text)]'}`

  return (
    <aside className="h-fit overflow-hidden rounded-sm bg-[var(--surface)]">
      <h2 className="px-3 pb-2 pt-4 font-display text-sm font-bold text-[var(--text)]">Meu perfil</h2>
      <nav aria-label="Navegação do perfil" className="pb-1">
        <Link to="/profile" className={linkClass(active === 'profile')} aria-current={active === 'profile' ? 'page' : undefined}>
          <UserRound size={14} />Dados do perfil
        </Link>
        <Link to="/profile/wallets" className={linkClass(active === 'wallets')} aria-current={active === 'wallets' ? 'page' : undefined}>
          <MapPin size={14} />Carteiras
        </Link>
        {comingSoon.map(({ label, icon: Icon }) => (
          <div key={label} aria-disabled="true" title="Disponível em uma próxima etapa" className="flex min-h-9 cursor-not-allowed items-center gap-2.5 px-3 text-xs text-[var(--text-subtle)] opacity-70">
            <Icon size={14} />{label}
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" onClick={logout} disabled={logoutMutation.isPending} className="flex min-h-9 w-full justify-start rounded-none bg-[var(--surface-raised)] px-3 text-left text-xs text-[var(--accent)] hover:bg-[var(--surface-hover)] disabled:opacity-60">
          <LogOut size={14} />{logoutMutation.isPending ? 'Saindo…' : 'Sair'}
        </Button>
        {logoutError && <p role="alert" className="px-3 py-2 text-[10px] text-[#ff9b8f]">{logoutError}</p>}
      </nav>
    </aside>
  )
}
