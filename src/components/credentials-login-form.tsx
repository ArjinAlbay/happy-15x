"use client";

import { useActionState } from "react";
import { LogIn } from "lucide-react";
import {
  credentialsLoginAction,
  type CredentialsLoginState,
} from "@/app/login/actions";

const initialState: CredentialsLoginState = { error: null };

export function CredentialsLoginForm() {
  const [state, formAction, pending] = useActionState(
    credentialsLoginAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="rounded-lg border border-status-alert/30 bg-status-alert/5 px-4 py-3 text-sm text-status-alert">
          {state.error}
        </div>
      )}

      <label className="block">
        <span className="text-xs font-medium text-ink">Kullanıcı Adı</span>
        <input
          type="text"
          name="username"
          required
          autoComplete="username"
          autoFocus
          placeholder="kullaniciadi"
          className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm font-mono text-ink placeholder:text-ink-muted/70"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-ink">Şifre</span>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70"
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink font-semibold text-sm px-5 py-3 transition-colors disabled:opacity-60"
      >
        <LogIn className="w-4 h-4" />
        {pending ? "Giriş yapılıyor..." : "Giriş Yap"}
      </button>
    </form>
  );
}
