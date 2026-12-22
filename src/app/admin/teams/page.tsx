import { AdminTeamsClient } from "@/components/admin-teams";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function AdminTeamsPage() {
  const githubOrg = process.env.GITHUB_ORG ?? "happyhackingspace";

  const teams = await prisma.team.findMany({
    include: {
      members: {
        select: { id: true, githubUsername: true, name: true },
        orderBy: { githubUsername: "asc" },
      },
      githubEvents: {
        orderBy: { occurredAt: "desc" },
        take: 8,
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Takımlar & GitHub
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Projeler <span className="font-mono text-xs text-ink">{githubOrg}</span>{" "}
          organizasyonunda tutulur. Webhook URL:{" "}
          <code className="font-mono text-xs text-ink">/api/webhooks/github</code>
        </p>
      </header>

      <AdminTeamsClient
        githubOrg={githubOrg}
        teams={teams.map((t) => ({
          id: t.id,
          name: t.name,
          projectName: t.projectName,
          description: t.description,
          githubRepo: t.githubRepo,
          demoUrl: t.demoUrl,
          members: t.members,
          recentEvents: t.githubEvents.map((ev) => ({
            id: ev.id,
            eventType: ev.eventType,
            title: ev.title,
            url: ev.url,
            authorLogin: ev.authorLogin,
            occurredAtLabel: formatDateTimeTR(ev.occurredAt),
          })),
        }))}
      />
    </div>
  );
}
