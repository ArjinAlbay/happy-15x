import { NextRequest, NextResponse } from "next/server";
import { ProgressStatus } from "@prisma/client";
import { z } from "zod";
import { requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const progressSchema = z.object({
  itemId: z.string().min(1),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]),
});

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const body = await req.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz ilerleme verisi." }, { status: 400 });
  }

  const item = await prisma.learningItem.findUnique({
    where: { id: parsed.data.itemId },
    select: { id: true },
  });
  if (!item) {
    return NextResponse.json({ error: "Eğitim adımı bulunamadı." }, { status: 404 });
  }

  if (parsed.data.status === "NOT_STARTED") {
    await prisma.learningProgress.deleteMany({
      where: { userId: user.id, itemId: item.id },
    });
  } else {
    const status =
      parsed.data.status === "COMPLETED"
        ? ProgressStatus.COMPLETED
        : ProgressStatus.IN_PROGRESS;

    await prisma.learningProgress.upsert({
      where: { userId_itemId: { userId: user.id, itemId: item.id } },
      update: {
        status,
        completedAt: status === ProgressStatus.COMPLETED ? new Date() : null,
      },
      create: {
        userId: user.id,
        itemId: item.id,
        status,
        completedAt: status === ProgressStatus.COMPLETED ? new Date() : null,
      },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastActiveAt: new Date() },
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
