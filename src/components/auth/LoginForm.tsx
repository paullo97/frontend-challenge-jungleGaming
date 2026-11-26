import { useState, type SubmitEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '../ui/button'
import axios from 'axios'
import type { ApiErrorBody } from '../../features/auth/auth.types'
import { Input } from '../ui/input'
import { SocialLoginButtons } from './SocialLoginButtons'
import { useLoginAccount } from '@/features/auth/auth.queries'

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const loginMutation = useLoginAccount();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);

    if(values.get("email") === "" || values.get("password") === "") {
      setMessage('Por favor, preencha todos os campos obrigatórios.')
      return
    }

    try {
      await loginMutation.mutateAsync({
        email: String(values.get("email") ?? ""),
        password: String(values.get("password") ?? ""),
      });
      loginMutation.reset();
      onSuccess();
    } catch (error) {
      const message = axios.isAxiosError<ApiErrorBody>(error) ? error.response?.data?.error?.message : undefined
      setMessage(message ?? 'Ocorreu um erro ao tentar entrar. Por favor, tente novamente.')
      loginMutation.reset();
    }
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <p className="mb-4 text-center text-[11px] leading-5 text-[var(--text-muted)]">
        Entre para gerenciar sua carteira, coleção e perfil de criador.
      </p>
      <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]" htmlFor="login-email">
        E-mail
        <Input id="login-email" name="email" type="email" autoComplete="email" placeholder="contato@email.com" required className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]" />
      </label>
      <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]" htmlFor="login-password">
        Senha
        <span className="relative block">
          <Input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Sua senha" required className="h-9 border-[var(--border)] bg-[#1b120f] pr-10 text-xs placeholder:text-[var(--text-subtle)]" />
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => setShowPassword((shown) => !shown)} className="absolute inset-y-0 right-1 grid h-full place-items-center p-0 text-[var(--text-subtle)]" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </Button>
        </span>
      </label>
      <div className="flex justify-end"><a className="text-[9px] text-[var(--accent)] hover:underline" href="#recuperar-senha">Esqueceu a senha?</a></div>
      <Button type="submit" className="h-9 w-full rounded bg-[var(--accent)] text-[11px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">Entrar</Button>
      {message && <p role="status" className="text-center font-bold text-[14px] text-[var(--destructive)]">{message}</p>}
      <SocialLoginButtons />
    </form>
  )
}
