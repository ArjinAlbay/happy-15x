import { NextRequest, NextResponse } from "next/server";
import { ReportStatus, Role } from "@prisma/client";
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
  status: z.enum(["SUBMITTED", "REVIEWED"]).optional(),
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
      data.status =
        parsed.data.status === "REVIEWED"
          ? ReportStatus.REVIEWED
          : ReportStatus.SUBMITTED;
      data.reviewedAt = parsed.data.status === "REVIEWED" ? new Date() : null;
    }
  }

  const updated = await prisma.report.update({
    where: { id },
    data,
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

  await prisma.report.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
