import { ReportStatus, Role } from "@prisma/client";
import { LearningChecklist } from "@/components/learning-checklist";
import { ReportNudgeMascot } from "@/components/report-nudge-mascot";
import {
  SelfCritiqueLetter,
  type OverdueTrackLetterItem,
} from "@/components/self-critique-letter";
import { requireUser } from "@/lib/auth";
import { formatDateTimeTR, formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  computeReportNudgeStatus,
  computeUserTrackTimeline,
  safeLoadUserTrackSchedules,
  serializeTrackSchedule,
} from "@/lib/schedule";
import { safeLoadUserSelfCritiques } from "@/lib/self-critique";
import { getUserDisplayName } from "@/lib/user-handle";

export default async function LearningPage() {
  const user = await requireUser();

  const [
    tracks,
    progressRows,
    trackOverrides,
    selfCritiques,
    latestReport,
    revisionRows,
  ] = await Promise.all([
    prisma.learningTrack.findMany({
      include: {
        items: {
          orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: { order: "asc" },
    }),
    prisma.learningProgress.findMany({
      where: { userId: user.id },
    }),
    safeLoadUserTrackSchedules(user.id),
    safeLoadUserSelfCritiques(user.id),
    prisma.report.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    prisma.report.findMany({
      where: { userId: user.id, status: ReportStatus.REVISION_REQUESTED },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        adminNote: true,
        completedItemIds: true,
      },
    }),
  ]);

  const timeline = computeUserTrackTimeline({
    userCreatedAt: user.createdAt,
    tracks,
    progress: progressRows,
    overrides: trackOverrides,
  });

  const nudge = computeReportNudgeStatus({
    lastReportAt: latestReport?.createdAt ?? null,
    userCreatedAt: user.createdAt,
    timeline,
  });

  const scheduleByTrackId = new Map(
    timeline.map((s) => [s.trackId, serializeTrackSchedule(s)]),
  );
  const progressByItem = new Map(progressRows.map((p) => [p.itemId, p.status]));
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

  const viewTracks = tracks.map((track) => ({
    id: track.id,
    title: track.title,
    description: track.description,
    schedule: scheduleByTrackId.get(track.id) ?? null,
    items: track.items.map((item) => ({
      id: item.id,
      groupTitle: item.groupTitle,
      title: item.title,
      resourceUrl: item.resourceUrl,
      targetWeek: item.targetWeek,
      status: progressByItem.get(item.id) ?? ("NOT_STARTED" as const),
    })),
  }));

  const isParticipant = user.role === Role.PARTICIPANT;
  const revisionReports = isParticipant ? revisionRows : [];
  const hasRevisionLock = isParticipant && revisionReports.length > 0;

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Eğitimlerim
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Git & GitHub (7 + 2 gün ek süre) tamamlandığında Python (70 gün, modül zorluğuna göre kademeli hedefler) ve Computer Science Kitap (6 ay) parkurları birlikte başlar. Dersin son gününde rapor gönderimi kapalıdır.
        </p>
      </header>

      <SelfCritiqueLetter
        studentName={getUserDisplayName(user)}
        items={overdueLetters}
      />

      <ReportNudgeMascot nudge={nudge} variant="compact" />

      <LearningChecklist
        tracks={viewTracks}
        revisionReports={revisionReports}
        hasRevisionLock={hasRevisionLock}
      />
    </div>
  );
}
