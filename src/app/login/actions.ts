"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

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
