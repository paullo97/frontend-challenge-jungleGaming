import { useRef, useState, type ReactNode, type SubmitEvent } from 'react'
import axios from 'axios'
import { Eye, EyeOff, UserRound } from 'lucide-react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { useChangePassword, useUpdateProfile } from '../../features/profile/profile.queries'
import type { ApiErrorBody } from '../../features/auth/auth.types'
import type { CollectorProfile } from '../../features/profile/profile.types'

const inputClass = 'h-9 rounded-sm border-[var(--border)] bg-[#160e0b] text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus-visible:ring-[var(--accent)]'

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]">
      <span>{label}{required && <b className="ml-0.5 text-[#ff8e72]" aria-hidden="true">*</b>}</span>
      {children}
    </label>
  )
}

function apiMessage(error: unknown, fallback: string) {
  return axios.isAxiosError<ApiErrorBody>(error)
    ? error.response?.data?.error?.message ?? fallback
    : fallback
}

export function ProfileForm({ profile }: { profile: CollectorProfile }) {
  const updateProfile = useUpdateProfile(profile.userId)
  const changePassword = useChangePassword()
  const fileInput = useRef<HTMLInputElement>(null)
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl)
  const [profileNotice, setProfileNotice] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)

  async function handleProfileSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setProfileNotice('')
    setProfileError('')
    try {
      await updateProfile.mutateAsync({
        displayName: String(values.get('displayName') ?? ''),
        username: String(values.get('username') ?? ''),
        email: String(values.get('email') ?? ''),
        ensName: String(values.get('ensName') ?? '').trim().replace(/\.eth$/i, ''),
        walletAlias: String(values.get('walletAlias') ?? ''),
        avatarUrl,
      })
      setProfileNotice('Dados do perfil salvos.')
    } catch (error) {
      setProfileError(apiMessage(error, 'Não foi possível salvar o perfil. Tente novamente.'))
    }
  }

  async function handlePasswordSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const newPassword = String(values.get('newPassword') ?? '')
    if (newPassword !== values.get('confirmPassword')) {
      setPasswordError('A nova senha e a confirmação não coincidem.')
      setPasswordNotice('')
      return
    }
    setPasswordError('')
    setPasswordNotice('')
    try {
      await changePassword.mutateAsync({
        currentPassword: String(values.get('currentPassword') ?? ''),
        newPassword,
      })
      form.reset()
      setPasswordNotice('Senha alterada.')
    } catch (error) {
      setPasswordError(apiMessage(error, 'Não foi possível alterar a senha. Confira a senha atual.'))
    }
  }

  function handleAvatarFile(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setProfileError('Selecione um arquivo de imagem.')
      return
    }
    if (file.size > 1_000_000) {
      setProfileError('A imagem deve ter até 1 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result)
        setProfileError('')
      }
    }
    reader.onerror = () => setProfileError('Não foi possível ler a imagem escolhida.')
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleProfileSubmit} className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        <Field label="Nome de exibição" required>
          <Input name="displayName" defaultValue={profile.displayName} autoComplete="name" required minLength={2} className={inputClass} />
        </Field>
        <Field label="Nome de usuário" required>
          <Input name="username" defaultValue={profile.username} autoComplete="username" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_.-]{3,24}" className={inputClass} />
        </Field>
        <Field label="E-mail" required>
          <Input name="email" type="email" defaultValue={profile.email} autoComplete="email" required className={inputClass} />
        </Field>
        <Field label="Nome ENS" required>
          <div className="flex gap-2">
            <select aria-label="Sufixo ENS" defaultValue=".eth" className="h-9 rounded-sm border border-[var(--border)] bg-[#160e0b] px-2 text-xs text-[var(--text-muted)]">
              <option>.eth</option>
            </select>
            <Input name="ensName" defaultValue={profile.ensName.replace(/\.eth$/i, '')} placeholder="seu-nome" required className={inputClass} />
          </div>
        </Field>
        <Field label="Apelido da carteira" required>
          <Input name="walletAlias" defaultValue={profile.walletAlias} placeholder="Ex.: Minha carteira" required className={inputClass} />
        </Field>
        <div className="space-y-1.5 text-[10px] text-[var(--text-muted)]">
          <span className="block">Avatar</span>
          <div className="flex h-9 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--surface-raised)] text-[var(--accent)]">
              {avatarUrl ? <img src={avatarUrl} alt="Prévia do avatar" className="size-full object-cover" /> : <UserRound size={17} />}
            </span>
            <Input ref={fileInput} type="file" accept="image/*" className="sr-only" aria-label="Escolher imagem de avatar" onChange={(event) => handleAvatarFile(event.currentTarget.files?.[0])} />
            <Button type="button" variant="secondary" size="sm" className="h-8 rounded-sm bg-[var(--accent)] px-3 text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]" onClick={() => fileInput.current?.click()}>
              Alterar
            </Button>
            {avatarUrl && <Button type="button" variant="ghost" size="sm" className="h-8 px-1 text-[10px] text-[var(--text-muted)]" onClick={() => { setAvatarUrl(null); if (fileInput.current) fileInput.current.value = '' }}>Remover</Button>}
          </div>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={updateProfile.isPending} className="h-9 rounded-sm bg-[var(--accent)] px-5 text-[11px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">
            {updateProfile.isPending ? 'Salvando…' : 'Salvar'}
          </Button>
          {profileNotice && <p role="status" className="mt-2 text-[10px] text-[var(--success)]">{profileNotice}</p>}
          {profileError && <p role="alert" className="mt-2 text-[10px] text-[#ff9b8f]">{profileError}</p>}
        </div>
      </form>

      <section className="max-w-xl border-t border-[var(--border-soft)] pt-5">
        <h2 className="mb-4 font-display text-sm font-bold">Alterar senha</h2>
        <form className="space-y-3" onSubmit={handlePasswordSubmit}>
          {[
            { label: 'Senha atual', name: 'currentPassword', autoComplete: 'current-password' },
            { label: 'Nova senha', name: 'newPassword', autoComplete: 'new-password' },
            { label: 'Confirmar nova senha', name: 'confirmPassword', autoComplete: 'new-password' },
          ].map((field) => (
            <Field key={field.name} label={field.label} required>
              <span className="relative block">
                <Input name={field.name} type={showPasswords ? 'text' : 'password'} autoComplete={field.autoComplete} required minLength={field.name === 'currentPassword' ? undefined : 8} className={`${inputClass} pr-10`} />
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => setShowPasswords((shown) => !shown)} className="absolute inset-y-0 right-1 grid h-full place-items-center p-0 text-[var(--text-subtle)]" aria-label={showPasswords ? 'Ocultar senhas' : 'Mostrar senhas'}>
                  {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                </Button>
              </span>
            </Field>
          ))}
          <Button type="submit" disabled={changePassword.isPending} className="h-9 rounded-sm bg-[var(--accent)] px-5 text-[11px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">
            {changePassword.isPending ? 'Salvando…' : 'Salvar senha'}
          </Button>
          {passwordNotice && <p role="status" className="text-[10px] text-[var(--success)]">{passwordNotice}</p>}
          {passwordError && <p role="alert" className="text-[10px] text-[#ff9b8f]">{passwordError}</p>}
        </form>
      </section>
    </div>
  )
}
