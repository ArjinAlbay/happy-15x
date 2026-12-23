import { NextRequest, NextResponse } from "next/server";
import { Role, UserStatus } from "@prisma/client";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { generateSecurePassword, hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const createGithubParticipantSchema = z.object({
  githubUsername: z
    .string()
    .trim()
    .min(1, "GitHub kullanıcı adı gerekli.")
    .max(60)
    .transform((v) => v.replace(/^@/, "").toLowerCase()),
  name: z.string().trim().max(120).optional(),
  teamId: z.string().nullable().optional(),
  role: z.enum(["ADMIN", "PARTICIPANT"]).optional(),
});

const createCredentialsParticipantSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Kullanıcı adı en az 3 karakter olmalıdır.")
    .max(40, "Kullanıcı adı en fazla 40 karakter olabilir.")
    .transform((v) => v.replace(/^@/, "").toLowerCase())
    .refine(
      (v) => /^[a-z0-9._-]+$/.test(v),
      "Kullanıcı adı yalnızca harf, rakam, nokta, alt çizgi ve tire içerebilir.",
    ),
  password: z
    .string()
    .max(128)
    .optional()
    .refine(
      (v) => !v || v.length >= 8,
      "Şifre en az 8 karakter olmalıdır (boş bırakırsanız otomatik üretilir).",
    ),
  name: z.string().trim().max(120).optional(),
  teamId: z.string().nullable().optional(),
  role: z.enum(["ADMIN", "PARTICIPANT"]).optional(),
});

const safeUserSelect = {
  id: true,
  githubId: true,
  githubUsername: true,
  username: true,
  name: true,
  email: true,
  avatarUrl: true,
  role: true,
  status: true,
  teamId: true,
  team: true,
  personalRepoUrl: true,
  statusNote: true,
  adminNote: true,
  lastActiveAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function GET() {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const users = await prisma.user.findMany({
    select: {
      ...safeUserSelect,
      _count: {
        select: {
          reports: true,
          progress: true,
          githubEvents: true,
        },
      },
    },
    orderBy: [
      { role: "asc" },
      { team: { name: "asc" } },
      { username: "asc" },
      { githubUsername: "asc" },
    ],
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const profile = getAppProfile();
  const body = await req.json().catch(() => null);

  if (profile.auth.credentialsEnabled) {
    const parsed = createCredentialsParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Geçersiz kullanıcı verisi." },
        { status: 400 },
      );
    }

    const existing = await prisma.user.findUnique({
      where: { username: parsed.data.username },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: `@${parsed.data.username} kullanıcı adı zaten kayıtlı.` },
        { status: 409 },
      );
    }

    const plainPassword = parsed.data.password || generateSecurePassword(12);
    const passwordHash = hashPassword(plainPassword);

    const user = await prisma.user.create({
      data: {
        username: parsed.data.username,
        passwordHash,
        name: parsed.data.name || null,
        teamId: parsed.data.teamId || null,
        role: parsed.data.role === "ADMIN" ? Role.ADMIN : Role.PARTICIPANT,
        status: UserStatus.INVITED,
      },
      select: safeUserSelect,
    });

    return NextResponse.json(
      { user, generatedPassword: plainPassword },
      { status: 201 },
    );
  }

  const parsed = createGithubParticipantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz katılımcı verisi." },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({
    where: { githubUsername: parsed.data.githubUsername },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `@${parsed.data.githubUsername} zaten kayıtlı.` },
      { status: 409 },
    );
  }

  const user = await prisma.user.create({
    data: {
      githubUsername: parsed.data.githubUsername,
      name: parsed.data.name || null,
      teamId: parsed.data.teamId || null,
      role: parsed.data.role === "ADMIN" ? Role.ADMIN : Role.PARTICIPANT,
      status: UserStatus.INVITED,
    },
    select: safeUserSelect,
  });

  return NextResponse.json({ user }, { status: 201 });
}
