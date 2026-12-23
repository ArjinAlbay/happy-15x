import { Role } from "@prisma/client";
import { ResourcesClient } from "@/components/resources-client";
import { getAppProfile } from "@/config/profile";
import { requireUser } from "@/lib/auth";
import { formatDateTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getUserHandle } from "@/lib/user-handle";

export default async function ResourcesPage() {
  const user = await requireUser();
  const profile = getAppProfile();

  const resources = await prisma.resource.findMany({
    include: {
      user: {
        select: { id: true, name: true, username: true, githubUsername: true },
      },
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
          {profile.copy.resourcesDescription}
        </p>
      </header>

      <ResourcesClient
        projectCategoryLabel={profile.copy.projectCategoryLabel}
        resources={resources.map((r) => {
          const handle = getUserHandle(r.user);
          return {
            id: r.id,
            title: r.title,
            url: r.url,
            category: r.category,
            note: r.note,
            authorLabel: r.user.name
              ? `${r.user.name} (@${handle})`
              : `@${handle}`,
            createdAtLabel: formatDateTR(r.createdAt),
            canDelete: r.userId === user.id || user.role === Role.ADMIN,
          };
        })}
      />
    </div>
  );
}
