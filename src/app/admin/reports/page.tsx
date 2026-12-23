import { AdminReportsClient } from "@/components/admin-reports";
import { formatDateTimeTR, formatWeekRangeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getUserDisplayName, getUserHandle } from "@/lib/user-handle";

export default async function AdminReportsPage() {
  const reports = await prisma.report.findMany({
    include: {
      user: {
        select: {
          name: true,
          username: true,
          githubUsername: true,
          team: { select: { name: true } },
        },
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Raporlar
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Katılımcıların haftalık raporları. Dilediğine kısa not bırakıp incelendi olarak işaretleyebilirsin.
        </p>
      </header>

      <AdminReportsClient
        reports={reports.map((r) => ({
          id: r.id,
          weekLabel: formatWeekRangeTR(r.weekStart),
          title: r.title,
          content: r.content,
          links: r.links,
          blockers: r.blockers,
          adminNote: r.adminNote,
          status: r.status,
          createdAtLabel: formatDateTimeTR(r.createdAt),
          authorName: getUserDisplayName(r.user),
          authorGithub: getUserHandle(r.user),
          teamName: r.user.team?.name ?? null,
        }))}
      />
    </div>
  );
}
