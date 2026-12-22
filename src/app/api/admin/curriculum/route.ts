import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const createItemSchema = z.object({
  trackId: z.string().min(1),
  groupTitle: z.string().trim().max(140).optional(),
  title: z.string().trim().min(2, "Adım başlığı gerekli.").max(180),
  resourceUrl: z
    .string()
    .trim()
    .max(400)
    .refine(
      (v) => v === "" || v.startsWith("https://") || v.startsWith("http://"),
      "Kaynak linki https:// ile başlamalıdır.",
    )
    .optional(),
  targetWeek: z.number().int().min(1).max(52).nullable().optional(),
});

export async function GET() {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const tracks = await prisma.learningTrack.findMany({
    include: {
      items: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      },
    },
    orderBy: { order: "asc" },
  });

  return NextResponse.json({ tracks });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = createItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz müfredat verisi." },
      { status: 400 },
    );
  }

  const count = await prisma.learningItem.count({
    where: { trackId: parsed.data.trackId },
  });

  const item = await prisma.learningItem.create({
    data: {
      trackId: parsed.data.trackId,
      groupTitle: parsed.data.groupTitle || null,
      title: parsed.data.title,
      resourceUrl: parsed.data.resourceUrl || null,
      targetWeek: parsed.data.targetWeek ?? null,
      order: count + 1,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
