import { useState, type SubmitEvent } from 'react'
import axios from 'axios'
import { Check, Pencil, Plus, Star, Trash2, Wallet } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card } from '../components/ui/card'
import { ProfileSidebar } from '../components/profile/ProfileSidebar'
import { useAuthSession } from '../features/auth/auth.queries'
import { useCreateWallet, useDeleteWallet, useUpdateWallet, useWallets } from '../features/profile/profile.queries'
import type { ApiErrorBody } from '../features/auth/auth.types'
import type { CollectorWallet, WalletKind, WalletNetwork, WalletPayload } from '../features/profile/profile.types'

const fieldClass = 'h-9 rounded-sm border-[var(--border)] bg-[#160e0b] text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus-visible:ring-[var(--accent)]'
const selectClass = 'h-9 w-full rounded-sm border border-[var(--border)] bg-[#160e0b] px-3 text-xs text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]'

interface WalletEditorProps {
  wallet?: CollectorWallet
  initialKind: WalletKind
  initialEmail: string
  onCancel?: () => void
  onSave: (payload: WalletPayload) => Promise<void>
}

function WalletEditor({ wallet, initialKind, initialEmail, onCancel, onSave }: WalletEditorProps) {
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setError('')
    setNotice('')
    const kind = String(values.get('kind')) as WalletKind
    try {
      await onSave({
        name: String(values.get('name') ?? ''),
        walletAlias: String(values.get('walletAlias') ?? ''),
        address: String(values.get('address') ?? ''),
        network: String(values.get('network')) as WalletNetwork,
        ensName: String(values.get('ensName') ?? ''),
        referralCode: String(values.get('referralCode') ?? ''),
        email: String(values.get('email') ?? ''),
        kind,
        isPrimary: kind === 'principal',
      })
      setNotice('Carteira salva.')
    } catch (saveError) {
      const message = axios.isAxiosError<ApiErrorBody>(saveError)
        ? saveError.response?.data?.error?.message
        : undefined
      setError(message ?? 'Não foi possível salvar a carteira. Tente novamente.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Nome de exibição *
        <Input name="name" defaultValue={wallet?.name ?? (initialKind === 'principal' ? 'Carteira principal' : '')} required className={fieldClass} />
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Apelido da carteira *
        <Input name="walletAlias" defaultValue={wallet?.walletAlias} placeholder="Ex.: Minha carteira" required className={fieldClass} />
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Rede *
        <select name="network" defaultValue={wallet?.network ?? 'Ethereum'} required className={selectClass}>
          <option>Ethereum</option><option>Polygon</option><option>Arbitrum</option><option>Base</option>
        </select>
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Nome do perfil *
        <Input name="ensName" defaultValue={wallet?.ensName} placeholder="seu-nome.eth" required className={fieldClass} />
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Endereço da carteira *
        <Input name="address" defaultValue={wallet?.address} placeholder="0x…" required className={fieldClass} />
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Tipo da carteira *
        <select defaultValue={wallet?.kind ?? initialKind} disabled={Boolean(wallet)} className={`${selectClass} disabled:opacity-60`}>
          <option value="principal">Carteira principal</option><option value="secundaria">Carteira secundária</option>
        </select>
        <Input type="hidden" name="kind" value={wallet?.kind ?? initialKind} />
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">Código de indicação *
        <Input name="referralCode" defaultValue={wallet?.referralCode} required className={fieldClass} />
      </label>
      <label className="space-y-1.5 text-[10px] text-[var(--text-muted)]">E-mail *
        <Input name="email" type="email" defaultValue={wallet?.email ?? initialEmail} required className={fieldClass} />
      </label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <Button type="submit" className="h-9 rounded-sm bg-[var(--accent)] px-4 text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">
          {wallet ? 'Salvar alterações' : 'Salvar carteira'}
        </Button>
        {onCancel && <Button type="button" variant="ghost" size="sm" onClick={onCancel} className="text-[10px] text-[var(--text-muted)]">Cancelar</Button>}
        {notice && <span role="status" className="text-[10px] text-[var(--success)]">{notice}</span>}
        {error && <span role="alert" className="text-[10px] text-[#ff9b8f]">{error}</span>}
      </div>
    </form>
  )
}

export function WalletsPage() {
  const { data: session } = useAuthSession()
  const userId = session?.user.id
  const walletsQuery = useWallets(userId)
  const createWallet = useCreateWallet(userId ?? '')
  const updateWallet = useUpdateWallet(userId ?? '')
  const deleteWallet = useDeleteWallet(userId ?? '')
  const [addingSecondary, setAddingSecondary] = useState(false)
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState('')
  const wallets = walletsQuery.data ?? []
  const primaryWallet = wallets.find((wallet) => wallet.isPrimary)
  const secondaryWallets = wallets.filter((wallet) => !wallet.isPrimary)

  async function saveWallet(wallet: WalletPayload, existing?: CollectorWallet) {
    setActionMessage('')
    if (existing) {
      await updateWallet.mutateAsync({ walletId: existing.id, payload: wallet })
      setEditingWalletId(null)
    } else {
      await createWallet.mutateAsync(wallet)
      if (wallet.kind === 'secundaria') setAddingSecondary(false)
    }
  }

  async function setPrimary(wallet: CollectorWallet) {
    setActionMessage('')
    try {
      await updateWallet.mutateAsync({ walletId: wallet.id, payload: { kind: 'principal', isPrimary: true } })
      setActionMessage(`${wallet.name} agora é a carteira principal.`)
    } catch {
      setActionMessage('Não foi possível alterar a carteira principal.')
    }
  }

  async function removeWallet(wallet: CollectorWallet) {
    setActionMessage('')
    try {
      await deleteWallet.mutateAsync(wallet.id)
      setActionMessage('Carteira removida.')
    } catch (error) {
      const message = axios.isAxiosError<ApiErrorBody>(error) ? error.response?.data?.error?.message : undefined
      setActionMessage(message ?? 'Não foi possível remover a carteira.')
    }
  }

  return (
    <main className="mx-auto min-h-[calc(100dvh-7rem)] w-full max-w-[1440px] px-[4%] py-8 max-sm:px-[18px]">
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[210px_minmax(0,1fr)] lg:gap-8">
        <ProfileSidebar active="wallets" />
        <section className="min-w-0">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div><p className="mb-1 font-mono text-[9px] uppercase tracking-widest text-[var(--accent)]">Minha conta</p><h1 className="font-display text-sm font-bold">Carteiras</h1></div>
            <Wallet size={18} className="text-[var(--accent)]" aria-hidden="true" />
          </div>
          {walletsQuery.isPending ? (
            <div className="h-48 animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" aria-label="Carregando carteiras" />
          ) : walletsQuery.isError ? (
            <div role="alert" className="text-xs text-[#ff9b8f]">Não foi possível carregar as carteiras. <Button type="button" variant="link" size="xs" className="h-auto min-h-0 rounded-none bg-transparent px-0 py-0 underline" onClick={() => void walletsQuery.refetch()}>Tentar novamente</Button></div>
          ) : (
            <div className="space-y-8">
              <section className="space-y-4">
                <div className="flex items-center justify-between"><h2 className="font-display text-xs font-bold">Carteira principal</h2>{!primaryWallet && <span className="text-[9px] text-[var(--text-subtle)]">Nenhuma carteira cadastrada</span>}</div>
                <WalletEditor key="primary-wallet-editor" wallet={primaryWallet} initialKind="principal" initialEmail={session?.user.email ?? ''} onSave={(payload) => saveWallet(payload, primaryWallet)} />
              </section>
              <section className="space-y-4 border-t border-[var(--border-soft)] pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="font-display text-xs font-bold">Carteiras secundárias</h2><p className="mt-1 text-[10px] text-[var(--text-subtle)]">{secondaryWallets.length ? `${secondaryWallets.length} carteira${secondaryWallets.length > 1 ? 's' : ''} cadastrada${secondaryWallets.length > 1 ? 's' : ''}.` : 'Você ainda não adicionou uma carteira secundária.'}</p></div>
                  {!addingSecondary && <Button type="button" variant="outline" size="sm" onClick={() => setAddingSecondary(true)} className="h-8 border-[var(--border)] text-[10px] text-[var(--accent)]"><Plus size={14} />Adicionar</Button>}
                </div>
                {actionMessage && <p role="status" className="text-[10px] text-[var(--success)]">{actionMessage}</p>}
                {secondaryWallets.map((wallet) => (
                  <Card key={wallet.id} role="article" className="gap-0 rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-none">
                    {editingWalletId === wallet.id ? (
                      <WalletEditor wallet={wallet} initialKind="secundaria" initialEmail={session?.user.email ?? ''} onCancel={() => setEditingWalletId(null)} onSave={(payload) => saveWallet(payload, wallet)} />
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0"><h3 className="truncate text-xs font-semibold">{wallet.name}</h3><p className="mt-1 truncate font-mono text-[10px] text-[var(--text-muted)]">{wallet.address} · {wallet.network}</p></div>
                        <div className="flex flex-wrap gap-1">
                          <Button type="button" variant="ghost" size="sm" onClick={() => setEditingWalletId(wallet.id)} className="h-8 text-[9px]"><Pencil size={13} />Editar</Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => void setPrimary(wallet)} className="h-8 text-[9px] text-[var(--accent)]"><Star size={13} />Tornar principal</Button>
                          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remover ${wallet.name}`} onClick={() => void removeWallet(wallet)} className="text-[#ff9b8f]"><Trash2 size={14} /></Button>
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
                {addingSecondary && <WalletEditor key="new-secondary" initialKind="secundaria" initialEmail={session?.user.email ?? ''} onCancel={() => setAddingSecondary(false)} onSave={(payload) => saveWallet(payload)} />}
                {primaryWallet && <p className="flex items-center gap-1.5 text-[9px] text-[var(--text-subtle)]"><Check size={13} className="text-[var(--success)]" />Carteira principal: {primaryWallet.name}</p>}
              </section>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
