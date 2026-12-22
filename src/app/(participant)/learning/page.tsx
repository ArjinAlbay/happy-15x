import { LearningChecklist } from "@/components/learning-checklist";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function LearningPage() {
  const user = await requireUser();

  const [tracks, progressRows] = await Promise.all([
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
  ]);

  const progressByItem = new Map(progressRows.map((p) => [p.itemId, p.status]));

  const viewTracks = tracks.map((track) => ({
    id: track.id,
    title: track.title,
    description: track.description,
    items: track.items.map((item) => ({
      id: item.id,
      groupTitle: item.groupTitle,
      title: item.title,
      resourceUrl: item.resourceUrl,
      targetWeek: item.targetWeek,
      status: progressByItem.get(item.id) ?? ("NOT_STARTED" as const),
    })),
  }));

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Eğitimlerim
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Bitirdiğin adımları kendi ritminde işaretleyebilirsin. Haftalık özetini Raporlarım sayfasından paylaşman yeterli.
        </p>
      </header>

      <LearningChecklist tracks={viewTracks} />
    </div>
  );
}
