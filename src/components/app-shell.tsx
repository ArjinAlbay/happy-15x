import Image from "next/image";
import Link from "next/link";
import { Role } from "@prisma/client";
import {
  ArrowLeftRight,
  BookMarked,
  BookOpen,
  Calendar,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { signOut } from "@/lib/auth";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";

interface AppShellProps {
  user: {
    name: string | null;
    githubUsername: string;
    avatarUrl: string | null;
    role: Role;
  };
  viewMode?: "admin" | "participant";
  children: React.ReactNode;
}

export function AppShell({ user, viewMode, children }: AppShellProps) {
  const isAdminUser = user.role === Role.ADMIN;
  const activeMode =
    isAdminUser && viewMode ? viewMode : isAdminUser ? "admin" : "participant";
  const showAdminNav = isAdminUser && activeMode === "admin";

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas">
      <aside className="w-full md:w-60 md:sticky md:top-0 md:h-screen md:overflow-y-auto bg-panel border-b md:border-b-0 md:border-r border-line flex flex-col justify-between shrink-0">
        <div>
          <div className="px-5 py-5 border-b border-line flex items-center justify-between md:justify-start gap-3">
            <Link href={showAdminNav ? "/admin" : "/dashboard"} className="flex items-center gap-3">
              <Image
                src="/hhs-logo.svg"
                alt="Happy Hacking Space"
                width={38}
                height={31}
                priority
              />
              <div>
                <div className="font-display font-bold text-base leading-tight text-ink">
                  happy-15x
                </div>
                <div className="text-xs text-ink-muted">
                  {showAdminNav
                    ? "Yönetici"
                    : isAdminUser
                      ? "Katılımcı görünümü"
                      : "Katılımcı"}
                </div>
              </div>
            </Link>
          </div>

          <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
            {showAdminNav ? (
              <>
                <NavLink href="/admin" exact>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Yönetim Özeti</span>
                </NavLink>
                <NavLink href="/admin/participants">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Katılımcılar</span>
                </NavLink>
                <NavLink href="/admin/reports">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Raporlar</span>
                </NavLink>
                <NavLink href="/admin/teams">
                  <GitBranch className="w-4 h-4 shrink-0" />
                  <span>Takımlar & GitHub</span>
                </NavLink>
                <NavLink href="/admin/meetings">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>Toplantılar</span>
                </NavLink>
                <NavLink href="/admin/curriculum">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Müfredat & AI</span>
                </NavLink>
                <NavLink href="/resources">
                  <BookMarked className="w-4 h-4 shrink-0" />
                  <span>Kaynaklar</span>
                </NavLink>
                <NavLink href="/showcase">
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>Proje Vitrini</span>
                </NavLink>
              </>
            ) : (
              <>
                <NavLink href="/dashboard" exact>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Genel Bakış</span>
                </NavLink>
                <NavLink href="/learning">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Eğitimlerim</span>
                </NavLink>
                <NavLink href="/reports">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Raporlarım</span>
                </NavLink>
                <NavLink href="/team">
                  <GitBranch className="w-4 h-4 shrink-0" />
                  <span>Takımım</span>
                </NavLink>
                <NavLink href="/resources">
                  <BookMarked className="w-4 h-4 shrink-0" />
                  <span>Kaynaklar</span>
                </NavLink>
                <NavLink href="/showcase">
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>Proje Vitrini</span>
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div>
          {isAdminUser && (
            <div className="px-3 pb-3">
              <Link
                href={showAdminNav ? "/dashboard" : "/admin"}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-canvas hover:bg-brand-yellow/35 text-ink text-xs font-medium px-3 py-2 transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {showAdminNav ? "Katılımcı Panelini Gör" : "Admin Paneline Dön"}
                </span>
              </Link>
            </div>
          )}

          <div className="p-4 border-t border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt={user.githubUsername}
                width={30}
                height={30}
                className="rounded-full border border-line shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-brand-yellow text-brand-ink text-xs font-semibold flex items-center justify-center shrink-0">
                {user.githubUsername.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink truncate">
                {user.name ?? user.githubUsername}
              </div>
              <div className="text-[11px] font-mono text-ink-muted truncate">
                @{user.githubUsername}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <ThemeToggle />
            <form action={handleSignOut}>
              <button
                type="submit"
                title="Çıkış yap"
                className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-5 py-7 md:px-10 md:py-9">
        <div className="max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
