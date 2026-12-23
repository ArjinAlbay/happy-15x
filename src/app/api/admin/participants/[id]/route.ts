import { NextRequest, NextResponse } from "next/server";
import { Role, UserStatus } from "@prisma/client";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { generateSecurePassword, hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const patchParticipantSchema = z.object({
  name: z.string().trim().max(120).nullable().optional(),
  teamId: z.string().nullable().optional(),
  role: z.enum(["ADMIN", "PARTICIPANT"]).optional(),
  status: z.enum(["INVITED", "ACTIVE", "PAUSED"]).optional(),
  adminNote: z.string().trim().max(5000).nullable().optional(),
  password: z
    .string()
    .min(8, "Yeni şifre en az 8 karakter olmalıdır.")
    .max(128)
    .optional(),
  resetPassword: z.boolean().optional(),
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchParticipantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz güncelleme verisi." },
      { status: 400 },
    );
  }

  const profile = getAppProfile();
  let newPlainPassword: string | undefined;
  let passwordHash: string | undefined;

  if (
    profile.auth.credentialsEnabled &&
    (parsed.data.password || parsed.data.resetPassword)
  ) {
    newPlainPassword = parsed.data.password || generateSecurePassword(12);
    passwordHash = hashPassword(newPlainPassword);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name || null } : {}),
      ...(parsed.data.teamId !== undefined ? { teamId: parsed.data.teamId || null } : {}),
      ...(parsed.data.role !== undefined ? { role: parsed.data.role as Role } : {}),
      ...(parsed.data.status !== undefined
        ? { status: parsed.data.status as UserStatus }
        : {}),
      ...(parsed.data.adminNote !== undefined
        ? { adminNote: parsed.data.adminNote || null }
        : {}),
      ...(passwordHash ? { passwordHash } : {}),
    },
    select: safeUserSelect,
  });

  return NextResponse.json({
    user: updated,
    ...(newPlainPassword ? { generatedPassword: newPlainPassword } : {}),
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { user: admin, error } = await requireApiAdmin();
  if (error || !admin) return error!;

  const { id } = await context.params;
  if (id === admin.id) {
    return NextResponse.json(
      { error: "Kendi yönetici hesabınızı silemezsiniz." },
      { status: 400 },
    );
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
