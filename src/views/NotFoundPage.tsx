import { Link } from '@tanstack/react-router'
import { ArrowLeft, Compass } from 'lucide-react'
import { Button } from '../components/ui/button'

export function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--background)] px-5 py-12 text-[var(--text)]">
      <section className="flex w-full max-w-md flex-col items-center text-center">
        <a className="mb-14 font-sans text-[13px] font-bold tracking-[1.5px]" href="/" aria-label="Kurio, início">KURIO</a>
        <div className="mb-5 grid size-14 place-items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
          <Compass aria-hidden="true" size={25} />
        </div>
        <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[var(--accent)]">ERRO 404</p>
        <h1 className="mb-3 font-display text-3xl font-bold sm:text-4xl">Página não encontrada</h1>
        <p className="mb-7 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
          Esse endereço não existe ou a página foi movida. Confira a URL ou volte para explorar a Kurio.
        </p>
        <Button asChild className="h-10 rounded bg-[var(--accent)] px-4 text-xs font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">
          <Link to="/"><ArrowLeft aria-hidden="true" />Voltar para o início</Link>
        </Button>
      </section>
    </main>
  )
}
