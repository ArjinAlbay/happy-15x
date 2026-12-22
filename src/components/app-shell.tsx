import Image from "next/image";
import Link from "next/link";
import { Role } from "@prisma/client";
import {
  BookOpen,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Users,
} from "lucide-react";
import { signOut } from "@/lib/auth";
import { NavLink } from "./nav-link";

interface AppShellProps {
  user: {
    name: string | null;
    githubUsername: string;
    avatarUrl: string | null;
    role: Role;
  };
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const isAdmin = user.role === Role.ADMIN;

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas">
      <aside className="w-full md:w-60 md:min-h-screen bg-panel border-b md:border-b-0 md:border-r border-line flex flex-col justify-between shrink-0">
        <div>
          <div className="px-5 py-5 border-b border-line flex items-center justify-between md:justify-start gap-3">
            <Link href={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-3">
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
                  {isAdmin ? "Yönetici" : "Katılımcı"}
                </div>
              </div>
            </Link>
          </div>

          <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
            {isAdmin ? (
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
                <NavLink href="/admin/curriculum">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Müfredat & AI</span>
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
              </>
            )}
          </nav>
        </div>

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
              <div className="w-7 h-7 rounded-full bg-brand-yellow text-ink text-xs font-semibold flex items-center justify-center shrink-0">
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
      </aside>

      <main className="flex-1 min-w-0 px-5 py-7 md:px-10 md:py-9">
        <div className="max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
