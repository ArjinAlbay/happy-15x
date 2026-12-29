import Link from "next/link";
import { ProgressStatus, Role, UserStatus } from "@prisma/client";
import { AlertTriangle, CalendarClock, Clock, Mail } from "lucide-react";
import { AdminAnnouncementForm } from "@/components/admin-announcement-form";
import { AdminQuickActions } from "@/components/admin-quick-actions";
import { getAppProfile } from "@/config/profile";
import { formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  computeReportNudgeStatus,
  computeUserTrackTimeline,
  safeLoadAllTrackSchedules,
} from "@/lib/schedule";
import { safeLoadAllSelfCritiques } from "@/lib/self-critique";
import { buildWeeklySummary } from "@/lib/summary";
import { getUserDisplayName, getUserHandle } from "@/lib/user-handle";

export default async function AdminDashboardPage() {
  const profile = getAppProfile();
  const githubSyncEnabled = profile.features.githubSync;

  const [summary, announcement, tracks, participants, allOverrides, selfCritiques] =
    await Promise.all([
      buildWeeklySummary(),
      prisma.announcement.findFirst({
        orderBy: { updatedAt: "desc" },
      }),
      prisma.learningTrack.findMany({
        include: { items: { select: { id: true } } },
        orderBy: { order: "asc" },
      }),
      prisma.user.findMany({
        where: { role: Role.PARTICIPANT, status: { not: UserStatus.PAUSED } },
        select: {
          id: true,
          name: true,
          username: true,
          githubUsername: true,
          createdAt: true,
          progress: {
            where: { status: ProgressStatus.COMPLETED },
            select: { itemId: true, status: true, completedAt: true, updatedAt: true },
          },
          reports: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { createdAt: true },
          },
        },
      }),
      safeLoadAllTrackSchedules(),
      safeLoadAllSelfCritiques(),
    ]);

  const overridesByUser = new Map<
    string,
    Array<{ trackId: string; durationDays: number | null; startedAt: Date | null }>
  >();
  for (const ov of allOverrides) {
    const list = overridesByUser.get(ov.userId) ?? [];
    list.push(ov);
    overridesByUser.set(ov.userId, list);
  }

  const overdueReportUsers: Array<{
    id: string;
    name: string;
    handle: string;
    daysSinceReport: number;
  }> = [];

  const deadlineAlertUsers: Array<{
    id: string;
    name: string;
    handle: string;
    trackTitle: string;
    state: "OVERDUE" | "DUE_SOON";
    remainingDays: number;
    overdueDays: number;
    deadlineLabel: string;
  }> = [];

  for (const p of participants) {
    const timeline = computeUserTrackTimeline({
      userCreatedAt: p.createdAt,
      tracks,
      progress: p.progress,
      overrides: overridesByUser.get(p.id) ?? [],
    });
    const nudge = computeReportNudgeStatus({
      lastReportAt: p.reports[0]?.createdAt ?? null,
      userCreatedAt: p.createdAt,
      timeline,
    });

    const displayName = getUserDisplayName(p);
    const handle = getUserHandle(p);

    if (nudge.daysSinceReport >= 2 && !timeline.every((t) => t.isCompleted)) {
      overdueReportUsers.push({
        id: p.id,
        name: displayName,
        handle,
        daysSinceReport: nudge.daysSinceReport,
      });
    }

    const urgentTrack = timeline.find(
      (t) => t.state === "OVERDUE" || t.state === "DUE_SOON",
    );
    if (urgentTrack && urgentTrack.deadlineAt) {
      deadlineAlertUsers.push({
        id: p.id,
        name: displayName,
        handle,
        trackTitle: urgentTrack.title,
        state: urgentTrack.state === "OVERDUE" ? "OVERDUE" : "DUE_SOON",
        remainingDays: Math.max(0, urgentTrack.remainingDays ?? 0),
        overdueDays: urgentTrack.overdueDays,
        deadlineLabel: formatDateTR(urgentTrack.deadlineAt),
      });
    }
  }

  overdueReportUsers.sort((a, b) => b.daysSinceReport - a.daysSinceReport);
  deadlineAlertUsers.sort((a, b) => {
    if (a.state !== b.state) return a.state === "OVERDUE" ? -1 : 1;
    return b.overdueDays - a.overdueDays || a.remainingDays - b.remainingDays;
  });

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-line flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Yönetim Özeti
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Hafta: {summary.weekLabel} — Katılımcı ilerlemeleri, eğitim takvimleri ve rapor durumu.
          </p>
        </div>

        <AdminQuickActions githubSyncEnabled={githubSyncEnabled} />
      </header>

      <AdminAnnouncementForm
        initialMessage={announcement?.message ?? ""}
        initialLinkUrl={announcement?.linkUrl ?? ""}
        initialActive={announcement?.active ?? true}
      />

      <section
        className={`grid grid-cols-2 gap-4 ${
          githubSyncEnabled ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        <div className="bg-panel border border-line rounded-xl p-4">
          <div className="text-xs text-ink-muted">Katılımcılar</div>
          <div className="font-display text-2xl font-bold text-ink mt-1">
            {summary.totals.participants}
          </div>
          <div className="text-xs text-ink-muted mt-0.5">
            {summary.totals.activeThisWeek} kişi bu hafta aktif
          </div>
        </div>

        <div className="bg-panel border border-line rounded-xl p-4">
          <div className="text-xs text-ink-muted">Bu hafta raporlar</div>
          <div className="font-display text-2xl font-bold text-ink mt-1">
            {summary.totals.reportsSubmitted}
          </div>
          <div className="text-xs text-ink-muted mt-0.5">
            {summary.totals.reportsReviewed} tanesi incelendi
          </div>
        </div>

        <div className="bg-panel border border-line rounded-xl p-4">
          <div className="text-xs text-ink-muted">Takımlar</div>
          <div className="font-display text-2xl font-bold text-ink mt-1">
            {summary.totals.teamsCount}
          </div>
          <div className="text-xs text-ink-muted mt-0.5">
            {profile.copy.teamsCardSubtext}
          </div>
        </div>

        {githubSyncEnabled && (
          <div className="bg-panel border border-line rounded-xl p-4">
            <div className="text-xs text-ink-muted">Haftalık GitHub</div>
            <div className="font-display text-2xl font-bold text-ink mt-1">
              {summary.totals.githubEventsThisWeek}
            </div>
            <div className="text-xs text-ink-muted mt-0.5">
              commit, PR ve issue
            </div>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-panel border border-line rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">
              Dikkat Çeken Sinyaller
            </h2>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-ink underline underline-offset-4"
            >
              Raporlara git
            </Link>
          </div>

          <div className="space-y-4 text-sm">
            {/* 2+ gündür rapor girmeyenler */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  2+ gündür rapor girmeyenler ({overdueReportUsers.length})
                </span>
              </div>
              {overdueReportUsers.length === 0 ? (
                <p className="text-xs text-status-ok">
                  Tüm aktif katılımcılar son 2 gün içinde rapor girdi.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {overdueReportUsers.slice(0, 12).map((u) => (
                    <Link
                      key={u.id}
                      href={`/admin/participants/${u.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-canvas border border-line hover:border-ink/35 px-2.5 py-1 text-xs text-ink transition-colors"
                    >
                      <span className="font-medium">{u.name}</span>
                      <span
                        className={`font-mono text-[11px] ${
                          u.daysSinceReport >= 4
                            ? "text-status-alert font-semibold"
                            : "text-ink-muted"
                        }`}
                      >
                        {u.daysSinceReport}g
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Eğitim takvimi süresi yaklaşan / aşılanlar */}
            <div className="space-y-2 pt-3 border-t border-line/70">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <CalendarClock className="w-3.5 h-3.5" />
                <span>
                  Eğitim süresi dolan veya yaklaşanlar ({deadlineAlertUsers.length})
                </span>
              </div>
              {deadlineAlertUsers.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Süresi yaklaşan veya aşılan aktif eğitim yok.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {deadlineAlertUsers.slice(0, 8).map((item) => (
                    <li key={`${item.id}-${item.trackTitle}`}>
                      <Link
                        href={`/admin/participants/${item.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-canvas border border-line hover:border-ink/35 px-3 py-2 text-xs transition-colors"
                      >
                        <span className="min-w-0 truncate text-ink">
                          <strong className="font-semibold">{item.name}</strong>{" "}
                          <span className="text-ink-muted">
                            — {item.trackTitle}
                          </span>
                        </span>
                        <span
                          className={`font-mono shrink-0 ${
                            item.state === "OVERDUE"
                              ? "text-status-alert font-semibold"
                              : "text-status-wait font-medium"
                          }`}
                        >
                          {item.state === "OVERDUE"
                            ? `${item.overdueDays}g gecikti`
                            : `${item.remainingDays}g kaldı`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Özeleştiri mektupları */}
            {selfCritiques.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-line/70">
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Mail className="w-3.5 h-3.5 text-status-alert" />
                  <span>
                    Özeleştiri mektupları ({selfCritiques.length})
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {selfCritiques.slice(0, 6).map((sc) => (
                    <li key={sc.id}>
                      <Link
                        href={`/admin/participants/${sc.user.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-canvas border border-line hover:border-ink/35 px-3 py-2 text-xs transition-colors"
                      >
                        <span className="min-w-0 truncate text-ink">
                          <strong className="font-semibold">
                            {getUserDisplayName(sc.user)}
                          </strong>{" "}
                          <span className="text-ink-muted">
                            — {sc.track.title}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-[11px] shrink-0 ${
                            sc.readByAdmin
                              ? "text-status-ok"
                              : "text-status-alert font-semibold"
                          }`}
                        >
                          {sc.readByAdmin ? "Okundu" : "Yeni"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Destek / takıldığı nokta bildirenler */}
            <div className="space-y-2 pt-3 border-t border-line/70">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Destek / takıldığı nokta bildirenler</span>
              </div>
              {summary.attentionSignals.withBlockers.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Bu hafta bildirilen engel yok.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {summary.attentionSignals.withBlockers.map((b, i) => (
                    <li
                      key={i}
                      className="rounded-lg bg-brand-primary/10 border border-brand-primary/40 px-3 py-2 text-xs text-ink"
                    >
                      <span className="font-mono font-semibold">
                        {b.participant}:
                      </span>{" "}
                      {b.blocker}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {githubSyncEnabled && summary.attentionSignals.quietTeams.length > 0 && (
              <div className="space-y-1 pt-3 border-t border-line/70">
                <div className="text-xs font-medium text-ink-muted">
                  Bu hafta GitHub hareketi görünmeyen takımlar
                </div>
                <p className="text-xs text-ink">
                  {summary.attentionSignals.quietTeams.join(", ")}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-panel border border-line rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">
              {githubSyncEnabled ? "Takımlar (Bu Hafta)" : "Takımlar"}
            </h2>
            <Link
              href="/admin/teams"
              className="text-xs font-medium text-ink underline underline-offset-4"
            >
              Takımları yönet
            </Link>
          </div>

          {summary.teams.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {githubSyncEnabled ? (
                <>
                  Henüz takım eklenmedi. Takımlar sayfasından takımları ve{" "}
                  <code className="font-mono text-xs">happyhackingspace</code>{" "}
                  repolarını ekleyebilirsin.
                </>
              ) : (
                "Henüz takım eklenmedi. Takımlar sayfasından yeni takım ve proje oluşturabilirsin."
              )}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {summary.teams.map((t) => (
                <li
                  key={t.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-ink truncate">
                      {t.name} — {t.projectName}
                    </div>
                    {githubSyncEnabled && (
                      <div className="font-mono text-xs text-ink-muted truncate">
                        {t.githubRepo ?? "Repo bağlanmadı"}
                      </div>
                    )}
                  </div>
                  <div className="text-right font-mono text-xs text-ink shrink-0">
                    {githubSyncEnabled
                      ? `${t.eventsThisWeek.commits}c / ${t.eventsThisWeek.prs}pr / ${t.eventsThisWeek.issues}i`
                      : `${t.memberCount} üye`}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
