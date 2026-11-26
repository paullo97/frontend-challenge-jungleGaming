import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import { ArrowLeft } from 'lucide-react'
import { Button } from '../ui/button'
import type { AuthMode } from "./auth.types";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

interface AuthDialogProps {
  open: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onOpenChange: (open: boolean) => void;
  onRegisterSuccess: () => void;
  onLoginSuccess: () => void;
}

export function AuthDialog({
  open,
  mode,
  onModeChange,
  onOpenChange,
  onRegisterSuccess,
  onLoginSuccess,
}: AuthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-h-[min(90dvh,680px)] max-w-[360px] overflow-y-auto rounded-md border-[#8b5c32] border-b-4 bg-[#21130f] px-6 py-5 text-[var(--text)] shadow-[0_20px_70px_#0009] sm:max-w-[360px] max-sm:left-0 max-sm:top-0 max-sm:flex max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:flex-col max-sm:rounded-none max-sm:border-0 max-sm:px-8 max-sm:py-10 max-sm:shadow-none">
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => onOpenChange(false)} aria-label="Voltar ao site" className="absolute left-5 top-5 grid place-items-center rounded-full bg-[var(--surface)] p-0 text-[var(--text)] sm:hidden"><ArrowLeft size={17} /></Button>
        <DialogTitle className="sr-only">
          {mode === "login" ? "Entrar na Kurio" : "Criar conta na Kurio"}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Acesse ou crie seu perfil de colecionador.
        </DialogDescription>
        <div className="pt-[10vh] text-center font-sans text-xl font-bold tracking-[2px] sm:hidden">KURIO</div>
        <div className="mb-1 flex items-center justify-center gap-2 text-[11px] max-sm:hidden">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onModeChange("login")}
            aria-current={mode === "login" ? "page" : undefined}
            className={
              mode === "login"
                ? "h-7 rounded-none bg-transparent px-1 py-0 text-[var(--accent)] hover:bg-transparent"
                : "h-7 rounded-none bg-transparent px-1 py-0 text-[var(--text-muted)] hover:bg-transparent hover:text-[var(--text)]"
            }
          >
            Entrar
          </Button>
          <span className="text-[var(--text-subtle)]">|</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onModeChange("register")}
            aria-current={mode === "register" ? "page" : undefined}
            className={mode === "register" ? "h-7 rounded-none bg-transparent px-1 py-0 text-[var(--accent)] hover:bg-transparent" : "h-7 rounded-none bg-transparent px-1 py-0 text-[var(--text-muted)] hover:bg-transparent hover:text-[var(--text)]"}
          >
            Criar conta
          </Button>
        </div>
        <h2 className="mb-0 mt-5 text-center font-display text-sm font-semibold sm:hidden">{mode === "login" ? "Entrar" : "Criar perfil de colecionador"}</h2>
        {mode === "login" ? <LoginForm onSuccess={onLoginSuccess}/> : <RegisterForm onSuccess={onRegisterSuccess} />}
        <p className="mt-auto pt-5 text-center text-[10px] text-[var(--text-muted)] sm:hidden">
          {mode === "login" ? "Novo na Kurio? " : "Já tem uma conta? "}
          <Button type="button" variant="link" size="xs" className="h-auto min-h-0 rounded-none bg-transparent px-0 py-0 text-[var(--accent)]" onClick={() => onModeChange(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Crie uma conta" : "Entre"}
          </Button>
        </p>
      </DialogContent>
    </Dialog>
  );
}
