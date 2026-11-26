import { Footer } from '../components/layout/Footer.tsx'
import { TopBar } from '../components/layout/TopBar.tsx'
import { HeroSection } from '../components/home/HeroSection.tsx'
import { AuthDialog } from '../components/auth/AuthDialog'
import type { AuthMode } from '../components/auth/auth.types'
import { useNavigate, useSearch } from '@tanstack/react-router'

export function HomePage() {
  const { auth } = useSearch({ from: '/' })
  const navigate = useNavigate({ from: '/' })

  const updateAuthMode = (mode: AuthMode | undefined, replace = false) => {
    void navigate({ search: (previous) => ({ ...previous, auth: mode }), replace })
  }

  return (
    <main className="mx-auto max-w-[1440px] px-[6.4%] max-sm:px-[18px]">
      <TopBar />
      <HeroSection />
      {/* TODO After: Catálogo entra aqui quando a tela completa for habilitada. */}
      <Footer />
      <AuthDialog
        open={auth !== undefined}
        mode={auth ?? 'login'}
        onModeChange={(mode) => updateAuthMode(mode)}
        onOpenChange={(open) => { if (!open) updateAuthMode(undefined, true) }}
      />
    </main>
  )
}
