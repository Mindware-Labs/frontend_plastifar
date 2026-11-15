import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, KeyRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { authApi } from "../../api/auth";
import { ApiError, isAuthLockout } from "../../api/client";
import { AuthLockNotice } from "../../components/auth/AuthLockNotice";
import { OtpCodeInput } from "../../components/auth/OtpCodeInput";
import { Alert } from "../../components/ui/Alert";
import { AnimatedCheckIcon } from "../../components/ui/AnimatedCheckIcon";
import { Button, type ButtonTone } from "../../components/ui/Button";
import { PasswordField, TextField, type FieldState } from "../../components/ui/Field";
import { PasswordStrength } from "../../components/ui/PasswordStrength";
import { useAuthLockout } from "../../hooks/useAuthLockout";
import { authLockout } from "../../lib/authLockout";
import { evaluatePassword, passwordSchema } from "../../lib/password";
import { AuthLayout, authBackLinkClass } from "../../layouts/AuthLayout";

const codeSchema = z.object({
  email: z.string().min(1, "Ingresa tu correo").email("Correo inválido"),
  code: z.string().regex(/^\d{6}$/, "El código son 6 dígitos"),
});
type CodeFormValues = z.infer<typeof codeSchema>;

const passwordFormSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });
type PasswordFormValues = z.infer<typeof passwordFormSchema>;

type Step = "code" | "password" | "done";
type CodePhase = "idle" | "verified" | "wrong" | "limited" | "failed";

const codeToneLabels: Record<Exclude<CodePhase, "idle">, string> = {
  verified: "Código verificado",
  wrong: "Código incorrecto",
  limited: "Demasiados intentos",
  failed: "No se pudo verificar",
};

type PasswordPhase = "idle" | "expired" | "limited" | "failed";

const passwordToneLabels: Record<Exclude<PasswordPhase, "idle">, string> = {
  expired: "Código vencido",
  limited: "Demasiados intentos",
  failed: "No se pudo actualizar",
};

const SETTLE_MS = 340;
const CONFIRM_HOLD_MS = 760;
type ToastState = { message: string; variant: "error" | "success" };

const RESEND_COOLDOWN_SECONDS = 120;
const REDIRECT_SECONDS = 3;

/** Confirmación animada (mismo sello que el envío de correo) con cuenta regresiva; al llegar a cero vuelve al login. */
function ResetSuccess({ onDone }: { onDone: () => void }) {
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const interval = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (seconds === 0) onDoneRef.current();
  }, [seconds]);

  return (
    <div className="relative flex flex-col items-center text-center select-none" role="status" aria-live="polite">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 left-1/2 h-56 w-72 -translate-x-1/2"
        style={{
          background:
            "radial-gradient(circle at 50% 40%, rgba(16, 185, 129, 0.085) 0%, rgba(16, 185, 129, 0.02) 42%, transparent 70%)",
        }}
      />

      <div className="relative flex size-[72px] items-center justify-center">
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full border border-emerald-400/40 animate-plf-composer-send-wave" />
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-2 rounded-full border border-emerald-500/14 bg-emerald-500/[0.025] animate-plf-composer-send-ring"
        />
        <span className="animate-plf-composer-send-badge relative flex size-[72px] items-center justify-center rounded-full bg-gradient-to-b from-white via-emerald-50/40 to-emerald-100/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(16,185,129,0.08),0_12px_28px_-8px_rgba(16,185,129,0.25)]">
          <svg aria-hidden viewBox="0 0 72 72" className="pointer-events-none absolute inset-0 size-full -rotate-90">
            <circle cx="36" cy="36" r="33" fill="none" strokeWidth="1.25" className="stroke-emerald-500/15" />
            <circle
              cx="36"
              cy="36"
              r="33"
              fill="none"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="animate-plf-composer-send-arc stroke-emerald-500/50"
            />
          </svg>
          <span className="relative flex size-12 items-center justify-center rounded-full bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_14px_-3px_rgba(5,150,105,0.48)]">
            <span className="plf-composer-send-check flex items-center justify-center">
              <AnimatedCheckIcon size={24} strokeWidth={2.75} />
            </span>
          </span>
        </span>
        <span
          aria-hidden
          className="animate-plf-composer-send-satellite absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border border-emerald-200/90 bg-white text-emerald-600 ring-2 ring-white"
        >
          <KeyRound className="size-3" strokeWidth={2.35} />
        </span>
      </div>

      <p
        className="relative mt-5 text-[13px] font-medium leading-snug text-subtle animate-plf-composer-send-copy"
        style={{ animationDelay: "0.14s" }}
      >
        Te llevamos al inicio de sesión en{" "}
        <span className="inline-block min-w-[1ch] font-semibold tabular-nums text-ink">{seconds}</span>
        {seconds === 1 ? " segundo" : " segundos"}
      </p>

      <div
        aria-hidden
        className="relative mt-4 h-[3px] w-24 overflow-hidden rounded-full bg-zinc-100 animate-plf-composer-send-copy"
        style={{ animationDelay: "0.22s" }}
      >
        <div
          className="h-full w-full origin-left rounded-full bg-emerald-500/80 animate-plf-composer-send-progress"
          style={{ animationDuration: `${REDIRECT_SECONDS * 1000}ms` }}
        />
      </div>

      <Button className="relative mt-6 w-full" onClick={onDone}>
        Ir ahora
      </Button>
    </div>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState<Step>("code");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [verified, setVerified] = useState<{ email: string; code: string } | null>(null);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [isResending, setIsResending] = useState(false);
  const [codePhase, setCodePhase] = useState<CodePhase>("idle");
  const [codeAttempt, setCodeAttempt] = useState(0);
  const [staleCode, setStaleCode] = useState<CodeFormValues | null>(null);
  const [settle, setSettle] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [passwordPhase, setPasswordPhase] = useState<PasswordPhase>("idle");
  const [stalePassword, setStalePassword] = useState<PasswordFormValues | null>(null);
  const lockSeconds = useAuthLockout({ sync: true });
  const locked = lockSeconds > 0;

  useEffect(() => {
    if (!settle) return;
    const timer = window.setTimeout(() => setSettle(false), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [settle]);

  const searchParams = new URLSearchParams(location.search);
  const queryEmail = (searchParams.get("email") ?? "").trim();
  const queryCode = (searchParams.get("code") ?? "").trim();
  const isInvite = searchParams.get("mode") === "invite" || searchParams.get("type") === "invite";

  const prefillEmail = ((location.state as { email?: string } | null)?.email || queryEmail).trim();

  const codeForm = useForm<CodeFormValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: {
      email: prefillEmail,
      code: /^\d{6}$/.test(queryCode) ? queryCode : "",
    },
  });

  useEffect(() => {
    if (prefillEmail) {
      codeForm.setValue("email", prefillEmail);
    }
    if (/^\d{6}$/.test(queryCode)) {
      codeForm.setValue("code", queryCode);
    }
  }, [prefillEmail, queryCode, codeForm]);

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const newPassword = useWatch({ control: passwordForm.control, name: "newPassword" }) ?? "";
  const confirmPassword = useWatch({ control: passwordForm.control, name: "confirmPassword" }) ?? "";
  const strength = evaluatePassword(newPassword);
  const missingRules = strength.rules.length - strength.score;
  const passwordsMismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;

  useEffect(() => {
    if (step !== "code" || resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, resendCooldown]);

  function codeFieldState(field: keyof CodeFormValues): FieldState {
    const { errors, touchedFields } = codeForm.formState;
    if (errors[field]) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  async function handleResendCode() {
    if (locked) return;
    const email = codeForm.getValues("email");
    if (!email) {
      setToast({ message: "Ingresa tu correo para reenviar el código", variant: "error" });
      return;
    }

    setToast(null);
    setIsResending(true);
    try {
      await authApi.forgotPassword({ email });
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setToast({ message: `Reenviamos el código a ${email}`, variant: "success" });
    } catch (err) {
      if (isAuthLockout(err)) {
        authLockout.lockFor(err.retryAfterSeconds, email);
        return;
      }
      setToast({
        message: err instanceof ApiError ? err.message : "No se pudo reenviar el código",
        variant: "error",
      });
    } finally {
      setIsResending(false);
    }
  }

  async function onSubmitCode(values: CodeFormValues) {
    if (locked) return;
    setToast(null);
    setAnnouncement("");
    try {
      await authApi.verifyResetCode(values);
      setCodePhase("verified");
      setAnnouncement("Código verificado. Ahora crea tu nueva contraseña.");
      await new Promise((resolve) => setTimeout(resolve, CONFIRM_HOLD_MS));
      setVerified(values);
      setStep("password");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setStaleCode(values);
      if (isAuthLockout(err)) {
        authLockout.lockFor(err.retryAfterSeconds, values.email);
        setAnnouncement("Acceso bloqueado temporalmente por demasiados intentos fallidos.");
        return;
      }
      if (status === 429) {
        setCodePhase("limited");
        setAnnouncement("Demasiados intentos. Espera unos minutos antes de volver a intentarlo.");
        return;
      }
      if (status !== 400) {
        setCodePhase("failed");
        setAnnouncement("No se pudo verificar el código. Revisa tu conexión y vuelve a intentarlo.");
        return;
      }
      const next = codeAttempt + 1;
      setCodeAttempt(next);
      setCodePhase("wrong");
      setAnnouncement(
        next === 1
          ? "Código incorrecto. Estás en el primer dígito."
          : "Sigue incorrecto. Puedes pedir un código nuevo.",
      );
      setSettle(true);
      setShakeKey((k) => k + 1);
    }
  }

  function rechargeCode() {
    if (codePhase === "idle" || codePhase === "verified" || !staleCode) return;
    const { email, code } = codeForm.getValues();
    if (email === staleCode.email && code === staleCode.code) return;
    setCodePhase("idle");
    setAnnouncement("");
  }

  async function onSubmitPassword(values: PasswordFormValues) {
    if (!verified || locked) return;

    setAnnouncement("");
    try {
      await authApi.resetPassword({ ...verified, newPassword: values.newPassword });
      setStep("done");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      const code = err instanceof ApiError ? err.code : undefined;
      setStalePassword(values);
      if (isAuthLockout(err)) {
        authLockout.lockFor(err.retryAfterSeconds, verified.email);
        setAnnouncement("Acceso bloqueado temporalmente por demasiados intentos fallidos.");
        return;
      }
      setSettle(true);
      if (status === 429) {
        setPasswordPhase("limited");
        setAnnouncement("Demasiados intentos. Espera unos minutos antes de volver a intentarlo.");
        return;
      }
      if (status === 400 && code !== "weak_password") {
        setPasswordPhase("expired");
        setAnnouncement("El código ya no es válido. Vuelve a ingresar el código o pide uno nuevo.");
        return;
      }
      setPasswordPhase("failed");
      setAnnouncement("No se pudo actualizar la contraseña. Revisa tu conexión y vuelve a intentarlo.");
    }
  }

  function rechargePassword() {
    if (passwordPhase === "idle" || !stalePassword) return;
    const current = passwordForm.getValues();
    if (
      current.newPassword === stalePassword.newPassword &&
      current.confirmPassword === stalePassword.confirmPassword
    ) {
      return;
    }
    setPasswordPhase("idle");
    setAnnouncement("");
  }

  let passwordTone: ButtonTone = "primary";
  let passwordToneLabel: string | undefined;
  if (locked) {
    passwordTone = "ink";
    passwordToneLabel = "Acceso bloqueado";
  } else if (passwordPhase !== "idle") {
    passwordTone = "ink";
    passwordToneLabel = passwordToneLabels[passwordPhase];
  } else if (newPassword && missingRules > 0) {
    passwordTone = "ink";
    passwordToneLabel = missingRules === 1 ? "Falta 1 requisito" : `Faltan ${missingRules} requisitos`;
  } else if (passwordsMismatch) {
    passwordTone = "ink";
    passwordToneLabel = "No coinciden";
  }

  if (step === "done") {
    return (
      <AuthLayout
        title={isInvite ? "Cuenta activada" : "Contraseña actualizada"}
        subtitle={
          isInvite
            ? "Tu contraseña se configuró correctamente."
            : "Tu contraseña se restableció correctamente."
        }
      >
        <ResetSuccess onDone={() => navigate("/login", { replace: true })} />
      </AuthLayout>
    );
  }

  if (step === "password") {
    return (
      <AuthLayout
        settle={settle}
        title={isInvite ? "Crear contraseña" : "Nueva contraseña"}
        subtitle={
          isInvite
            ? `Configura tu contraseña de acceso para ${verified?.email}`
            : `Código verificado para ${verified?.email}`
        }
      >
        <form
          onSubmit={passwordForm.handleSubmit(onSubmitPassword)}
          noValidate
          className="flex flex-col gap-3.5"
        >
          {locked && <AuthLockNotice seconds={lockSeconds} />}

          <PasswordField
            label={isInvite ? "Contraseña" : "Nueva contraseña"}
            autoComplete="new-password"
            autoFocus
            required
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register("newPassword")}
            onChange={(e) => {
              passwordForm.register("newPassword").onChange(e);
              rechargePassword();
            }}
          />
          <PasswordField
            label="Confirmar contraseña"
            autoComplete="new-password"
            required
            error={
              passwordsMismatch
                ? "Las contraseñas no coinciden"
                : passwordForm.formState.errors.confirmPassword?.message
            }
            {...passwordForm.register("confirmPassword")}
            onChange={(e) => {
              passwordForm.register("confirmPassword").onChange(e);
              rechargePassword();
            }}
          />

          <PasswordStrength value={newPassword} className="-mt-0.5" />

          <Button
            type="submit"
            isLoading={passwordForm.formState.isSubmitting}
            disabled={locked}
            tone={passwordTone}
            toneLabel={passwordToneLabel}
            className="mt-1 w-full"
          >
            {passwordForm.formState.isSubmitting
              ? isInvite
                ? "Activando cuenta…"
                : "Actualizando…"
              : isInvite
                ? "Activar cuenta"
                : "Actualizar contraseña"}
          </Button>

          <p role="status" aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </form>

        <div className="mt-7 flex justify-center border-t border-line pt-6">
          <button
            type="button"
            onClick={() => {
              setToast(null);
              setCodePhase("idle");
              setPasswordPhase("idle");
              setStep("code");
            }}
            className={authBackLinkClass}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver a ingresar el código
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      settle={settle}
      title={isInvite ? "Activar cuenta" : "Restablecer contraseña"}
      subtitle={
        prefillEmail
          ? isInvite
            ? `Ingresa el código de 6 dígitos enviado a ${prefillEmail}`
            : `Enviamos un código de 6 dígitos a ${prefillEmail}`
          : isInvite
            ? "Ingresa el código de 6 dígitos que recibiste en tu correo de invitación"
            : "Ingresa el código de 6 dígitos que recibiste por correo"
      }
    >
      {locked && <AuthLockNotice seconds={lockSeconds} className="mb-3.5" />}

      {!locked && toast && (
        <Alert variant={toast.variant === "success" ? "success" : "error"} className="mb-3.5">
          {toast.message}
        </Alert>
      )}

      <form onSubmit={codeForm.handleSubmit(onSubmitCode)} noValidate className="flex flex-col gap-3.5">
        {prefillEmail ? (
          <input type="hidden" {...codeForm.register("email")} />
        ) : (
          <TextField
            size="sm"
            label="Correo corporativo"
            placeholder="nombre@plastifar.com"
            type="email"
            inputMode="email"
            autoComplete="username"
            required
            state={codeFieldState("email")}
            error={codeForm.formState.errors.email?.message}
            {...codeForm.register("email")}
            onChange={(e) => {
              codeForm.register("email").onChange(e);
              rechargeCode();
            }}
          />
        )}

        <div>
          <p className="mb-2 font-heading text-[11.5px] font-semibold text-faint">Código de verificación</p>
          <Controller
            control={codeForm.control}
            name="code"
            render={({ field, fieldState }) => (
              <OtpCodeInput
                value={field.value ?? ""}
                onChange={(value) => {
                  field.onChange(value);
                  rechargeCode();
                }}
                error={fieldState.error?.message}
                invalid={codePhase === "wrong"}
                success={codePhase === "verified"}
                shakeKey={shakeKey}
                autoFocus
              />
            )}
          />

          <div className="mt-3 text-center text-[12.5px] text-subtle">
            <p>
              {resendCooldown > 0 ? (
                <>
                  Reenviar código en{" "}
                  <span className="font-medium tabular-nums text-ink">
                    {String(Math.floor(resendCooldown / 60)).padStart(2, "0")}:
                    {String(resendCooldown % 60).padStart(2, "0")}
                  </span>
                </>
              ) : (
                <>
                  {codePhase !== "wrong" && "¿No recibiste el código? "}
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={isResending || locked}
                    className="rounded-md font-medium text-brand-red-dark underline-offset-2 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isResending ? "Reenviando…" : "Reenviar código"}
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        <Button
          type="submit"
          isLoading={codeForm.formState.isSubmitting}
          disabled={locked}
          tone={locked ? "ink" : codePhase === "idle" ? "primary" : codePhase === "verified" ? "success" : "ink"}
          toneLabel={locked ? "Acceso bloqueado" : codePhase === "idle" ? undefined : codeToneLabels[codePhase]}
          className="mt-1 w-full"
        >
          {codeForm.formState.isSubmitting
            ? "Verificando…"
            : isInvite
              ? "Verificar código y continuar"
              : "Verificar código"}
        </Button>

        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </form>

      <div className="mt-7 flex justify-center border-t border-line pt-6">
        <Link to="/login" className={authBackLinkClass}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver a iniciar sesión
        </Link>
      </div>
    </AuthLayout>
  );
}
