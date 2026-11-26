import { ProfileForm } from '../components/profile/ProfileForm'
import { ProfileSidebar } from '../components/profile/ProfileSidebar'
import { useAuthSession } from '../features/auth/auth.queries'
import { useProfile } from '../features/profile/profile.queries'
import { Button } from '../components/ui/button'

export function ProfilePage() {
  const { data: session } = useAuthSession()
  const profileQuery = useProfile(session?.user.id)

  return (
    <main className="mx-auto min-h-[calc(100dvh-7rem)] w-full max-w-[1440px] px-[4%] py-8 max-sm:px-[18px]">
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[210px_minmax(0,1fr)] lg:gap-8">
        <ProfileSidebar active="profile" />
        <section className="min-w-0">
          <h1 className="mb-5 font-display text-sm font-bold">Perfil do colecionador</h1>
          {profileQuery.isPending ? (
            <div className="grid animate-pulse grid-cols-1 gap-4 sm:grid-cols-2 motion-reduce:animate-none">
              {Array.from({ length: 7 }, (_, index) => <div key={index} className="h-10 rounded-sm bg-[var(--surface)]" />)}
            </div>
          ) : profileQuery.isError ? (
            <div className="space-y-3 text-xs text-[#ff9b8f]" role="alert">
              <p>Não foi possível carregar os dados do perfil.</p>
              <Button type="button" variant="link" size="xs" className="h-auto min-h-0 rounded-none bg-transparent px-0 py-0 text-[var(--accent)] underline" onClick={() => void profileQuery.refetch()}>Tentar novamente</Button>
            </div>
          ) : profileQuery.data ? (
            <ProfileForm key={profileQuery.data.userId} profile={profileQuery.data} />
          ) : null}
        </section>
      </div>
    </main>
  )
}
