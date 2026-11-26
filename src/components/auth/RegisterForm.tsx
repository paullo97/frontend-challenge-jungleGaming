import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { SocialLoginButtons } from './SocialLoginButtons'

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    if (values.get('password') !== values.get('confirmPassword')) {
      setMessage('As senhas informadas não coincidem.')
      return
    }
    setMessage('O cadastro será conectado à API simulada na próxima etapa.')
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <p className="mb-4 text-center text-[11px] leading-5 text-[var(--text-muted)]">
        Crie seu perfil de colecionador e conecte uma carteira quando quiser.
      </p>
      <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]" htmlFor="register-name">
        Nome de usuário
        <Input id="register-name" name="name" autoComplete="username" placeholder="Seu nome" required minLength={3} className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]" />
      </label>
      <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]" htmlFor="register-email">
        E-mail
        <Input id="register-email" name="email" type="email" autoComplete="email" placeholder="Digite seu e-mail" required className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]" />
      </label>
      <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]" htmlFor="register-password">
        Senha
        <span className="relative block">
          <Input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Crie uma senha" required minLength={8} className="h-9 border-[var(--border)] bg-[#1b120f] pr-10 text-xs placeholder:text-[var(--text-subtle)]" />
          <button type="button" onClick={() => setShowPassword((shown) => !shown)} className="absolute inset-y-0 right-2 grid place-items-center text-[var(--text-subtle)]" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </span>
      </label>
      <label className="block space-y-1.5 text-[10px] text-[var(--text-muted)]" htmlFor="register-confirm-password">
        Confirmar senha
        <Input id="register-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Digite a senha novamente" required minLength={8} className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]" />
      </label>
      <Button type="submit" className="h-9 w-full rounded bg-[var(--accent)] text-[11px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]">Criar conta</Button>
      {message && <p role="status" className="text-center text-[10px] text-[var(--text-muted)]">{message}</p>}
      <SocialLoginButtons />
    </form>
  )
}
