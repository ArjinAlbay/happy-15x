"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import {
  checkLoginRateLimit,
  extractClientIp,
} from "@/lib/login-rate-limit";

export interface CredentialsLoginState {
  error: string | null;
}

export async function credentialsLoginAction(
  _prevState: CredentialsLoginState,
  formData: FormData,
): Promise<CredentialsLoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Kullanıcı adı ve şifre gereklidir." };
  }

  const reqHeaders = await headers();
  const clientIp = extractClientIp(reqHeaders);
  const rateCheck = await checkLoginRateLimit(username, clientIp);
  if (!rateCheck.allowed) {
    return {
      error: `Çok fazla başarısız giriş denemesi yapıldı. Lütfen ${rateCheck.retryAfterMinutes} dakika sonra tekrar deneyin.`,
    };
  }

  try {
    await signIn("credentials", {
      username,
      password,
      redirectTo: "/",
    });
    return { error: null };
  } catch (err) {
    if (err instanceof AuthError) {
      if (err.type === "CredentialsSignin") {
        return { error: "Kullanıcı adı veya şifre hatalı." };
      }
      return { error: "Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin." };
    }
    throw err;
  }
}
