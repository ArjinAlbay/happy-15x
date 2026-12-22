import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { requireApiUser } from "@/lib/api-auth";
import { getWeekStart, parseWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { detectPossibleSecrets } from "@/lib/secrets-check";

const createReportSchema = z.object({
  title: z.string().trim().min(2, "Başlık en az 2 karakter olmalı.").max(160),
  content: z.string().trim().min(5, "Rapor metni çok kısa.").max(20000),
  weekStart: z.string().optional(),
  completedItemIds: z.array(z.string()).max(50).optional(),
  links: z
    .array(
      z
        .string()
        .trim()
        .url("Linkler geçerli bir URL (https://...) olmalıdır."),
    )
    .max(20)
    .optional(),
  blockers: z.string().trim().max(4000).optional(),
});

export async function GET(req: NextRequest) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const { searchParams } = new URL(req.url);
  const weekParam = searchParams.get("weekStart");

  const where =
    user.role === Role.ADMIN
      ? weekParam
        ? { weekStart: parseWeekStart(weekParam) }
        : {}
      : { userId: user.id };

  const reports = await prisma.report.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          githubUsername: true,
          avatarUrl: true,
          team: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ weekStart: "desc" }, { createdAt: "desc" }],
    take: 100,
  });

  return NextResponse.json({ reports });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const body = await req.json().catch(() => null);
  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz rapor verisi." },
      { status: 400 },
    );
  }

  const secretHits = detectPossibleSecrets(
    `${parsed.data.content}\n${parsed.data.blockers ?? ""}`,
  );
  if (secretHits.length > 0) {
    return NextResponse.json(
      {
        error: `Metinde gizli anahtar benzeri bir ifade görünüyor (${secretHits.join(", ")}). Güvenliğin için lütfen bunu temizleyip tekrar gönder.`,
      },
      { status: 400 },
    );
  }

  const weekStart = parsed.data.weekStart
    ? parseWeekStart(parsed.data.weekStart)
    : getWeekStart();

  const report = await prisma.report.create({
    data: {
      userId: user.id,
      weekStart,
      title: parsed.data.title,
      content: parsed.data.content,
      completedItemIds: parsed.data.completedItemIds ?? [],
      links: parsed.data.links ?? [],
      blockers: parsed.data.blockers || null,
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastActiveAt: new Date() },
  });

  return NextResponse.json({ report }, { status: 201 });
}
