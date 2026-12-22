import Link from "next/link";
import { ProgressStatus } from "@prisma/client";
import { BookOpen, FileText, GitBranch } from "lucide-react";
import { ProfileQuickForm } from "@/components/profile-quick-form";
import { requireUser } from "@/lib/auth";
import { formatDateTR, formatWeekRangeTR, getWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ParticipantDashboardPage() {
  const user = await requireUser();
  const weekStart = getWeekStart();
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

  const [tracks, userProgress, thisWeekReports, recentTeamEvents] =
    await Promise.all([
      prisma.learningTrack.findMany({
        include: { items: { select: { id: true } } },
        orderBy: { order: "asc" },
      }),
      prisma.learningProgress.findMany({
        where: { userId: user.id, status: ProgressStatus.COMPLETED },
        select: { itemId: true },
      }),
      prisma.report.findMany({
        where: {
          userId: user.id,
          weekStart: { gte: weekStart, lt: weekEnd },
        },
        orderBy: { createdAt: "desc" },
      }),
      user.teamId
        ? prisma.githubEvent.findMany({
            where: { teamId: user.teamId },
            orderBy: { occurredAt: "desc" },
            take: 5,
          })
        : Promise.resolve([]),
    ]);

  const completedSet = new Set(userProgress.map((p) => p.itemId));

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Merhaba, {user.name ?? user.githubUsername}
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
          <div className="space-y-2 mt-1">
            {tracks.map((track) => {
              const total = track.items.length;
              const done = track.items.filter((i) => completedSet.has(i.id)).length;
              return (
                <div key={track.id} className="flex items-center justify-between text-sm">
                  <span className="text-ink font-medium">{track.title}</span>
                  <span className="font-mono text-xs text-ink-muted">
                    {done} / {total}
                  </span>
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

      {user.team && (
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
      />
    </div>
  );
}
