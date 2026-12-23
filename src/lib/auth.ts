import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import type { Provider } from "next-auth/providers";
import { Role, UserStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { getAppProfile } from "@/config/profile";
import {
  checkLoginRateLimit,
  clearUserLoginAttempts,
  extractClientIp,
  recordFailedLoginAttempt,
  sleepFailureDelay,
} from "./login-rate-limit";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "./password";
import { prisma } from "./prisma";

function getEnvAdminUsernames(): Set<string> {
  return new Set(
    (process.env.ADMIN_GITHUB_USERNAMES ?? "")
      .split(",")
      .map((u) => u.trim().toLowerCase())
      .filter(Boolean),
  );
}

function buildProviders(): Provider[] {
  const appProfile = getAppProfile();
  const providers: Provider[] = [];

  if (appProfile.auth.githubEnabled) {
    providers.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID ?? "",
        clientSecret: process.env.AUTH_GITHUB_SECRET ?? "",
        authorization: {
          params: {
            scope: "read:user user:email",
          },
        },
      }),
    );
  }

  if (appProfile.auth.credentialsEnabled) {
    providers.push(
      Credentials({
        name: "Kullanıcı Adı ve Şifre",
        credentials: {
          username: { label: "Kullanıcı Adı", type: "text" },
          password: { label: "Şifre", type: "password" },
        },
        async authorize(credentials, request) {
          const rawUsername =
            typeof credentials?.username === "string"
              ? credentials.username.trim().toLowerCase().replace(/^@/, "")
              : "";
          const rawPassword =
            typeof credentials?.password === "string" ? credentials.password : "";

          if (!rawUsername || !rawPassword) {
            return null;
          }

          const clientIp = extractClientIp(request?.headers);
          const rateCheck = await checkLoginRateLimit(rawUsername, clientIp);
          if (!rateCheck.allowed) {
            await sleepFailureDelay();
            return null;
          }

          const user = await prisma.user.findFirst({
            where: {
              OR: [
                { username: rawUsername },
                { email: { equals: rawUsername, mode: "insensitive" } },
              ],
            },
          });

          const validPassword = verifyPassword(
            rawPassword,
            user?.passwordHash ?? DUMMY_PASSWORD_HASH,
          );

          if (!user || !user.passwordHash || !validPassword) {
            await recordFailedLoginAttempt(rawUsername, clientIp);
            await sleepFailureDelay();
            return null;
          }

          if (user.status === UserStatus.PAUSED) {
            await recordFailedLoginAttempt(rawUsername, clientIp);
            await sleepFailureDelay();
            return null;
          }

          await Promise.all([
            clearUserLoginAttempts(rawUsername),
            prisma.user.update({
              where: { id: user.id },
              data: {
                status: UserStatus.ACTIVE,
                lastActiveAt: new Date(),
              },
            }),
          ]);

          return {
            id: user.id,
            name: user.name ?? user.username ?? "Kullanıcı",
            email: user.email,
            image: user.avatarUrl,
          };
        },
      }),
    );
  }

  return providers;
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
  providers: buildProviders(),
  callbacks: {
    async signIn({ account, profile }) {
      const appProfile = getAppProfile();

      if (account?.provider === "credentials") {
        return appProfile.auth.credentialsEnabled;
      }

      if (account?.provider !== "github" || !appProfile.auth.githubEnabled) {
        return false;
      }

      const ghProfile = profile as
        | {
            id?: number | string;
            login?: string;
            name?: string;
            email?: string;
            avatar_url?: string;
          }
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

    async jwt({ token, user, profile, account }) {
      const ghProfile = profile as { id?: number | string; login?: string } | undefined;

      if (account?.provider === "credentials" && user?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            role: true,
            username: true,
            githubUsername: true,
            status: true,
          },
        });
        if (dbUser) {
          token.userId = dbUser.id;
          token.role = dbUser.role;
          token.username = dbUser.username;
          token.githubUsername = dbUser.githubUsername;
          token.status = dbUser.status;
        }
      } else if (ghProfile?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { githubId: String(ghProfile.id) },
          select: {
            id: true,
            role: true,
            username: true,
            githubUsername: true,
            status: true,
          },
        });
        if (dbUser) {
          token.userId = dbUser.id;
          token.role = dbUser.role;
          token.username = dbUser.username;
          token.githubUsername = dbUser.githubUsername;
          token.status = dbUser.status;
        }
      } else if (token.userId) {
        const dbUser = await prisma.user.findUnique({
          where: { id: String(token.userId) },
          select: {
            id: true,
            role: true,
            username: true,
            githubUsername: true,
            status: true,
          },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.username = dbUser.username;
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
        session.user.username =
          typeof token.username === "string" ? token.username : null;
        session.user.githubUsername =
          typeof token.githubUsername === "string" ? token.githubUsername : null;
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

  const { passwordHash: _passwordHash, ...safeUser } = user;
  void _passwordHash;
  return safeUser;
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
