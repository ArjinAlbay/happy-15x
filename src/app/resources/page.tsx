import { Role } from "@prisma/client";
import { ResourcesClient } from "@/components/resources-client";
import { requireUser } from "@/lib/auth";
import { formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ResourcesPage() {
  const user = await requireUser();

  const resources = await prisma.resource.findMany({
    include: {
      user: { select: { id: true, name: true, githubUsername: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Ortak Kaynak Köşesi
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Python, Computer Science ve proje geliştirme sürecinde faydalı bulduğun videoları, dokümanları ve araçları herkesle paylaş.
        </p>
      </header>

      <ResourcesClient
        resources={resources.map((r) => ({
          id: r.id,
          title: r.title,
          url: r.url,
          category: r.category,
          note: r.note,
          authorLabel: r.user.name
            ? `${r.user.name} (@${r.user.githubUsername})`
            : `@${r.user.githubUsername}`,
          createdAtLabel: formatDateTR(r.createdAt),
          canDelete: r.userId === user.id || user.role === Role.ADMIN,
        }))}
      />
    </div>
  );
}
