import { ProgressStatus, Role } from "@prisma/client";
import { ReportComposer } from "@/components/report-composer";
import {
  SelfCritiqueLetter,
  type OverdueTrackLetterItem,
} from "@/components/self-critique-letter";
import { getAppProfile } from "@/config/profile";
import { requireUser } from "@/lib/auth";
import { parseCurriculumTitle } from "@/lib/curriculum-ui";
import {
  formatDateTimeTR,
  formatDateTR,
  formatWeekRangeTR,
  getWeekStart,
} from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  computeUserTrackTimeline,
  isTrackReportBlocked,
  safeLoadUserTrackSchedules,
} from "@/lib/schedule";
import { safeLoadUserSelfCritiques } from "@/lib/self-critique";
import { getUserDisplayName } from "@/lib/user-handle";

export const dynamic = "force-dynamic";

export default async function ReportsPage(props: {
  searchParams: Promise<{ item?: string; edit?: string }>;
}) {
  const user = await requireUser();
  const profile = getAppProfile();
  const { item: preselectedItemId, edit: initialEditReportId } =
    await props.searchParams;
  const weekStart = getWeekStart();

  const [
    tracks,
    allItems,
    completedProgress,
    trackOverrides,
    selfCritiques,
    recentEvents,
    reports,
  ] = await Promise.all([
    prisma.learningTrack.findMany({
      include: { items: { select: { id: true } } },
      orderBy: { order: "asc" },
    }),
    prisma.learningItem.findMany({
      include: { track: { select: { id: true, title: true } } },
      orderBy: [{ track: { order: "asc" } }, { order: "asc" }],
    }),
    prisma.learningProgress.findMany({
      where: { userId: user.id, status: ProgressStatus.COMPLETED },
      select: { itemId: true, status: true, completedAt: true, updatedAt: true },
    }),
    safeLoadUserTrackSchedules(user.id),
    safeLoadUserSelfCritiques(user.id),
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
      orderBy: [{ createdAt: "desc" }],
    }),
  ]);

  const timeline = computeUserTrackTimeline({
    userCreatedAt: user.createdAt,
    tracks,
    progress: completedProgress,
    overrides: trackOverrides,
  });

  const isParticipant = user.role === Role.PARTICIPANT;
  const scheduleByTrackId = new Map(timeline.map((s) => [s.trackId, s]));
  const critiqueByTrackId = new Map(selfCritiques.map((c) => [c.trackId, c]));

  const overdueLetters: OverdueTrackLetterItem[] = timeline
    .filter((t) => t.needsSelfCritique)
    .map((t) => {
      const existing = critiqueByTrackId.get(t.trackId);
      return {
        trackId: t.trackId,
        trackTitle: t.title,
        doneItems: t.doneItems,
        totalItems: t.totalItems,
        overdueDays: t.overdueDays,
        deadlineLabel: t.deadlineAt ? formatDateTR(t.deadlineAt) : null,
        existingLetter: existing
          ? {
              id: existing.id,
              content: existing.content,
              plan: existing.plan,
              updatedAtLabel: formatDateTimeTR(existing.updatedAt),
              readByAdmin: existing.readByAdmin,
            }
          : null,
      };
    });

  const activeIncompleteTracks = timeline.filter(
    (t) => !t.isCompleted && t.state !== "LOCKED",
  );
  const generalReportBlockedMessage =
    isParticipant &&
    activeIncompleteTracks.length > 0 &&
    activeIncompleteTracks.every((t) => isTrackReportBlocked(t.reportLockState))
      ? activeIncompleteTracks[0].reportLockMessage ??
        "Aktif eğitimin rapor gönderim penceresi kapalıdır."
      : null;

  const trackNotices = timeline
    .filter((t) => t.reportLockMessage !== null)
    .map((t) => ({
      trackId: t.trackId,
      trackTitle: t.title,
      lockState: t.reportLockState,
      message: t.reportLockMessage!,
    }));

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
          Çalışma raporunu yaz; istersen bitirdiğin 1 eğitim konusunu seçerek raporla birlikte tamamlayabilirsin. Dersin son gününde ve süresi dolan eğitimlerde rapor gönderimi kapanır.
        </p>
      </header>

      <SelfCritiqueLetter
        studentName={getUserDisplayName(user)}
        items={overdueLetters}
      />

      <ReportComposer
        currentWeekLabel={formatWeekRangeTR(weekStart)}
        initialSelectedItemId={preselectedItemId}
        initialEditReportId={initialEditReportId}
        isParticipant={isParticipant}
        linkPlaceholder={
          profile.features.githubSync ? "https://github.com/..." : "https://..."
        }
        trackNotices={trackNotices}
        generalReportBlockedMessage={generalReportBlockedMessage}
        learningOptions={allItems.map((item) => {
          const sched = scheduleByTrackId.get(item.track.id);
          const locked =
            isParticipant && sched
              ? isTrackReportBlocked(sched.reportLockState)
              : false;
          return {
            id: item.id,
            title: parseCurriculumTitle(item.title).label,
            groupTitle: item.groupTitle,
            trackTitle: item.track.title,
            completed: completedSet.has(item.id),
            locked,
            lockReason: locked ? sched?.reportLockMessage ?? null : null,
          };
        })}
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
