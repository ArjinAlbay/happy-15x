import { NextRequest, NextResponse } from "next/server";
import { ProgressStatus, ReportStatus, Role } from "@prisma/client";
import { z } from "zod";
import { requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { detectPossibleSecrets } from "@/lib/secrets-check";

const patchReportSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  content: z.string().trim().min(5).max(20000).optional(),
  links: z
    .array(
      z
        .string()
        .trim()
        .max(500)
        .url("Linkler geçerli bir URL (https://...) olmalıdır.")
        .refine(
          (val) => {
            try {
              const proto = new URL(val).protocol;
              return proto === "https:" || proto === "http:";
            } catch {
              return false;
            }
          },
          "Linkler yalnızca https:// veya http:// ile başlamalıdır.",
        ),
    )
    .max(20)
    .optional(),
  blockers: z.string().trim().max(4000).nullable().optional(),
  // Yalnızca admin alanları
  adminNote: z.string().trim().max(4000).nullable().optional(),
  status: z.enum(["SUBMITTED", "REVIEWED", "REVISION_REQUESTED"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await prisma.report.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Rapor bulunamadı." }, { status: 404 });
  }

  const isOwner = existing.userId === user.id;
  const isAdmin = user.role === Role.ADMIN;

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Bu rapora erişim yetkiniz yok." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz veri." },
      { status: 400 },
    );
  }

  if (parsed.data.content || parsed.data.blockers) {
    const hits = detectPossibleSecrets(
      `${parsed.data.content ?? ""}\n${parsed.data.blockers ?? ""}`,
    );
    if (hits.length > 0) {
      return NextResponse.json(
        {
          error: `Metinde gizli anahtar benzeri ifade görünüyor (${hits.join(", ")}). Lütfen temizleyip tekrar deneyin.`,
        },
        { status: 400 },
      );
    }
  }

  const data: Record<string, unknown> = {};

  if (isOwner) {
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.content !== undefined) data.content = parsed.data.content;
    if (parsed.data.links !== undefined) data.links = parsed.data.links;
    if (parsed.data.blockers !== undefined) data.blockers = parsed.data.blockers || null;
  }

  if (isAdmin) {
    if (parsed.data.adminNote !== undefined) {
      data.adminNote = parsed.data.adminNote || null;
    }
    if (parsed.data.status !== undefined) {
      if (parsed.data.status === "REVISION_REQUESTED") {
        data.status = ReportStatus.REVISION_REQUESTED;
        data.reviewedAt = null;
      } else {
        data.status =
          parsed.data.status === "REVIEWED"
            ? ReportStatus.REVIEWED
            : ReportStatus.SUBMITTED;
        data.reviewedAt = parsed.data.status === "REVIEWED" ? new Date() : null;
      }
    }
  }

  const hasOwnerFieldUpdate =
    parsed.data.title !== undefined ||
    parsed.data.content !== undefined ||
    parsed.data.links !== undefined ||
    parsed.data.blockers !== undefined;

  const ownerResubmittedRevision =
    isOwner &&
    existing.status === ReportStatus.REVISION_REQUESTED &&
    parsed.data.status === undefined &&
    hasOwnerFieldUpdate;

  if (ownerResubmittedRevision) {
    data.status = ReportStatus.SUBMITTED;
    data.reviewedAt = null;
  }

  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const updatedReport = await tx.report.update({
      where: { id },
      data,
    });

    if (
      isAdmin &&
      parsed.data.status === "REVISION_REQUESTED" &&
      existing.completedItemIds.length > 0
    ) {
      for (const itemId of existing.completedItemIds) {
        const otherReport = await tx.report.findFirst({
          where: {
            id: { not: id },
            userId: existing.userId,
            status: { in: [ReportStatus.SUBMITTED, ReportStatus.REVIEWED] },
            completedItemIds: { has: itemId },
          },
          select: { id: true },
        });
        if (!otherReport) {
          await tx.learningProgress.upsert({
            where: { userId_itemId: { userId: existing.userId, itemId } },
            update: {
              status: ProgressStatus.IN_PROGRESS,
              completedAt: null,
            },
            create: {
              userId: existing.userId,
              itemId,
              status: ProgressStatus.IN_PROGRESS,
              completedAt: null,
            },
          });
        }
      }
    }

    const adminApprovedRevision =
      isAdmin &&
      (parsed.data.status === "REVIEWED" ||
        parsed.data.status === "SUBMITTED") &&
      existing.status === ReportStatus.REVISION_REQUESTED;

    if (
      (adminApprovedRevision || ownerResubmittedRevision) &&
      existing.completedItemIds.length > 0
    ) {
      for (const itemId of existing.completedItemIds) {
        await tx.learningProgress.upsert({
          where: { userId_itemId: { userId: existing.userId, itemId } },
          update: {
            status: ProgressStatus.COMPLETED,
            completedAt: now,
          },
          create: {
            userId: existing.userId,
            itemId,
            status: ProgressStatus.COMPLETED,
            completedAt: now,
          },
        });
      }
    }

    if (ownerResubmittedRevision) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { lastActiveAt: now },
      });
    }

    return updatedReport;
  });

  return NextResponse.json({ report: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await prisma.report.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Rapor bulunamadı." }, { status: 404 });
  }

  if (existing.userId !== user.id && user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 403 });
  }

  if (
    existing.status === ReportStatus.REVISION_REQUESTED &&
    user.role !== Role.ADMIN
  ) {
    return NextResponse.json(
      {
        error:
          "Tekrar yazılması istenen raporu silemezsin; düzenleyip tekrar göndermelisin.",
      },
      { status: 403 },
    );
  }

  await prisma.report.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
