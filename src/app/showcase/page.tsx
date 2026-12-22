import Image from "next/image";
import { ExternalLink, GitBranch, Globe } from "lucide-react";
import { formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ShowcasePage() {
  const teams = await prisma.team.findMany({
    include: {
      members: {
        select: {
          id: true,
          name: true,
          githubUsername: true,
          avatarUrl: true,
        },
        orderBy: { githubUsername: "asc" },
      },
      githubEvents: {
        orderBy: { occurredAt: "desc" },
        take: 1,
        select: { occurredAt: true },
      },
      _count: {
        select: { githubEvents: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Proje Vitrini
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          happy-15x takımlarının <span className="font-mono text-xs text-ink">happyhackingspace</span>{" "}
          üzerinde geliştirdiği spor projeleri ve canlı demoları.
        </p>
      </header>

      {teams.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
          Henüz vitrinde gösterilecek takım projesi eklenmedi.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {teams.map((team) => (
            <article
              key={team.id}
              className="bg-panel border border-line rounded-xl p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-ink-muted">
                      {team.name}
                    </div>
                    <h2 className="font-display text-lg font-bold text-ink mt-0.5">
                      {team.projectName}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-canvas border border-line text-ink-muted shrink-0">
                    {team._count.githubEvents} GH olay
                  </span>
                </div>

                {team.description ? (
                  <p className="text-sm text-ink-muted leading-relaxed">
                    {team.description}
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted italic">
                    Proje açıklaması yakında eklenecek.
                  </p>
                )}

                {team.members.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {team.members.map((m) => (
                      <a
                        key={m.id}
                        href={`https://github.com/${m.githubUsername}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-line pl-1 pr-2.5 py-0.5 text-xs text-ink hover:border-ink/40 transition-colors"
                      >
                        {m.avatarUrl ? (
                          <Image
                            src={m.avatarUrl}
                            alt={m.githubUsername}
                            width={18}
                            height={18}
                            className="rounded-full"
                          />
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-brand-yellow text-brand-ink text-[9px] font-bold flex items-center justify-center">
                            {m.githubUsername.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <span className="font-mono text-[11px]">
                          @{m.githubUsername}
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {team.demoUrl && (
                    <a
                      href={team.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink text-xs font-semibold px-3 py-1.5 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Canlı Demo
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {team.githubRepo && (
                    <a
                      href={`https://github.com/${team.githubRepo}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-ink/40 text-ink text-xs font-mono px-3 py-1.5 transition-colors"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      GitHub
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {team.githubEvents[0] && (
                  <span className="text-[11px] text-ink-muted">
                    Son: {formatDateTR(team.githubEvents[0].occurredAt)}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
