import { Role } from "@prisma/client";
import { AdminTeamsClient } from "@/components/admin-teams";
import { getAppProfile } from "@/config/profile";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
} from "@/lib/user-handle";

export default async function AdminTeamsPage() {
  const profile = getAppProfile();
  const githubSync = profile.features.githubSync;
  const githubOrg = process.env.GITHUB_ORG ?? "happyhackingspace";

  const [teams, unassignedCount] = await Promise.all([
    prisma.team.findMany({
      include: {
        members: {
          select: {
            id: true,
            username: true,
            githubUsername: true,
            name: true,
            avatarUrl: true,
            status: true,
            _count: { select: { reports: true } },
          },
          orderBy: [
            { name: "asc" },
            { username: "asc" },
            { githubUsername: "asc" },
          ],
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
    }),
    prisma.user.count({
      where: { role: Role.PARTICIPANT, teamId: null },
    }),
  ]);

  const sortedTeams = [...teams].sort((a, b) =>
    a.name.localeCompare(b.name, "tr", { numeric: true, sensitivity: "base" }),
  );

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          {profile.copy.teamsPageTitle}
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          {githubSync ? (
            <>
              Takımları, proje detaylarını ve üyeleri yönet. Projeler{" "}
              <span className="font-mono text-xs text-ink">{githubOrg}</span>{" "}
              organizasyonunda tutulur; webhook:{" "}
              <code className="font-mono text-xs text-ink">
                /api/webhooks/github
              </code>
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
        unassignedCount={unassignedCount}
        teams={sortedTeams.map((t) => {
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
              displayName: getUserDisplayName(m),
              handle: getUserHandle(m),
              initials: getUserInitials(m, 2),
              avatarUrl: m.avatarUrl,
              status: m.status,
              reportsCount: m._count.reports,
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
