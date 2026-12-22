import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { Role, UserStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";

function getEnvAdminUsernames(): Set<string> {
  return new Set(
    (process.env.ADMIN_GITHUB_USERNAMES ?? "")
      .split(",")
      .map((u) => u.trim().toLowerCase())
      .filter(Boolean),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID ?? "",
      clientSecret: process.env.AUTH_GITHUB_SECRET ?? "",
      authorization: {
        params: {
          scope: "read:user user:email",
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ profile }) {
      const ghProfile = profile as
        | { id?: number | string; login?: string; name?: string; email?: string; avatar_url?: string }
        | undefined;

      const githubId = ghProfile?.id ? String(ghProfile.id) : null;
      const githubUsername = ghProfile?.login?.trim().toLowerCase() ?? null;

      if (!githubId || !githubUsername) {
        return false;
      }

      const envAdmins = getEnvAdminUsernames();
      const isEnvAdmin = envAdmins.has(githubUsername);

      // 1. Önce kalıcı githubId ile ara (kullanıcı adını değiştirmiş olabilir)
      let user = await prisma.user.findUnique({
        where: { githubId },
      });

      // 2. İlk girişse allowlist'teki githubUsername ile eşleştir
      if (!user) {
        user = await prisma.user.findUnique({
          where: { githubUsername },
        });
      }

      // 3. Listede yoksa ve env admin değilse girişe izin verme
      if (!user && !isEnvAdmin) {
        return "/login?error=NotInvited";
      }

      // 4. Askıya alınmış (PAUSED) katılımcı giriş yapamaz
      if (user && user.status === UserStatus.PAUSED && !isEnvAdmin) {
        return "/login?error=AccountPaused";
      }

      if (!user && isEnvAdmin) {
        await prisma.user.create({
          data: {
            githubId,
            githubUsername,
            name: ghProfile?.name ?? githubUsername,
            email: ghProfile?.email ?? null,
            avatarUrl: ghProfile?.avatar_url ?? null,
            role: Role.ADMIN,
            status: UserStatus.ACTIVE,
            lastActiveAt: new Date(),
          },
        });
      } else if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            githubId,
            githubUsername,
            name: user.name ?? ghProfile?.name ?? githubUsername,
            email: ghProfile?.email ?? user.email,
            avatarUrl: ghProfile?.avatar_url ?? user.avatarUrl,
            role: isEnvAdmin ? Role.ADMIN : user.role,
            status: UserStatus.ACTIVE,
            lastActiveAt: new Date(),
          },
        });
      }

      return true;
    },

    async jwt({ token, profile }) {
      const ghProfile = profile as { id?: number | string; login?: string } | undefined;

      if (ghProfile?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { githubId: String(ghProfile.id) },
        });
        if (dbUser) {
          token.userId = dbUser.id;
          token.role = dbUser.role;
          token.githubUsername = dbUser.githubUsername;
        }
      } else if (token.userId) {
        const dbUser = await prisma.user.findUnique({
          where: { id: String(token.userId) },
          select: { id: true, role: true, githubUsername: true, status: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.githubUsername = dbUser.githubUsername;
          token.status = dbUser.status;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = String(token.userId);
        session.user.role = (token.role as Role) ?? Role.PARTICIPANT;
        session.user.githubUsername = String(token.githubUsername ?? "");
      }
      return session;
    },
  },
});

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      team: true,
    },
  });

  if (!user || user.status === UserStatus.PAUSED) {
    return null;
  }

  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== Role.ADMIN) {
    redirect("/dashboard");
  }
  return user;
}

export async function touchUserActivity(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { lastActiveAt: new Date() },
  });
}
