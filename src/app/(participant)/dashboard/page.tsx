import Link from "next/link";
import { ProgressStatus } from "@prisma/client";
import {
  BookOpen,
  ExternalLink,
  FileText,
  GitBranch,
  Megaphone,
} from "lucide-react";
import { ProfileQuickForm } from "@/components/profile-quick-form";
import { getAppProfile } from "@/config/profile";
import { requireUser } from "@/lib/auth";
import { formatDateTR, formatWeekRangeTR, getWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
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
    thisWeekReports,
    recentReports8w,
    recentUserEvents8w,
    recentTeamEvents,
    announcement,
    latestMeeting,
  ] = await Promise.all([
    prisma.learningTrack.findMany({
      include: { items: { select: { id: true } } },
      orderBy: { order: "asc" },
    }),
    prisma.learningProgress.findMany({
      where: { userId: user.id, status: ProgressStatus.COMPLETED },
      select: { itemId: true, completedAt: true },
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
  ]);

  const completedSet = new Set(userProgress.map((p) => p.itemId));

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
        <div className="rounded-xl bg-brand-yellow/15 border border-brand-yellow/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink">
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
          className="inline-flex items-center gap-2 rounded-lg bg-brand-yellow hover:bg-brand-yellowHover text-brand-ink font-semibold text-sm px-4 py-2.5 border border-ink/15 transition-colors self-start sm:self-auto"
        >
          <FileText className="w-4 h-4" />
          Rapor Yaz
        </Link>
      </header>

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
                Bitirdiğin şeyleri dilediğin formatta ekleyebilirsin.
              </p>
            </>
          )}
        </div>

        <div className="bg-panel border border-line rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>Eğitim ilerlemen</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="space-y-2.5 mt-1">
            {tracks.map((track) => {
              const total = track.items.length;
              const done = track.items.filter((i) =>
                completedSet.has(i.id),
              ).length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={track.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink font-medium">{track.title}</span>
                    <span className="font-mono text-ink-muted">
                      {done} / {total} (%{pct})
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-canvas overflow-hidden">
                    <div
                      className="h-full bg-brand-yellow rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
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
                          ? "bg-brand-yellow"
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
