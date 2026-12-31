import { NextRequest, NextResponse } from "next/server";
import { ProgressStatus, ReportStatus, Role } from "@prisma/client";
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

  // Bir konuyu "Tamamlandı" işaretlemek yalnızca rapor ekleyerek yapılır
  if (parsed.data.status === "COMPLETED") {
    return NextResponse.json(
      {
        error:
          "Bir konuyu tamamlandı olarak işaretlemek için kısa bir rapor eklemelisin.",
      },
      { status: 400 },
    );
  }

  if (user.role === Role.PARTICIPANT) {
    const revisionReports = await prisma.report.findMany({
      where: { userId: user.id, status: ReportStatus.REVISION_REQUESTED },
      select: { completedItemIds: true },
    });
    if (revisionReports.length > 0) {
      const revisionItemIds = new Set(
        revisionReports.flatMap((r) => r.completedItemIds),
      );
      if (!revisionItemIds.has(parsed.data.itemId)) {
        return NextResponse.json(
          {
            error:
              "Tekrar yazılması istenen raporunu güncellemeden diğer adımlara geçemezsin.",
          },
          { status: 403 },
        );
      }
    }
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
    await prisma.learningProgress.upsert({
      where: { userId_itemId: { userId: user.id, itemId: item.id } },
      update: {
        status: ProgressStatus.IN_PROGRESS,
        completedAt: null,
      },
      create: {
        userId: user.id,
        itemId: item.id,
        status: ProgressStatus.IN_PROGRESS,
        completedAt: null,
      },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastActiveAt: new Date() },
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
