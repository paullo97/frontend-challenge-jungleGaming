import { useState, type SubmitEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AxiosError } from "axios";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { SocialLoginButtons } from "./SocialLoginButtons";
import { useRegisterAccount } from "../../features/auth/auth.queries";
import type { ApiErrorBody } from "../../features/auth/auth.types";

interface RegisterFormProps {
  onSuccess: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  const [apiErrorMessage, setApiErrorMessage] = useState("");
  const [apiErrorField, setApiErrorField] = useState<string | undefined>();
  const registerMutation = useRegisterAccount();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (values.get("password") !== values.get("confirmPassword")) {
      setLocalError("As senhas informadas não coincidem.");
      return;
    }
    setLocalError("");
    setApiErrorMessage("");
    setApiErrorField(undefined);

    try {
      await registerMutation.mutateAsync({
        name: String(values.get("name") ?? ""),
        email: String(values.get("email") ?? ""),
        password: String(values.get("password") ?? ""),
      });
      registerMutation.reset();
      onSuccess();
    } catch (error) {
      if (error instanceof AxiosError) {
        const responseError = (error as AxiosError<ApiErrorBody>).response?.data
          .error;
        setApiErrorMessage(
          responseError?.message ??
            "Não foi possível criar a conta. Tente novamente.",
        );
        setApiErrorField(responseError?.field);
      } else {
        setApiErrorMessage(
          "Não foi possível conectar à simulação. Verifique a conexão e tente novamente.",
        );
      }
      registerMutation.reset();
    }
  }
  const errorMessage = localError || apiErrorMessage;

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <p className="mb-4 text-center text-[11px] leading-5 text-[var(--text-muted)]">
        Crie seu perfil de colecionador e conecte uma carteira quando quiser.
      </p>
      <label
        className="block space-y-1.5 text-[10px] text-[var(--text-muted)]"
        htmlFor="register-name"
      >
        Nome de usuário
        <Input
          id="register-name"
          name="name"
          autoComplete="username"
          placeholder="Seu nome"
          required
          minLength={3}
          className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]"
        />
      </label>
      <label
        className="block space-y-1.5 text-[10px] text-[var(--text-muted)]"
        htmlFor="register-email"
      >
        E-mail
        <Input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Digite seu e-mail"
          required
          aria-invalid={apiErrorField === "email"}
          aria-describedby={
            apiErrorField === "email" ? "register-error" : undefined
          }
          className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]"
        />
      </label>
      <label
        className="block space-y-1.5 text-[10px] text-[var(--text-muted)]"
        htmlFor="register-password"
      >
        Senha
        <span className="relative block">
          <Input
            id="register-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Crie uma senha"
            required
            minLength={8}
            className="h-9 border-[var(--border)] bg-[#1b120f] pr-10 text-xs placeholder:text-[var(--text-subtle)]"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setShowPassword((shown) => !shown)}
            className="absolute inset-y-0 right-1 grid h-full place-items-center p-0 text-[var(--text-subtle)]"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
          >
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </Button>
        </span>
      </label>
      <label
        className="block space-y-1.5 text-[10px] text-[var(--text-muted)]"
        htmlFor="register-confirm-password"
      >
        Confirmar senha
        <Input
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Digite a senha novamente"
          required
          minLength={8}
          className="h-9 border-[var(--border)] bg-[#1b120f] text-xs placeholder:text-[var(--text-subtle)]"
        />
      </label>
      <Button
        type="submit"
        disabled={registerMutation.isPending}
        className="h-9 w-full rounded bg-[var(--accent)] text-[11px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]"
      >
        {registerMutation.isPending ? "Criando conta…" : "Criar conta"}
      </Button>
      {errorMessage && (
        <p
          id="register-error"
          role="alert"
          className="text-center text-[10px] text-[#ff9b8f]"
        >
          {errorMessage}
        </p>
      )}
      <SocialLoginButtons />
    </form>
  );
}
