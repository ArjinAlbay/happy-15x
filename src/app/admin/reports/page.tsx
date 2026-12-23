import { AdminReportsClient } from "@/components/admin-reports";
import { parseCurriculumTitle } from "@/lib/curriculum-ui";
import { formatDateTimeTR, formatWeekRangeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
} from "@/lib/user-handle";

export default async function AdminReportsPage() {
  const [reports, teams, learningItems] = await Promise.all([
    prisma.report.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            githubUsername: true,
            avatarUrl: true,
            team: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 150,
    }),
    prisma.team.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.learningItem.findMany({
      select: {
        id: true,
        title: true,
        track: { select: { title: true } },
      },
    }),
  ]);

  const itemLabelById = new Map(
    learningItems.map((it) => [
      it.id,
      `${it.track.title}: ${parseCurriculumTitle(it.title).label}`,
    ]),
  );

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Raporlar
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Katılımcıların haftalık raporlarını incele, istersen kısa geri bildirim bırak. İncelenen raporlar bekleyen kuyruğundan otomatik çıkar.
        </p>
      </header>

      <AdminReportsClient
        teams={teams}
        reports={reports.map((r) => ({
          id: r.id,
          weekLabel: formatWeekRangeTR(r.weekStart),
          title: r.title,
          content: r.content,
          completedItemLabels: r.completedItemIds
            .map((id) => itemLabelById.get(id))
            .filter((x): x is string => Boolean(x)),
          links: r.links,
          blockers: r.blockers,
          adminNote: r.adminNote,
          status: r.status,
          createdAtLabel: formatDateTimeTR(r.createdAt),
          reviewedAtLabel: r.reviewedAt ? formatDateTimeTR(r.reviewedAt) : null,
          authorId: r.user.id,
          authorName: getUserDisplayName(r.user),
          authorHandle: getUserHandle(r.user),
          authorInitials: getUserInitials(r.user, 2),
          authorAvatarUrl: r.user.avatarUrl,
          teamId: r.user.team?.id ?? null,
          teamName: r.user.team?.name ?? null,
        }))}
      />
    </div>
  );
}
