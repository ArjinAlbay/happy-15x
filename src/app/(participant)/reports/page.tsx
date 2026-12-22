import { ProgressStatus } from "@prisma/client";
import { ReportComposer } from "@/components/report-composer";
import { requireUser } from "@/lib/auth";
import { formatDateTimeTR, formatWeekRangeTR, getWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ReportsPage() {
  const user = await requireUser();
  const weekStart = getWeekStart();

  const [completedProgress, recentEvents, reports] = await Promise.all([
    prisma.learningProgress.findMany({
      where: { userId: user.id, status: ProgressStatus.COMPLETED },
      include: {
        item: {
          include: { track: { select: { title: true } } },
        },
      },
      orderBy: { completedAt: "desc" },
      take: 20,
    }),
    prisma.githubEvent.findMany({
      where: {
        userId: user.id,
        occurredAt: { gte: weekStart },
      },
      orderBy: { occurredAt: "desc" },
      take: 8,
    }),
    prisma.report.findMany({
      where: { userId: user.id },
      orderBy: [{ weekStart: "desc" }, { createdAt: "desc" }],
      take: 40,
    }),
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Raporlarım
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Bitirdiğin eğitim adımlarını, okuma notlarını veya proje ilerlemeni serbestçe yaz.
        </p>
      </header>

      <ReportComposer
        currentWeekLabel={formatWeekRangeTR(weekStart)}
        completedOptions={completedProgress.map((p) => ({
          id: p.item.id,
          title: p.item.title,
          trackTitle: p.item.track.title,
        }))}
        recentGithubHints={recentEvents.map((e) => ({
          title: e.title,
          url: e.url,
          eventType: e.eventType,
        }))}
        initialReports={reports.map((r) => ({
          id: r.id,
          weekStart: r.weekStart.toISOString(),
          weekLabel: formatWeekRangeTR(r.weekStart),
          title: r.title,
          content: r.content,
          links: r.links,
          blockers: r.blockers,
          adminNote: r.adminNote,
          status: r.status,
          createdAtLabel: formatDateTimeTR(r.createdAt),
        }))}
      />
    </div>
  );
}
