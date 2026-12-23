import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { AppShell } from "@/components/app-shell";
import { getAppProfile } from "@/config/profile";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ResourcesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const profile = getAppProfile();
  const cookieStore = await cookies();
  const savedMode = cookieStore.get(profile.brand.viewModeCookie)?.value;
  const viewMode =
    user.role === Role.ADMIN && savedMode === "participant"
      ? "participant"
      : user.role === Role.ADMIN
        ? "admin"
        : "participant";

  return (
    <AppShell user={user} viewMode={viewMode}>
      {children}
    </AppShell>
  );
}
