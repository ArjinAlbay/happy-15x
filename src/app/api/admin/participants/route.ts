import { NextRequest, NextResponse } from "next/server";
import { Role, UserStatus } from "@prisma/client";
import { z } from "zod";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const createParticipantSchema = z.object({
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

export async function GET() {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const users = await prisma.user.findMany({
    include: {
      team: true,
      _count: {
        select: {
          reports: true,
          progress: true,
          githubEvents: true,
        },
      },
    },
    orderBy: [{ role: "asc" }, { team: { name: "asc" } }, { githubUsername: "asc" }],
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = createParticipantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz katılımcı verisi." },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({
    where: { githubUsername: parsed.data.githubUsername },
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
    include: { team: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}
