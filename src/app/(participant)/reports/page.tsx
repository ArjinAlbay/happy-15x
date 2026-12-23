import { ProgressStatus } from "@prisma/client";
import { ReportComposer } from "@/components/report-composer";
import { getAppProfile } from "@/config/profile";
import { requireUser } from "@/lib/auth";
import { parseCurriculumTitle } from "@/lib/curriculum-ui";
import { formatDateTimeTR, formatWeekRangeTR, getWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ReportsPage(props: {
  searchParams: Promise<{ item?: string }>;
}) {
  const user = await requireUser();
  const profile = getAppProfile();
  const { item: preselectedItemId } = await props.searchParams;
  const weekStart = getWeekStart();

  const [allItems, completedProgress, recentEvents, reports] =
    await Promise.all([
      prisma.learningItem.findMany({
        include: { track: { select: { title: true } } },
        orderBy: [{ track: { order: "asc" } }, { order: "asc" }],
      }),
      prisma.learningProgress.findMany({
        where: { userId: user.id, status: ProgressStatus.COMPLETED },
        select: { itemId: true },
      }),
      profile.features.githubSync
        ? prisma.githubEvent.findMany({
            where: {
              userId: user.id,
              occurredAt: { gte: weekStart },
            },
            orderBy: { occurredAt: "desc" },
            take: 8,
          })
        : Promise.resolve([]),
      prisma.report.findMany({
        where: { userId: user.id },
        orderBy: [{ weekStart: "desc" }, { createdAt: "desc" }],
        take: 40,
      }),
    ]);

  const completedSet = new Set(completedProgress.map((p) => p.itemId));
  const labelByItemId = new Map(
    allItems.map((it) => [
      it.id,
      `${it.track.title}: ${parseCurriculumTitle(it.title).label}`,
    ]),
  );

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Raporlarım
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Bitirdiğin eğitim adımlarını seçip raporunu gönder; seçtiğin konular otomatik tamamlandı olarak işaretlenir.
        </p>
      </header>

      <ReportComposer
        currentWeekLabel={formatWeekRangeTR(weekStart)}
        initialSelectedItemId={preselectedItemId}
        linkPlaceholder={
          profile.features.githubSync ? "https://github.com/..." : "https://..."
        }
        learningOptions={allItems.map((item) => ({
          id: item.id,
          title: parseCurriculumTitle(item.title).label,
          groupTitle: item.groupTitle,
          trackTitle: item.track.title,
          completed: completedSet.has(item.id),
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
          completedItemLabels: r.completedItemIds
            .map((id) => labelByItemId.get(id))
            .filter((x): x is string => Boolean(x)),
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
