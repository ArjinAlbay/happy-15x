import Image from "next/image";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { Github } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser, signIn } from "@/lib/auth";

const ERROR_MESSAGES: Record<string, string> = {
  NotInvited:
    "Bu GitHub hesabı henüz happy-15x katılımcı listesinde yer almıyor. GitHub hesabı kurup kullanıcı adınızı mentöre iletin.",
  AccountPaused:
    "Hesabın şu anda duraklatılmış durumda. Devam etmek için yöneticiye ulaş.",
  OAuthAccountNotLinked:
    "GitHub hesabı eşleştirilemedi. Lütfen tekrar dene.",
  Configuration:
    "GitHub OAuth ayarları henüz tamamlanmamış (.env dosyasındaki AUTH_GITHUB_ID ve AUTH_GITHUB_SECRET değerlerini kontrol et).",
};

export default async function LoginPage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === Role.ADMIN ? "/admin" : "/dashboard");
  }

  const { error } = await props.searchParams;
  const errorMessage = error
    ? ERROR_MESSAGES[error] ?? "Giriş sırasında bir hata oluştu. Lütfen tekrar dene."
    : null;

  const isGithubConfigured = Boolean(
    process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET,
  );

  async function handleGithubSignIn() {
    "use server";
    await signIn("github", { redirectTo: "/" });
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12 bg-canvas">
      <div className="w-full max-w-md bg-panel border border-line rounded-xl p-8">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Image
              src="/hhs-logo.svg"
              alt="Happy Hacking Space"
              width={56}
              height={46}
              priority
            />
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                happy-15x
              </h1>
              <p className="text-sm text-ink-muted">
                Happy Hacking Space yazılım eğitimi paneli
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <p className="text-sm leading-relaxed text-ink-muted mb-6">
          Haftalık ilerlemeni işaretlemek, kısa raporlarını paylaşmak ve takımının{" "}
          <span className="font-mono text-xs text-ink">happyhackingspace</span>{" "}
          projesini takip etmek için GitHub hesabınla giriş yap.
        </p>

        {errorMessage && (
          <div className="mb-6 rounded-lg border border-status-alert/30 bg-status-alert/5 px-4 py-3 text-sm text-status-alert">
            {errorMessage}
          </div>
        )}

        {!isGithubConfigured && (
          <div className="mb-6 rounded-lg border border-status-wait/30 bg-brand-yellow/20 px-4 py-3 text-xs text-ink leading-relaxed">
            Kurulum notu: GitHub ile girişi etkinleştirmek için{" "}
            <code className="font-mono">.env</code> içine{" "}
            <code className="font-mono">AUTH_GITHUB_ID</code>,{" "}
            <code className="font-mono">AUTH_GITHUB_SECRET</code> ve{" "}
            <code className="font-mono">ADMIN_GITHUB_USERNAMES</code> ekleyin.
          </div>
        )}

        <form action={handleGithubSignIn}>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg bg-brand-yellow hover:bg-brand-yellowHover text-brand-ink font-semibold text-sm px-5 py-3 border border-ink/15 transition-colors"
          >
            <Github className="w-4 h-4" />
            GitHub ile Giriş Yap
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-line text-xs text-ink-muted">
          Sisteme giriş için GitHub hesabı kurup kullanıcı adınızı mentöre iletin.
        </div>
      </div>
    </main>
  );
}
