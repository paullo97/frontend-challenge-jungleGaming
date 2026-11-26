import { useState, type SubmitEvent } from 'react'
import { Facebook, Instagram, Linkedin, Youtube } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Input } from '../ui/input'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

interface FooterLink { label: string; to?: '/profile' | '/profile/wallets'; category?: string }
const linkGroups: { title: string; links: FooterLink[] }[] = [
  { title: 'Meu perfil', links: [{ label: 'Meu perfil', to: '/profile' }, { label: 'Minhas carteiras', to: '/profile/wallets' }] },
  { title: 'Central de ajuda', links: [{ label: 'Central de ajuda' }, { label: 'Como comprar NFTs' }, { label: 'Carteira e segurança' }, { label: 'Política do mercado' }, { label: 'Denunciar item' }] },
  { title: 'Coleções', links: [{ label: 'Arte digital', category: 'Arte digital' }, { label: 'Fotografia', category: 'Fotografia' }, { label: 'Música', category: 'Música' }, { label: 'Arte 3D', category: 'Arte 3D' }, { label: 'Utilidade', category: 'Todas' }] },
]

export function Footer() {
  const [notice, setNotice] = useState('')

  function submitNewsletter(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('A inscrição na newsletter estará disponível em breve.')
  }

  return (
    <footer className="mx-auto w-full max-w-[1440px] px-[4%] pb-5 pt-8 max-sm:px-[18px]">
      <Card className="gap-0 overflow-hidden rounded-sm border-0 bg-[#21150f] p-0 py-0 shadow-none">
        <section className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:p-6" aria-label="Benefícios Kurio">
          {[
            { icon: 'W', title: 'Segurança da carteira', body: 'Proteja sua carteira e colecione arte digital verificada com confiança.' },
            { icon: 'C', title: 'Criadores em destaque', body: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.' },
            { icon: 'D', title: 'Alertas de lançamentos', body: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.' },
          ].map((item) => <article key={item.title} className="border-b border-[var(--border)] pb-4 lg:border-b-0 lg:border-r lg:px-4 lg:first:pl-0 lg:last:border-0"><span className="mb-2 grid size-9 place-items-center rounded-full bg-[var(--accent)] font-display text-sm font-bold text-[#21150d]">{item.icon}</span><h2 className="mb-2 font-display text-[11px] font-bold">{item.title}</h2><p className="max-w-[220px] text-[10px] leading-4 text-[#b69f83]">{item.body}</p></article>)}
          <section className="lg:pl-4"><h2 className="mb-3 font-display text-xs font-bold leading-tight">Antecipe-se ao próximo lançamento</h2><form onSubmit={submitNewsletter} className="flex"><Input name="newsletterEmail" type="email" required placeholder="digite seu e-mail..." aria-label="Seu e-mail para novidades" className="h-8 min-w-0 rounded-r-none border-[var(--border)] bg-[#382312] text-[9px] placeholder:text-[#b69f83]" /><Button type="submit" className="h-8 rounded-l-none bg-[var(--accent)] px-3 text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">Enviar</Button></form><p className="mt-2 text-[9px] leading-4 text-[#b69f83]">Receba lançamentos selecionados, histórias de criadores e novidades do mercado.</p>{notice && <p role="status" className="mt-2 text-[9px] text-[var(--success)]">{notice}</p>}</section>
        </section>
        <div className="grid gap-3 bg-[#42270f] px-5 py-4 text-[9px] sm:grid-cols-2 sm:items-center lg:grid-cols-4 lg:px-6"><strong className="font-sans text-[11px] tracking-[1.5px]">KURIO</strong><p className="m-0 leading-4">Feito para colecionadores,<br />criadores e cultura</p><a href="mailto:contato@kurio.art" className="hover:text-[var(--accent)]">contato@kurio.art</a><a href="tel:+551140628922" className="hover:text-[var(--accent)]">+55 11 4062 8922</a></div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 p-5 sm:grid-cols-4 lg:px-6 lg:py-6">
          {linkGroups.map((group) => <section key={group.title}><h2 className="mb-3 font-display text-[11px] font-bold">{group.title}</h2><ul className="space-y-2">{group.links.map((link) => <li key={link.label}>{link.to ? <Link to={link.to} className="text-[9px] text-[var(--text-muted)] hover:text-[var(--accent)]">{link.label}</Link> : link.category ? <Link to="/" search={{ category: link.category }} hash="explorar" className="text-[9px] text-[var(--text-muted)] hover:text-[var(--accent)]">{link.label}</Link> : <span aria-disabled="true" title="Disponível em uma próxima etapa" className="text-[9px] text-[var(--text-muted)]">{link.label}</span>}</li>)}</ul></section>)}
          <section><h2 className="mb-3 font-display text-[11px] font-bold">Redes sociais</h2><div className="flex gap-1.5">{[{ label: 'Facebook', Icon: Facebook }, { label: 'Instagram', Icon: Instagram }, { label: 'LinkedIn', Icon: Linkedin }, { label: 'YouTube', Icon: Youtube }].map(({ label, Icon }) => <span key={label} role="img" title={`${label} — em breve`} className="grid size-7 place-items-center rounded-sm border border-[var(--accent)] text-[var(--accent)]" aria-label={`${label}, indisponível`}><Icon size={13} /></span>)}</div><h3 className="mb-2 mt-5 font-display text-[10px] font-bold">Carteiras compatíveis</h3><div className="flex flex-wrap gap-1"><span className="rounded-sm bg-[#382312] px-1.5 py-1 text-[7px] text-[var(--accent)]">METAMASK</span><span className="rounded-sm bg-[#382312] px-1.5 py-1 text-[7px] text-[var(--accent)]">WALLETCONNECT</span><span className="rounded-sm bg-[#382312] px-1.5 py-1 text-[7px] text-[var(--accent)]">COINBASE</span></div></section>
        </div>
      </Card>
      <p className="mb-0 mt-4 text-center font-mono text-[9px] text-[var(--text-muted)]">© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  )
}
