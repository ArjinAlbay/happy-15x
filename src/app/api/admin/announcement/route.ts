import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdmin, requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const announcementSchema = z.object({
  message: z.string().trim().max(500),
  linkUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (v) => v === "" || v.startsWith("https://") || v.startsWith("http://"),
      "Link https:// ile başlamalıdır.",
    )
    .optional(),
  active: z.boolean().optional(),
});

export async function GET() {
  const { error } = await requireApiUser();
  if (error) return error;

  const announcement = await prisma.announcement.findFirst({
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ announcement });
}

export async function PUT(req: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz duyuru verisi." },
      { status: 400 },
    );
  }

  const existing = await prisma.announcement.findFirst({
    orderBy: { updatedAt: "desc" },
  });

  const active =
    parsed.data.active !== undefined
      ? parsed.data.active
      : parsed.data.message.length > 0;

  const announcement = existing
    ? await prisma.announcement.update({
        where: { id: existing.id },
        data: {
          message: parsed.data.message,
          linkUrl: parsed.data.linkUrl || null,
          active,
        },
      })
    : await prisma.announcement.create({
        data: {
          message: parsed.data.message,
          linkUrl: parsed.data.linkUrl || null,
          active,
        },
      });

  return NextResponse.json({ announcement });
}
