import Image from "next/image";
import { ExternalLink, GitBranch } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function TeamPage() {
  const user = await requireUser();

  if (!user.teamId) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-ink">Takımım</h1>
        <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
          Henüz bir takıma atanmadın. Program yöneticisi seni takımına eklediğinde projen ve GitHub hareketlerin burada görünecek.
        </div>
      </div>
    );
  }

  const team = await prisma.team.findUnique({
    where: { id: user.teamId },
    include: {
      members: {
        select: {
          id: true,
          name: true,
          githubUsername: true,
          avatarUrl: true,
          personalRepoUrl: true,
        },
        orderBy: { githubUsername: "asc" },
      },
      githubEvents: {
        orderBy: { occurredAt: "desc" },
        take: 30,
      },
    },
  });

  if (!team) {
    return null;
  }

  return (
    <div className="space-y-8">
      <header className="pb-5 border-b border-line flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {team.name} — {team.projectName}
          </h1>
          {team.description && (
            <p className="text-sm text-ink-muted mt-1">{team.description}</p>
          )}
        </div>

        {team.githubRepo && (
          <a
            href={`https://github.com/${team.githubRepo}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-panel hover:bg-brand-yellow/30 border border-line px-3.5 py-2 text-xs font-mono text-ink transition-colors self-start sm:self-auto"
          >
            <GitBranch className="w-3.5 h-3.5" />
            {team.githubRepo}
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </header>

      <section className="bg-panel border border-line rounded-xl p-5">
        <h2 className="font-display text-base font-semibold text-ink mb-4">
          Takım Arkadaşların ({team.members.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {team.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-canvas border border-line"
            >
              {member.avatarUrl ? (
                <Image
                  src={member.avatarUrl}
                  alt={member.githubUsername}
                  width={36}
                  height={36}
                  className="rounded-full border border-line"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-brand-yellow text-brand-ink text-xs font-semibold flex items-center justify-center">
                  {member.githubUsername.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-medium text-ink truncate">
                  {member.name ?? member.githubUsername}
                </div>
                <a
                  href={`https://github.com/${member.githubUsername}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-ink-muted hover:underline"
                >
                  @{member.githubUsername}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-panel border border-line rounded-xl p-5">
        <h2 className="font-display text-base font-semibold text-ink mb-4">
          Son GitHub Hareketleri (happyhackingspace)
        </h2>

        {team.githubEvents.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Bu repo için henüz senkronize edilmiş commit, PR veya issue yok.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {team.githubEvents.map((ev) => (
              <li
                key={ev.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-canvas border border-line text-ink-muted shrink-0">
                    {ev.eventType}
                  </span>
                  <a
                    href={ev.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink hover:underline truncate"
                  >
                    {ev.title}
                  </a>
                </div>
                <div className="text-xs text-ink-muted shrink-0">
                  {ev.authorLogin ? `@${ev.authorLogin} · ` : ""}
                  {formatDateTimeTR(ev.occurredAt)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
