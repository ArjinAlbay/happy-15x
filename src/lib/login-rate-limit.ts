import crypto from "crypto";
import { prisma } from "./prisma";

const WINDOW_MS = 15 * 60 * 1000; // 15 dakika
const MAX_ATTEMPTS_PER_USER = 5;
const MAX_ATTEMPTS_PER_IP = 15;
const RETENTION_MS = 24 * 60 * 60 * 1000; // 24 saat

export function extractClientIp(
  headersObj:
    | Headers
    | { get(name: string): string | null }
    | Record<string, string | string[] | undefined>
    | undefined,
): string {
  if (!headersObj) return "unknown";

  const read = (name: string): string | null => {
    if (typeof (headersObj as Headers).get === "function") {
      return (headersObj as Headers).get(name);
    }
    const raw = (headersObj as Record<string, string | string[] | undefined>)[name];
    if (Array.isArray(raw)) return raw[0] ?? null;
    return typeof raw === "string" ? raw : null;
  };

  const cfIp = read("cf-connecting-ip")?.trim();
  const vercelIp = read("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  const cfRay = read("cf-ray")?.trim();

  // Cloudflare arkasından gelen gerçek istemci IP'si (Vercel *.vercel.app uçları SSO ile kilitli)
  if (cfIp && cfRay) return cfIp;

  // Vercel kenarının istemci tarafından sahtelenemeyen gerçek bağlantı IP'si
  if (vercelIp) return vercelIp;

  const forwarded = read("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = read("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

function hashIp(ip: string): string {
  const secret = process.env.AUTH_SECRET ?? "fallback-rate-limit-key";
  return crypto
    .createHmac("sha256", secret)
    .update(ip)
    .digest("hex")
    .slice(0, 24);
}

function buildKeys(username: string, ip: string) {
  const normalizedUser = username.trim().toLowerCase().replace(/^@/, "");
  return {
    userKey: `user:${normalizedUser}`,
    ipKey: ip !== "unknown" ? `ip:${hashIp(ip)}` : null,
  };
}

export async function checkLoginRateLimit(
  username: string,
  ip: string,
): Promise<{ allowed: boolean; retryAfterMinutes: number }> {
  const since = new Date(Date.now() - WINDOW_MS);
  const { userKey, ipKey } = buildKeys(username, ip);

  const [userCount, ipCount] = await Promise.all([
    prisma.loginAttempt.count({
      where: { key: userKey, createdAt: { gte: since } },
    }),
    ipKey
      ? prisma.loginAttempt.count({
          where: { key: ipKey, createdAt: { gte: since } },
        })
      : Promise.resolve(0),
  ]);

  if (userCount >= MAX_ATTEMPTS_PER_USER || ipCount >= MAX_ATTEMPTS_PER_IP) {
    return { allowed: false, retryAfterMinutes: 15 };
  }

  return { allowed: true, retryAfterMinutes: 0 };
}

export async function recordFailedLoginAttempt(
  username: string,
  ip: string,
): Promise<void> {
  const { userKey, ipKey } = buildKeys(username, ip);
  const rows: Array<{ key: string }> = [{ key: userKey }];
  if (ipKey) {
    rows.push({ key: ipKey });
  }

  await prisma.loginAttempt.createMany({ data: rows });

  // Eski kayıtları fırsatçı olarak temizle (~%10 istekte)
  if (crypto.randomInt(0, 10) === 0) {
    const cutoff = new Date(Date.now() - RETENTION_MS);
    await prisma.loginAttempt
      .deleteMany({ where: { createdAt: { lt: cutoff } } })
      .catch(() => {});
  }
}

export async function clearUserLoginAttempts(username: string): Promise<void> {
  const { userKey } = buildKeys(username, "unknown");
  await prisma.loginAttempt
    .deleteMany({ where: { key: userKey } })
    .catch(() => {});
}

export async function sleepFailureDelay(): Promise<void> {
  const ms = 250 + crypto.randomInt(0, 200);
  await new Promise((resolve) => setTimeout(resolve, ms));
}
