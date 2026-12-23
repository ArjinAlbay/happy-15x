import Link from "next/link";
import { AdminAnnouncementForm } from "@/components/admin-announcement-form";
import { AdminQuickActions } from "@/components/admin-quick-actions";
import { MarkdownView } from "@/components/markdown-view";
import { getAppProfile } from "@/config/profile";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { buildWeeklySummary } from "@/lib/summary";

export default async function AdminDashboardPage() {
  const profile = getAppProfile();
  const githubSyncEnabled = profile.features.githubSync;

  const [summary, briefings, announcement] = await Promise.all([
    buildWeeklySummary(),
    prisma.aiBriefing.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.announcement.findFirst({
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const latestBriefing = briefings[0] ?? null;
  const previousBriefings = briefings.slice(1);

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-line flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Yönetim Özeti
            </h1>
            <p className="text-sm text-ink-muted mt-1">
              Hafta: {summary.weekLabel} — Harici AI araçları için canlı özet:{" "}
              <Link
                href="/api/admin/summary"
                target="_blank"
                className="font-mono text-xs text-ink underline underline-offset-4"
              >
                /api/admin/summary
              </Link>
            </p>
          </div>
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

      <section className="bg-panel border border-line rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-ink">
            Son AI Brifingi
          </h2>
          {latestBriefing && (
            <span className="text-xs font-mono text-ink-muted">
              {latestBriefing.model} — {formatDateTimeTR(latestBriefing.createdAt)}
            </span>
          )}
        </div>

        {latestBriefing ? (
          <div className="bg-canvas border border-line rounded-lg p-4">
            <MarkdownView content={latestBriefing.summaryMarkdown} />
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            Henüz brifing üretilmedi. Yukarıdaki &ldquo;Haftalık AI Özeti Üret&rdquo; butonunu kullanarak veya{" "}
            <code className="font-mono text-xs">/api/admin/summary</code> üzerinden dış AI asistanınla özet alabilirsin.
          </p>
        )}

        {previousBriefings.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-line">
            <div className="text-xs font-medium text-ink-muted">
              Önceki Brifingler
            </div>
            {previousBriefings.map((b) => (
              <details
                key={b.id}
                className="rounded-lg border border-line bg-canvas px-4 py-2.5"
              >
                <summary className="cursor-pointer text-xs font-medium text-ink flex items-center justify-between">
                  <span>{formatDateTimeTR(b.createdAt)}</span>
                  <span className="font-mono text-ink-muted">{b.model}</span>
                </summary>
                <div className="mt-3 pt-2 border-t border-line">
                  <MarkdownView content={b.summaryMarkdown} />
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-panel border border-line rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">
              Dikkat Çeken Sinyaller
            </h2>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-ink underline underline-offset-4"
            >
              Tüm raporlar
            </Link>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs font-medium text-ink-muted mb-1">
                Destek / takıldığı nokta bildirenler
              </div>
              {summary.attentionSignals.withBlockers.length === 0 ? (
                <p className="text-xs text-ink-muted">Bu hafta bildirilen engel yok.</p>
              ) : (
                <ul className="space-y-1.5">
                  {summary.attentionSignals.withBlockers.map((b, i) => (
                    <li
                      key={i}
                      className="rounded-lg bg-brand-yellow/15 border border-brand-yellow/60 px-3 py-2 text-xs text-ink"
                    >
                      <span className="font-mono font-semibold">{b.participant}:</span>{" "}
                      {b.blocker}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-ink-muted mb-1">
                Bu hafta henüz rapor girmeyenler ({summary.attentionSignals.noReportThisWeek.length})
              </div>
              {summary.attentionSignals.noReportThisWeek.length === 0 ? (
                <p className="text-xs text-status-ok">Tüm aktif katılımcılar raporunu girdi.</p>
              ) : (
                <p className="font-mono text-xs text-ink">
                  {summary.attentionSignals.noReportThisWeek.join(", ")}
                </p>
              )}
            </div>

            {githubSyncEnabled && (
              <div>
                <div className="text-xs font-medium text-ink-muted mb-1">
                  Bu hafta GitHub hareketi görünmeyen takımlar
                </div>
                {summary.attentionSignals.quietTeams.length === 0 ? (
                  <p className="text-xs text-ink-muted">Sessiz takım yok.</p>
                ) : (
                  <p className="text-xs text-ink">
                    {summary.attentionSignals.quietTeams.join(", ")}
                  </p>
                )}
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
                  Henüz takım eklenmedi. Takımlar sayfasından 5 takımı ve{" "}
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
