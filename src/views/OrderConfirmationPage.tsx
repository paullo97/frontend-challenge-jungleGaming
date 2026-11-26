import { Link, useSearch } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Check, X } from 'lucide-react'
import { Button } from '../components/ui/button'
import { useAuthSession } from '../features/auth/auth.queries'
import { getOrder } from '../features/cart/cart.api'
import { useQueryClient } from '@tanstack/react-query'

export function OrderConfirmationPage() {
  const { data: session } = useAuthSession()
  const { orderId } = useSearch({ from: '/order-confirmation' })
  const queryClient = useQueryClient()
  const { data: order, isPending } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => getOrder(orderId!),
    enabled: Boolean(session?.user.id && orderId),
    retry: false,
    initialData: () => queryClient.getQueryData(['order', orderId]),
  })

  return (
    <main className="grid min-h-screen place-items-center bg-[#100a08] px-4 py-8 text-[var(--text)]">
      {order?.status === 'confirmed' ? <section role="dialog" aria-modal="true" aria-labelledby="confirmation-title" className="relative w-full max-w-[430px] border-b-[3px] border-[var(--accent)] bg-[#281810] p-5 shadow-2xl sm:p-7">
        <Link to="/" aria-label="Fechar confirmação" className="absolute right-3 top-3 text-[var(--text-subtle)] hover:text-[var(--text)]"><X size={15} /></Link>
        <header className="mb-4 text-center"><span className="mx-auto mb-3 grid size-11 place-items-center rounded-full border border-[var(--accent)] text-[var(--accent)]"><Check size={22} /></span><h1 id="confirmation-title" className="font-display text-base font-bold">Sua NFT agora está na sua carteira</h1><p className="mt-1 text-[9px] text-[var(--text-muted)]">Pedido concluído com sucesso.</p></header>
        <dl className="mb-4 grid grid-cols-3 gap-2 border-y border-[var(--border)] py-3 text-center text-[8px]"><div><dt className="text-[var(--text-subtle)]">ID do pedido</dt><dd className="mt-1 font-semibold">{order.id}</dd></div><div><dt className="text-[var(--text-subtle)]">Rede</dt><dd className="mt-1 font-semibold">{order.network}</dd></div><div><dt className="text-[var(--text-subtle)]">Pagamento</dt><dd className="mt-1 font-semibold">{order.paymentMethod}</dd></div></dl>
        <h2 className="mb-2 text-[10px] font-bold">Detalhes da transação</h2><div className="grid grid-cols-[minmax(0,1fr)_55px_75px] gap-2 border-b border-[var(--border)] pb-2 text-[8px] text-[var(--text-subtle)]"><span>NFTs</span><span>Edições</span><span className="text-right">Subtotal</span></div>
        <ul className="max-h-48 space-y-2 overflow-auto py-2">{order.items.map((item) => <li key={item.nftId} className="grid grid-cols-[minmax(0,1fr)_55px_75px] items-center gap-2 text-[8px]"><div className="flex min-w-0 items-center gap-2"><img src={item.image} alt="" className="size-9 rounded-sm object-cover" /><span className="min-w-0"><b className="block truncate">{item.name}</b><small className="text-[var(--text-subtle)]">{item.unitPrice.replace('.', ',')} ETH/un.</small></span></div><span>{item.quantity}</span><b className="text-right text-[var(--accent)]">{item.subtotal.replace('.', ',')} ETH</b></li>)}</ul>
        <div className="space-y-1 border-t border-[var(--border)] pt-2 text-[8px]"><div className="flex justify-between text-[var(--text-muted)]"><span>Subtotal</span><span>{order.subtotal.replace('.', ',')} ETH</span></div><div className="flex justify-between text-[var(--text-muted)]"><span>Desconto</span><span>− {order.discount.replace('.', ',')} ETH</span></div><div className="flex justify-between text-[var(--text-muted)]"><span>Taxa de rede</span><span>{order.networkFee.replace('.', ',')} ETH</span></div><div className="flex justify-between border-t border-[var(--border)] pt-2 text-[10px] font-bold"><span>Total</span><span className="text-[var(--accent)]">{order.total.replace('.', ',')} ETH</span></div></div>
        <p className="my-3 break-all text-[8px] text-[var(--text-subtle)]">Transação simulada: {order.transactionId}</p><p className="mb-4 text-center text-[8px] leading-4 text-[var(--text-muted)]">Esta compra foi simulada para demonstração. Nenhum ativo ou valor foi transferido na blockchain.</p><Button asChild className="h-8 w-full bg-[var(--accent)] text-[9px] font-bold text-[#21150d]"><Link to="/">Voltar ao mercado</Link></Button>
      </section> : <section className="text-center">{isPending ? <p className="font-display text-base font-bold">Consultando pedido…</p> : <><p className="font-display text-base font-bold">{order?.status === 'pending' ? 'Pagamento em processamento' : order?.status === 'rejected' ? 'Pagamento recusado' : 'Pedido não encontrado'}</p><p className="my-2 text-[10px] text-[var(--text-muted)]">{order?.status === 'pending' ? 'Seu pedido continua pendente. Atualize esta página para consultar novamente.' : order?.status === 'rejected' ? 'A compra não foi concluída; seus itens continuam no carrinho.' : 'A confirmação não está disponível nesta sessão.'}</p><Button asChild className="bg-[var(--accent)] text-[#21150d]"><Link to={order?.status === 'rejected' ? '/cart' : '/'}>{order?.status === 'rejected' ? 'Voltar ao carrinho' : 'Voltar ao mercado'}</Link></Button></>}</section>}
    </main>
  )
}
