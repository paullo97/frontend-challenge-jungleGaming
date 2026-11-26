import { Button } from '../ui/button'

export function SocialLoginButtons() {
  return (
    <div className="pt-1">
      <p className="my-2 text-center text-[9px] text-[var(--text-subtle)]">Ou continue com</p>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" disabled className="h-8 border-[var(--border)] bg-[#1b120f] text-[9px] text-[var(--text-muted)]">Google · indisponível</Button>
        <Button type="button" variant="outline" disabled className="h-8 border-[var(--border)] bg-[#1b120f] text-[9px] text-[var(--text-muted)]">Facebook · indisponível</Button>
      </div>
    </div>
  )
}
