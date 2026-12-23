import { AdminTeamsClient } from "@/components/admin-teams";
import { getAppProfile } from "@/config/profile";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getUserHandle } from "@/lib/user-handle";

export default async function AdminTeamsPage() {
  const profile = getAppProfile();
  const githubSync = profile.features.githubSync;
  const githubOrg = process.env.GITHUB_ORG ?? "happyhackingspace";

  const teams = await prisma.team.findMany({
    include: {
      members: {
        select: { id: true, username: true, githubUsername: true, name: true },
        orderBy: [{ name: "asc" }, { username: "asc" }, { githubUsername: "asc" }],
      },
      ...(githubSync
        ? {
            githubEvents: {
              orderBy: { occurredAt: "desc" as const },
              take: 8,
            },
          }
        : {}),
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          {profile.copy.teamsPageTitle}
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          {githubSync ? (
            <>
              Projeler <span className="font-mono text-xs text-ink">{githubOrg}</span>{" "}
              organizasyonunda tutulur. Webhook URL:{" "}
              <code className="font-mono text-xs text-ink">/api/webhooks/github</code>
            </>
          ) : (
            profile.copy.teamsPageSubtitle
          )}
        </p>
      </header>

      <AdminTeamsClient
        githubSyncEnabled={githubSync}
        githubOrg={githubOrg}
        projectPlaceholder={profile.copy.projectPlaceholder}
        teams={teams.map((t) => {
          const events =
            "githubEvents" in t && Array.isArray(t.githubEvents)
              ? t.githubEvents
              : [];

          return {
            id: t.id,
            name: t.name,
            projectName: t.projectName,
            description: t.description,
            githubRepo: t.githubRepo,
            demoUrl: t.demoUrl,
            members: t.members.map((m) => ({
              id: m.id,
              handle: getUserHandle(m),
              name: m.name,
            })),
            recentEvents: events.map((ev) => ({
              id: ev.id,
              eventType: ev.eventType,
              title: ev.title,
              url: ev.url,
              authorLogin: ev.authorLogin,
              occurredAtLabel: formatDateTimeTR(ev.occurredAt),
            })),
          };
        })}
      />
    </div>
  );
}
