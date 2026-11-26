import macaco1 from '../../img/macaco1.webp'
import { Button } from '../ui/button'

export function HeroSection() {
  return (
    <section className="grid min-h-[470px] grid-cols-1 items-center gap-8 py-8 md:grid-cols-[minmax(0,1fr)_38%] md:gap-[7%] lg:grid-cols-[minmax(0,1fr)_410px]" id="inicio">
      <link rel="preload" as="image" href={macaco1} fetchPriority="high" />
      <div className="relative">
        <div className="mb-3 font-mono text-[9px] font-bold tracking-[1.4px] text-[var(--accent)]">Bem-vindo à Kurio</div>
        <h1 className="mb-3 mt-0 font-display text-[32px] font-bold uppercase leading-[1.5] tracking-normal md:text-[36px] lg:text-[43px] lg:leading-[70px]">Seja dono do futuro<br />da arte digital</h1>
        <p className="mb-5 font-mono text-xs leading-5 text-[#b69f83] lg:text-sm lg:leading-6">
          Descubra NFTs selecionados de criadores emergentes e consagrados.<br className="hidden lg:block" />
          {' '}Colecione arte digital rara, apoie artistas e tenha uma parte da<br className="hidden lg:block" />
          {' '}cultura da internet.
        </p>
        <Button asChild className="h-9 rounded bg-[var(--accent)] px-4 text-[11px] font-bold uppercase text-[#21150d] hover:bg-[var(--accent-hover)]"><a href="#explorar">Explorar</a></Button>
        <div role="img" className="mt-5 flex items-center gap-2 md:absolute md:bottom-0 md:left-[56%]" aria-label="Slide 1 de 3"><i className="size-1.5 rounded-full bg-[var(--accent)] opacity-60" /><i className="size-1.5 rounded-full bg-[var(--accent)]" /><i className="size-1.5 rounded-full bg-[var(--accent)]" /></div>
      </div>
      <div className="aspect-square w-full justify-self-end overflow-hidden rounded-xl md:w-full lg:w-[410px]">
        <img className="size-full object-cover" src={macaco1} alt="Ilustração de macaco com óculos escuros e jaqueta verde" fetchPriority="high" decoding="async" />
      </div>
    </section>
  )
}
