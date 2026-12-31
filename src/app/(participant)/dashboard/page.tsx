import Link from "next/link";
import { ProgressStatus, ReportStatus } from "@prisma/client";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  GitBranch,
  Lock,
  Megaphone,
} from "lucide-react";
import { CuteStudyBuddy } from "@/components/cute-study-buddy";
import { ProfileQuickForm } from "@/components/profile-quick-form";
import { ReportNudgeMascot } from "@/components/report-nudge-mascot";
import {
  SelfCritiqueLetter,
  type OverdueTrackLetterItem,
} from "@/components/self-critique-letter";
import { getAppProfile } from "@/config/profile";
import { requireUser } from "@/lib/auth";
import {
  formatDateTimeTR,
  formatDateTR,
  formatWeekRangeTR,
  getWeekStart,
} from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  computeReportNudgeStatus,
  computeUserTrackTimeline,
  safeLoadUserTrackSchedules,
} from "@/lib/schedule";
import { safeLoadUserSelfCritiques } from "@/lib/self-critique";
import { getUserDisplayName } from "@/lib/user-handle";

export default async function ParticipantDashboardPage() {
  const user = await requireUser();
  const profile = getAppProfile();
  const { githubSync, meetings } = profile.features;

  const weekStart = getWeekStart();
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

  // Son 8 haftanın başlangıç tarihleri (kişisel ritim grafiği için)
  const eightWeeksAgo = new Date(weekStart);
  eightWeeksAgo.setUTCDate(eightWeeksAgo.getUTCDate() - 7 * 7);

  const [
    tracks,
    userProgress,
    trackOverrides,
    selfCritiques,
    latestReport,
    thisWeekReports,
    recentReports8w,
    recentUserEvents8w,
    recentTeamEvents,
    announcement,
    latestMeeting,
    revisionReports,
  ] = await Promise.all([
    prisma.learningTrack.findMany({
      include: { items: { select: { id: true } } },
      orderBy: { order: "asc" },
    }),
    prisma.learningProgress.findMany({
      where: { userId: user.id, status: ProgressStatus.COMPLETED },
      select: { itemId: true, status: true, completedAt: true, updatedAt: true },
    }),
    safeLoadUserTrackSchedules(user.id),
    safeLoadUserSelfCritiques(user.id),
    prisma.report.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    prisma.report.findMany({
      where: {
        userId: user.id,
        weekStart: { gte: weekStart, lt: weekEnd },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.report.findMany({
      where: { userId: user.id, weekStart: { gte: eightWeeksAgo } },
      select: { weekStart: true },
    }),
    githubSync
      ? prisma.githubEvent.findMany({
          where: { userId: user.id, occurredAt: { gte: eightWeeksAgo } },
          select: { occurredAt: true },
        })
      : Promise.resolve([]),
    githubSync && user.teamId
      ? prisma.githubEvent.findMany({
          where: { teamId: user.teamId },
          orderBy: { occurredAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    prisma.announcement.findFirst({
      where: { active: true },
      orderBy: { updatedAt: "desc" },
    }),
    meetings
      ? prisma.meeting.findFirst({
          orderBy: { occurredAt: "desc" },
          select: { id: true, title: true, occurredAt: true, decisions: true },
        })
      : Promise.resolve(null),
    prisma.report.findMany({
      where: { userId: user.id, status: ReportStatus.REVISION_REQUESTED },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, adminNote: true },
    }),
  ]);

  const timeline = computeUserTrackTimeline({
    userCreatedAt: user.createdAt,
    tracks,
    progress: userProgress,
    overrides: trackOverrides,
  });

  const nudge = computeReportNudgeStatus({
    lastReportAt: latestReport?.createdAt ?? null,
    userCreatedAt: user.createdAt,
    timeline,
  });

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

  const thisWeekCompleted = userProgress.filter(
    (p) => p.completedAt && p.completedAt >= weekStart && p.completedAt < weekEnd,
  ).length;

  const activeTrack =
    timeline.find(
      (t) =>
        t.state === "OVERDUE" ||
        t.state === "DUE_SOON" ||
        t.state === "ACTIVE",
    ) ?? null;

  // Son 8 hafta kişisel aktivite ritmi (rekabetsiz, sadece kendi verisi)
  const rhythmWeeks = Array.from({ length: 8 }, (_, idx) => {
    const start = new Date(eightWeeksAgo);
    start.setUTCDate(start.getUTCDate() + idx * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);

    const reportsCount = recentReports8w.filter(
      (r) => r.weekStart >= start && r.weekStart < end,
    ).length;
    const completedCount = userProgress.filter(
      (p) => p.completedAt && p.completedAt >= start && p.completedAt < end,
    ).length;
    const ghCount = githubSync
      ? recentUserEvents8w.filter(
          (e) => e.occurredAt >= start && e.occurredAt < end,
        ).length
      : 0;

    const score = reportsCount * 2 + completedCount + ghCount;
    return {
      key: start.toISOString(),
      label: formatWeekRangeTR(start),
      shortLabel: new Intl.DateTimeFormat("tr-TR", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(start),
      reportsCount,
      completedCount,
      ghCount,
      score,
    };
  });

  const maxScore = Math.max(4, ...rhythmWeeks.map((w) => w.score));

  return (
    <div className="space-y-8">
      {announcement && announcement.message.trim().length > 0 && (
        <div className="rounded-xl bg-brand-primary/15 border border-brand-primary/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink">
          <div className="flex items-center gap-2.5 min-w-0">
            <Megaphone className="w-4 h-4 shrink-0 text-ink" />
            <span className="font-medium">{announcement.message}</span>
          </div>
          {announcement.linkUrl && (
            <a
              href={announcement.linkUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4 shrink-0"
            >
              Detay
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Merhaba, {getUserDisplayName(user)}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Bu hafta ({formatWeekRangeTR(weekStart)}) bitirdiğin çalışmaları kısa bir raporla paylaşabilirsin.
          </p>
        </div>

        <Link
          href="/reports"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink font-semibold text-sm px-4 py-2.5 border border-ink/15 transition-colors self-start sm:self-auto"
        >
          <FileText className="w-4 h-4" />
          Rapor Yaz
        </Link>
      </header>

      {revisionReports.length > 0 && (
        <section className="rounded-xl border border-status-alert/40 bg-status-alert/5 px-4 py-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-status-alert shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-status-alert">
                Tekrar Yazılması İstenen Raporların Var ({revisionReports.length})
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted">
                Diğer adımlara geçmek için önce bu raporları düzenleyip tekrar göndermen gerekiyor.
              </p>
            </div>
          </div>

          <ul className="space-y-2">
            {revisionReports.map((report) => (
              <li
                key={report.id}
                className="rounded-lg bg-panel border border-status-alert/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-medium text-ink truncate">
                    {report.title}
                  </div>
                  {report.adminNote && (
                    <p className="text-xs text-status-alert">
                      Mentor notu: {report.adminNote}
                    </p>
                  )}
                </div>
                <Link
                  href={`/reports?edit=${encodeURIComponent(report.id)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-status-alert/40 bg-status-alert/10 hover:bg-status-alert/20 text-status-alert transition-colors shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Raporu Düzenle</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Minimal sevimli çalışma arkadaşı */}
      <CuteStudyBuddy
        completedTotal={userProgress.length}
        thisWeekCompleted={thisWeekCompleted}
      />

      {/* Süresi dolan tamamlanmamış eğitim varsa "Özeleştirini Yaz" mektubu */}
      <SelfCritiqueLetter
        studentName={getUserDisplayName(user)}
        items={overdueLetters}
      />

      {/* 2+ gündür rapor girilmediyse veya aktif süre aşıldıysa komik oyun karakteri */}
      <ReportNudgeMascot nudge={nudge} variant="full" />

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-panel border border-line rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>Bu haftaki rapor</span>
            <FileText className="w-4 h-4" />
          </div>
          {thisWeekReports.length > 0 ? (
            <>
              <div className="font-display text-xl font-bold text-status-ok">
                {thisWeekReports.length} rapor gönderildi
              </div>
              <p className="text-xs text-ink-muted mt-1 truncate">
                Son: {thisWeekReports[0].title}
              </p>
            </>
          ) : (
            <>
              <div className="font-display text-xl font-bold text-ink">
                Henüz yazılmadı
              </div>
              <p className="text-xs text-ink-muted mt-1">
                {nudge.daysSinceReport >= 2
                  ? `${nudge.daysSinceReport} gündür rapor girilmedi.`
                  : "Bitirdiğin şeyleri dilediğin formatta ekleyebilirsin."}
              </p>
            </>
          )}
        </div>

        <div className="bg-panel border border-line rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>Aktif eğitim hedefi</span>
            <CalendarClock className="w-4 h-4" />
          </div>
          {activeTrack ? (
            <>
              <div className="font-display text-lg font-bold text-ink truncate">
                {activeTrack.title}
              </div>
              <p className="text-xs mt-1">
                {activeTrack.state === "OVERDUE" ? (
                  <span className="text-status-alert font-semibold">
                    Süre {activeTrack.overdueDays} gün aşıldı (Hedef:{" "}
                    {formatDateTR(activeTrack.deadlineAt)})
                  </span>
                ) : (
                  <span className="text-ink-muted">
                    <strong className="text-ink">
                      {Math.max(0, activeTrack.remainingDays ?? 0)} gün kaldı
                    </strong>{" "}
                    — Bitiş: {formatDateTR(activeTrack.deadlineAt)}
                  </span>
                )}
              </p>
            </>
          ) : timeline.length > 0 && timeline.every((t) => t.isCompleted) ? (
            <>
              <div className="font-display text-xl font-bold text-status-ok">
                Tüm eğitimler tamamlandı
              </div>
              <p className="text-xs text-ink-muted mt-1">
                Harika iş, tüm parkurları bitirdin!
              </p>
            </>
          ) : (
            <>
              <div className="font-display text-lg font-semibold text-ink-muted">
                Planlanıyor
              </div>
              <p className="text-xs text-ink-muted mt-1">
                Eğitim adımların Eğitimlerim sayfasında görünür.
              </p>
            </>
          )}
        </div>

        <div className="bg-panel border border-line rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>Takımın</span>
            <GitBranch className="w-4 h-4" />
          </div>
          {user.team ? (
            <>
              <div className="font-display text-xl font-bold text-ink">
                {user.team.name}
              </div>
              <p className="text-xs text-ink-muted mt-1 truncate">
                {user.team.projectName}
              </p>
            </>
          ) : (
            <>
              <div className="font-display text-lg font-semibold text-ink-muted">
                Henüz atanmadı
              </div>
              <p className="text-xs text-ink-muted mt-1">
                Yönetici seni bir takıma eklediğinde burada görünür.
              </p>
            </>
          )}
        </div>
      </section>

      {/* Sıralı Eğitim Takvimi & İlerleme */}
      <section className="bg-panel border border-line rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Eğitim Takvimim
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Git & GitHub (7 + 2 gün ek süre) bittiğinde Python (70 gün) ve Kitap (6 ay) birlikte açılır. Dersin son günü rapor gönderimi kapalıdır.
            </p>
          </div>
          <Link
            href="/learning"
            className="text-xs font-medium text-ink underline underline-offset-4"
          >
            Eğitimlere git
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {timeline.map((track) => {
            const isGit = track.trackType === "GIT_GITHUB";
            const isPython = track.trackType === "PYTHON";
            const isLocked = track.state === "LOCKED";
            const isOverdue = track.state === "OVERDUE";
            const isDueSoon = track.state === "DUE_SOON";
            const isCompleted = track.state === "COMPLETED";

            return (
              <div
                key={track.trackId}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  isOverdue
                    ? "bg-status-alert/5 border-status-alert/40"
                    : isDueSoon
                      ? "bg-brand-primary/10 border-brand-primary/50"
                      : isCompleted
                        ? "bg-status-ok/5 border-status-ok/30"
                        : isLocked
                          ? "bg-canvas/70 border-line opacity-85"
                          : "bg-canvas border-line"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-panel border border-line text-xs font-mono font-semibold text-ink flex items-center justify-center shrink-0">
                        {track.phaseNumber}
                      </span>
                      {isGit ? (
                        <GitBranch className="w-4 h-4 text-ink shrink-0" />
                      ) : isPython ? (
                        <Code2 className="w-4 h-4 text-ink shrink-0" />
                      ) : (
                        <BookOpen className="w-4 h-4 text-ink shrink-0" />
                      )}
                      <h3 className="font-display text-sm font-semibold text-ink truncate">
                        {track.title}
                      </h3>
                    </div>

                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-panel border border-line text-ink-muted shrink-0">
                      {track.durationLabel}
                    </span>
                  </div>

                  {track.isParallelPhase && (
                    <div className="text-[10px] font-mono text-ink-muted">
                      2. Aşama · Python & Kitap birlikte ilerler
                    </div>
                  )}

                  {/* Status Line */}
                  <div className="text-xs">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-status-ok font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          Tamamlandı ({formatDateTR(track.completedAt)})
                        </span>
                      </span>
                    ) : isLocked ? (
                      <span className="inline-flex items-center gap-1.5 text-ink-muted">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {track.waitingForTrackTitle
                            ? `${track.waitingForTrackTitle} bitince süre başlar`
                            : "Önceki eğitim bitince süre başlar"}
                        </span>
                      </span>
                    ) : isOverdue ? (
                      <span className="inline-flex items-center gap-1.5 text-status-alert font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Süre {track.overdueDays} gün aşıldı · Rapor kapalı (
                          {formatDateTR(track.deadlineAt)})
                        </span>
                      </span>
                    ) : track.reportLockState === "LAST_DAY_LOCKED" ? (
                      <span className="inline-flex items-center gap-1.5 text-status-wait font-semibold">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Son gün · Rapor gönderimi kapalı (
                          {formatDateTR(track.deadlineAt)})
                        </span>
                      </span>
                    ) : track.reportLockState === "GRACE_PERIOD" ? (
                      <span className="text-ink-muted">
                        <strong className="text-ink">
                          Ek süre: {Math.max(0, track.remainingDays ?? 0)} gün kaldı
                        </strong>{" "}
                        — Son: {formatDateTR(track.deadlineAt)}
                      </span>
                    ) : (
                      <span className="text-ink-muted">
                        <strong className="text-ink">
                          {Math.max(0, track.remainingDays ?? 0)} gün kaldı
                        </strong>{" "}
                        — {formatDateTR(track.startedAt)} →{" "}
                        {formatDateTR(track.deadlineAt)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">İlerleme</span>
                    <span className="font-mono text-ink">
                      {track.doneItems} / {track.totalItems} (%{track.progressPct})
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-panel overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isCompleted
                          ? "bg-status-ok"
                          : isOverdue
                            ? "bg-status-alert"
                            : "bg-brand-primary"
                      }`}
                      style={{ width: `${track.progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-panel border border-line rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Kişisel Ritim (Son 8 Hafta)
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              {githubSync
                ? "Yalnızca senin gördüğün haftalık devamlılık görünümü — rapor, tamamlanan konu ve GitHub hareketlerin."
                : "Yalnızca senin gördüğün haftalık devamlılık görünümü — raporların ve tamamladığın konular."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-8 gap-2 items-end h-28 pt-2">
          {rhythmWeeks.map((w, idx) => {
            const heightPct =
              w.score === 0
                ? 8
                : Math.max(20, Math.round((w.score / maxScore) * 100));
            const isCurrent = idx === rhythmWeeks.length - 1;
            const tooltip = githubSync
              ? `${w.label}: ${w.reportsCount} rapor, ${w.completedCount} konu, ${w.ghCount} GitHub`
              : `${w.label}: ${w.reportsCount} rapor, ${w.completedCount} konu`;

            return (
              <div
                key={w.key}
                title={tooltip}
                className="flex flex-col items-center gap-1.5 h-full justify-end"
              >
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-md transition-all ${
                      w.score === 0
                        ? "bg-canvas border border-line"
                        : isCurrent
                          ? "bg-brand-primary"
                          : "bg-status-ok/75"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-ink-muted truncate max-w-full">
                  {w.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {meetings && latestMeeting && latestMeeting.decisions && (
        <section className="bg-panel border border-line rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-ink">
              Son Toplantı Kararları: {latestMeeting.title}
            </h2>
            <span className="text-xs text-ink-muted">
              {formatDateTR(latestMeeting.occurredAt)}
            </span>
          </div>
          <p className="text-xs text-ink-muted whitespace-pre-wrap leading-relaxed">
            {latestMeeting.decisions}
          </p>
        </section>
      )}

      {githubSync && user.team && (
        <section className="bg-panel border border-line rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Takım GitHub Hareketleri
              </h2>
              {user.team.githubRepo && (
                <p className="font-mono text-xs text-ink-muted mt-0.5">
                  {user.team.githubRepo}
                </p>
              )}
            </div>
            <Link
              href="/team"
              className="text-xs font-medium text-ink underline underline-offset-4"
            >
              Takım sayfası
            </Link>
          </div>

          {recentTeamEvents.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Henüz senkronize edilmiş GitHub hareketi yok.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {recentTeamEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-canvas border border-line text-ink-muted shrink-0">
                      {ev.eventType}
                    </span>
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-ink hover:underline truncate"
                    >
                      {ev.title}
                    </a>
                  </div>
                  <span className="text-xs text-ink-muted shrink-0">
                    {ev.authorLogin ? `@${ev.authorLogin} ` : ""}
                    {formatDateTR(ev.occurredAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ProfileQuickForm
        initialPersonalRepoUrl={user.personalRepoUrl}
        initialStatusNote={user.statusNote}
        githubSyncEnabled={githubSync}
      />
    </div>
  );
}
