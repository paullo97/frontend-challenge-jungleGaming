import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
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
      <DialogContent className="max-h-[min(90dvh,680px)] max-w-[360px] overflow-y-auto rounded-md border-[#8b5c32] border-b-4 bg-[#21130f] px-6 py-5 text-[var(--text)] shadow-[0_20px_70px_#0009] sm:max-w-[360px]">
        <DialogTitle className="sr-only">
          {mode === "login" ? "Entrar na Kurio" : "Criar conta na Kurio"}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Acesse ou crie seu perfil de colecionador.
        </DialogDescription>
        <div className="mb-1 flex items-center justify-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => onModeChange("login")}
            aria-current={mode === "login" ? "page" : undefined}
            className={
              mode === "login"
                ? "font-bold text-[var(--accent)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }
          >
            Entrar
          </button>
          <span className="text-[var(--text-subtle)]">|</span>
          <button
            type="button"
            onClick={() => onModeChange("register")}
            aria-current={mode === "register" ? "page" : undefined}
            className={
              mode === "register"
                ? "font-bold text-[var(--accent)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }
          >
            Criar conta
          </button>
        </div>
        {mode === "login" ? <LoginForm onSuccess={onLoginSuccess}/> : <RegisterForm onSuccess={onRegisterSuccess} />}
      </DialogContent>
    </Dialog>
  );
}
