import { ArrowDownUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../ui/button'
import { FiltersSidebar } from './FiltersSidebar'
import { NFTCard } from './NFTCard'
import { useCatalog } from '../../features/catalog/catalog.queries'
import type { CatalogParams } from '../../features/catalog/catalog.types'

interface FeaturedCollectionProps {
  filters: CatalogParams
  onChange: (filters: Partial<CatalogParams>) => void
}

export function FeaturedCollection({ filters, onChange }: FeaturedCollectionProps) {
  const catalog = useCatalog(filters)
  return (
    <section className="grid grid-cols-1 gap-7 border-t border-[var(--border-soft)] py-8 md:grid-cols-[190px_minmax(0,1fr)] md:gap-9 lg:grid-cols-[210px_minmax(0,1fr)]" id="explorar">
      <div className="hidden md:block"><FiltersSidebar filters={filters} onChange={onChange} /></div>
      <div className="min-w-0">
        <details className="mb-3 rounded-md border border-[var(--border-soft)] bg-[var(--surface)] p-3 md:hidden">
          <summary className="cursor-pointer text-[10px] font-semibold text-[var(--accent)]">Busca e filtros avançados</summary>
          <div className="pt-3"><FiltersSidebar filters={filters} onChange={onChange} /></div>
        </details>
        <div className="flex flex-wrap items-end justify-between gap-3 max-sm:items-center">
          <div className="max-sm:hidden"><div className="font-mono text-[9px] font-bold tracking-[1.4px] text-[var(--accent)]">CURADORIA KURIO</div><h2 className="mb-1 mt-2 font-display text-xl font-bold tracking-tight">Obras em destaque</h2><p className="m-0 text-[10px] text-[var(--text-muted)]">Peças selecionadas para inspirar sua próxima coleção.</p></div>
          <label className="flex h-8 items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[9px] text-[var(--text-muted)]"><ArrowDownUp size={14} /><span className="sr-only">Ordenar por</span><select aria-label="Ordenar obras" value={filters.sort ?? 'recent'} onChange={(event) => onChange({ sort: event.currentTarget.value as CatalogParams['sort'] })} className="bg-transparent outline-none"><option value="recent">Mais recentes</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></select><ChevronDown size={13} /></label>
        </div>
        <div className="my-4 flex gap-2 overflow-x-auto max-sm:mt-0 max-sm:gap-1.5">
          {['Todas', 'Arte digital', 'Fotografia', 'Música', 'Arte 3D'].map((category) => <Button type="button" key={category} aria-pressed={(filters.category ?? 'Todas') === category} onClick={() => onChange({ category })} variant="outline" size="sm" className={`h-8 shrink-0 rounded text-[9px] max-sm:h-6 max-sm:px-2 max-sm:text-[7px] ${(filters.category ?? 'Todas') === category ? 'border-[var(--accent)] bg-[var(--accent)] text-[#26190f] hover:bg-[var(--accent-hover)]' : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--text-muted)]'}`}>{category}</Button>)}
        </div>
        {catalog.isPending ? <div aria-label="Carregando obras" className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">{Array.from({ length: 9 }, (_, i) => <div key={i} className="aspect-[.84] animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" />)}</div> : catalog.isError ? (
          <div role="alert" className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-6 text-xs text-[#ff9b8f]">Não foi possível carregar as obras. <Button type="button" variant="link" size="xs" className="h-auto min-h-0 rounded-none bg-transparent px-0 py-0 underline" onClick={() => void catalog.refetch()}>Tentar novamente</Button></div>
        ) : catalog.data?.items.length ? (
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 max-sm:gap-2">{catalog.data.items.map((item, index) => <NFTCard item={item} index={index} key={item.id} />)}</div>
        ) : (
          <div className="grid min-h-48 place-items-center rounded-sm border border-dashed border-[var(--border)] p-8 text-center"><div><h3 className="font-display text-sm font-bold">Nenhuma obra encontrada</h3><p className="mt-2 text-[10px] text-[var(--text-muted)]">Tente alterar a busca ou remover algum filtro.</p></div></div>
        )}
        {catalog.data && catalog.data.total > 0 && <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><p className="text-[9px] text-[var(--text-subtle)]">Mostrando {catalog.data.items.length} de {catalog.data.total} obras</p><nav aria-label="Paginação do catálogo" className="flex items-center gap-1">{[
          { page: Math.max(1, catalog.data.page - 1), label: <ChevronLeft size={13} />, disabled: catalog.data.page <= 1 },
          ...Array.from({ length: catalog.data.totalPages }, (_, i) => ({ page: i + 1, label: String(i + 1), disabled: false })),
          { page: Math.min(catalog.data.totalPages, catalog.data.page + 1), label: <ChevronRight size={13} />, disabled: catalog.data.page >= catalog.data.totalPages },
        ].map((item, index) => <Button type="button" key={`${item.page}-${index}`} disabled={item.disabled} aria-label={typeof item.label === 'string' ? `Página ${item.page}` : index === 0 ? 'Página anterior' : 'Próxima página'} aria-current={item.page === catalog.data?.page && typeof item.label === 'string' ? 'page' : undefined} onClick={() => onChange({ page: item.page })} variant="outline" size="icon-xs" className={`size-7 rounded-sm border-[var(--border-soft)] text-[9px] ${item.page === catalog.data.page && typeof item.label === 'string' ? 'border-[var(--accent)] bg-[var(--accent)] text-[#21150d]' : 'bg-transparent text-[var(--text-muted)]'}`}>{item.label}</Button>)}</nav></div>}
      </div>
    </section>
  )
}
