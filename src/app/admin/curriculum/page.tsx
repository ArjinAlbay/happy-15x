import { AdminCurriculumClient } from "@/components/admin-curriculum";
import { AdminQuickActions } from "@/components/admin-quick-actions";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function AdminCurriculumPage() {
  const [tracks, briefings] = await Promise.all([
    prisma.learningTrack.findMany({
      include: {
        items: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      },
      orderBy: { order: "asc" },
    }),
    prisma.aiBriefing.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return (
    <div className="space-y-8">
      <header className="pb-5 border-b border-line space-y-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Müfredat & AI Kontrolü
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Python ve Community Science adımlarını yönet, ayrıca haftalık AI özetlerini takip et.
          </p>
        </div>
        <AdminQuickActions />
      </header>

      <AdminCurriculumClient tracks={tracks} />

      <section className="bg-panel border border-line rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-ink">
            Harici AI Entegrasyonu
          </h2>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            Kendi AI asistanından veya cron işinden haftalık canlı durumu çekmek için{" "}
            <code className="font-mono text-ink">GET /api/admin/summary</code>{" "}
            endpoint&apos;ini{" "}
            <code className="font-mono text-ink">Authorization: Bearer $ADMIN_API_KEY</code>{" "}
            başlığıyla çağırabilirsin.
          </p>
        </div>

        {briefings.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-line">
            <h3 className="text-xs font-medium text-ink-muted">
              Kaydedilen Son Brifingler
            </h3>
            {briefings.map((b) => (
              <details
                key={b.id}
                className="rounded-lg border border-line bg-canvas px-4 py-3"
              >
                <summary className="cursor-pointer text-xs font-medium text-ink flex items-center justify-between">
                  <span>{formatDateTimeTR(b.createdAt)}</span>
                  <span className="font-mono text-ink-muted">{b.model}</span>
                </summary>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-xs text-ink leading-relaxed">
                  {b.summaryMarkdown}
                </pre>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
