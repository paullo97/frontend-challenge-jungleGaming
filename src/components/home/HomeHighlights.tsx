import { ArrowRight } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import macaco1 from '../../img/macaco1.webp'
import macaco2 from '../../img/macaco2.webp'
import macaco3 from '../../img/macaco3.webp'
import macaco4 from '../../img/macaco4.webp'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

const articles = [
  { image: macaco3, category: 'GUIA DO MERCADO', title: 'Como funciona a propriedade digital em NFTs', summary: 'Entenda como registrar, verificar e compartilhar uma obra na blockchain.' },
  { image: macaco1, category: 'EM DESTAQUE', title: '10 artistas digitais para acompanhar', summary: 'Conheça criadores que estão construindo novas formas de expressão.' },
  { image: macaco2, category: 'CULTURA DIGITAL', title: 'Raridade, atributos e procedência', summary: 'O que observar antes de escolher sua próxima obra digital.' },
  { image: macaco4, category: 'COMUNIDADE', title: 'Como proteger sua carteira', summary: 'Boas práticas para colecionar com mais tranquilidade.' },
]

export function HomeHighlights() {
  return (
    <div className="space-y-10 pb-10">
      <section id="criadores" className="grid gap-4 md:grid-cols-2">
        {[{ name: 'Lançamentos limitados', image: macaco1, text: 'Conheça peças únicas e edições especiais de artistas independentes.', link: 'Explorar' }, { name: 'Arte digital selecionada', image: macaco3, text: 'Obras originais escolhidas pela curadoria da comunidade Kurio.', link: 'Ver obras' }].map((item) => <Card role="article" key={item.name} className="grid grid-cols-[minmax(90px,.7fr)_1fr] gap-0 overflow-hidden rounded-sm border-0 bg-[var(--surface)] p-0 shadow-none"><img src={item.image} alt="" className="h-full min-h-28 w-full object-cover" loading="lazy" /><div className="flex flex-col items-start justify-center p-4"><h2 className="font-display text-xs font-bold">{item.name}</h2><p className="my-2 text-[9px] leading-4 text-[var(--text-muted)]">{item.text}</p><Button asChild size="sm" className="h-7 bg-[var(--accent)] px-3 text-[9px] text-[#21150d]"><Link to="/" hash="explorar">{item.link}<ArrowRight size={12} /></Link></Button></div></Card>)}
      </section>
      <section id="aprenda">
        <div className="mb-4 text-center"><p className="mb-1 font-mono text-[8px] tracking-[1.5px] text-[var(--accent)]">CULTURA, ARTE E TECNOLOGIA</p><h2 className="font-display text-lg font-bold">Diário da Cunhagem</h2><p className="mt-1 text-[9px] text-[var(--text-muted)]">Histórias, guias e inspiração para colecionadores e criadores no ecossistema digital.</p></div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">{articles.map((article) => <Card role="article" key={article.title} className="gap-0 overflow-hidden rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-0 shadow-none"><img src={article.image} alt="" className="aspect-[1.55] w-full object-cover" loading="lazy" /><div className="p-3"><p className="mb-2 text-[7px] font-bold tracking-widest text-[var(--accent)]">{article.category}</p><h3 className="font-display text-[10px] font-bold leading-4">{article.title}</h3><p className="mt-2 text-[8px] leading-4 text-[var(--text-muted)]">{article.summary}</p></div></Card>)}</div>
      </section>
    </div>
  )
}
