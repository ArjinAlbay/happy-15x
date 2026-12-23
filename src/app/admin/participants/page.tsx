import { ProgressStatus } from "@prisma/client";
import { AdminParticipantsClient } from "@/components/admin-participants";
import { getAppProfile } from "@/config/profile";
import { formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getUserHandle } from "@/lib/user-handle";

export default async function AdminParticipantsPage() {
  const profile = getAppProfile();
  const githubSync = profile.features.githubSync;

  const [teams, users, totalLearningItems] = await Promise.all([
    prisma.team.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        githubUsername: true,
        name: true,
        role: true,
        status: true,
        teamId: true,
        personalRepoUrl: true,
        statusNote: true,
        lastActiveAt: true,
        progress: {
          where: { status: ProgressStatus.COMPLETED },
          select: { id: true },
        },
        _count: {
          select: { reports: true, githubEvents: true },
        },
      },
      orderBy: [{ role: "asc" }, { username: "asc" }, { githubUsername: "asc" }],
    }),
    prisma.learningItem.count(),
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Katılımcılar
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          {profile.copy.participantsSubtitle}
        </p>
      </header>

      <AdminParticipantsClient
        authMode={profile.auth.credentialsEnabled ? "credentials" : "github"}
        githubSyncEnabled={githubSync}
        teams={teams}
        totalLearningItems={totalLearningItems}
        users={users.map((u) => ({
          id: u.id,
          handle: getUserHandle(u),
          githubUsername: u.githubUsername,
          name: u.name,
          role: u.role,
          status: u.status,
          teamId: u.teamId,
          personalRepoUrl: u.personalRepoUrl,
          statusNote: u.statusNote,
          lastActiveLabel: formatDateTR(u.lastActiveAt),
          reportsCount: u._count.reports,
          completedLearningCount: u.progress.length,
          githubEventsCount: u._count.githubEvents,
        }))}
      />
    </div>
  );
}
