import { ProgressStatus } from "@prisma/client";
import { AdminParticipantsClient } from "@/components/admin-participants";
import { formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function AdminParticipantsPage() {
  const [teams, users, totalLearningItems] = await Promise.all([
    prisma.team.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      include: {
        progress: {
          where: { status: ProgressStatus.COMPLETED },
          select: { id: true },
        },
        _count: {
          select: { reports: true, githubEvents: true },
        },
      },
      orderBy: [{ role: "asc" }, { githubUsername: "asc" }],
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
          Eklediğin GitHub kullanıcı adları doğrudan GitHub ile giriş yapabilir. Takım lideri rolü olmadan her takım 3 kişiden oluşur.
        </p>
      </header>

      <AdminParticipantsClient
        teams={teams}
        totalLearningItems={totalLearningItems}
        users={users.map((u) => ({
          id: u.id,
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
