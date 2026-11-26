import macaco1 from '../../img/macaco1.webp'
import { Menu, Search } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Button } from '../ui/button'

export function HeroSection() {
  return (
    <section className="relative grid min-h-[470px] grid-cols-1 items-center gap-8 py-8 md:grid-cols-[minmax(0,1fr)_38%] md:gap-[7%] lg:grid-cols-[minmax(0,1fr)_410px] max-sm:min-h-0 max-sm:grid-cols-[minmax(0,1fr)_82px] max-sm:gap-2 max-sm:rounded-xl max-sm:bg-[#21150f] max-sm:p-3 max-sm:pt-14" id="inicio">
      <div className="absolute inset-x-0 top-0 flex h-10 items-center gap-2 sm:hidden">
        <Link to="/" hash="explorar" className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md bg-[#382312] px-2 text-[9px] text-[var(--text-muted)]"><Search size={12} />Explorar coleções</Link>
        <Button type="button" variant="default" size="icon-sm" aria-label="Abrir filtros" onClick={() => document.getElementById('explorar')?.scrollIntoView({ behavior: 'smooth' })} className="grid place-items-center rounded-md bg-[var(--accent)] p-0 text-[#21150d]"><Menu size={15} /></Button>
      </div>
      <link rel="preload" as="image" href={macaco1} fetchPriority="high" />
      <div className="relative">
        <div className="mb-3 font-mono text-[9px] font-bold tracking-[1.4px] text-[var(--accent)] max-sm:mb-1 max-sm:text-[7px]">Bem-vindo à Kurio</div>
        <h1 className="mb-3 mt-0 font-display text-[32px] font-bold uppercase leading-[1.5] tracking-normal md:text-[36px] lg:text-[43px] lg:leading-[70px] max-sm:mb-1 max-sm:text-[12px] max-sm:leading-[1.45]">Seja dono do futuro<br />da arte digital</h1>
        <p className="mb-5 font-mono text-xs leading-5 text-[#b69f83] lg:text-sm lg:leading-6 max-sm:mb-2 max-sm:text-[7px] max-sm:leading-[1.5]">
          Descubra NFTs selecionados de criadores emergentes e consagrados.<br className="hidden lg:block" />
          {' '}Colecione arte digital rara, apoie artistas e tenha uma parte da<br className="hidden lg:block" />
          {' '}cultura da internet.
        </p>
        <Button asChild className="h-9 rounded bg-[var(--accent)] px-4 text-[11px] font-bold uppercase text-[#21150d] hover:bg-[var(--accent-hover)] max-sm:h-5 max-sm:px-2 max-sm:text-[7px]"><a href="#explorar">Explorar</a></Button>
        <div role="img" className="mt-5 flex items-center gap-2 md:absolute md:bottom-0 md:left-[56%]" aria-label="Slide 1 de 3"><i className="size-1.5 rounded-full bg-[var(--accent)] opacity-60" /><i className="size-1.5 rounded-full bg-[var(--accent)]" /><i className="size-1.5 rounded-full bg-[var(--accent)]" /></div>
      </div>
      <div className="aspect-square w-full justify-self-end overflow-hidden rounded-xl md:w-full lg:w-[410px] max-sm:w-[82px] max-sm:rounded-lg">
        <img className="size-full object-cover" src={macaco1} alt="Ilustração de macaco com óculos escuros e jaqueta verde" fetchPriority="high" decoding="async" />
      </div>
    </section>
  )
}
