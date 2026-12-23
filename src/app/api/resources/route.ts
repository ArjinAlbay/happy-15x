import { NextRequest, NextResponse } from "next/server";
import { ResourceCategory } from "@prisma/client";
import { z } from "zod";
import { requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const createResourceSchema = z.object({
  title: z.string().trim().min(2, "Başlık en az 2 karakter olmalı.").max(160),
  url: z
    .string()
    .trim()
    .url("Geçerli bir URL girin (https://...).")
    .refine(
      (v) => v.startsWith("https://") || v.startsWith("http://"),
      "URL https:// veya http:// ile başlamalıdır.",
    ),
  category: z.enum(["PYTHON", "COMPUTER_SCIENCE", "PROJECT", "GENERAL"]),
  note: z.string().trim().max(500).optional(),
});

export async function GET() {
  const { error } = await requireApiUser();
  if (error) return error;

  const resources = await prisma.resource.findMany({
    include: {
      user: {
        select: { id: true, name: true, username: true, githubUsername: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ resources });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const body = await req.json().catch(() => null);
  const parsed = createResourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz kaynak verisi." },
      { status: 400 },
    );
  }

  const resource = await prisma.resource.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      url: parsed.data.url,
      category: parsed.data.category as ResourceCategory,
      note: parsed.data.note || null,
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastActiveAt: new Date() },
  });

  return NextResponse.json({ resource }, { status: 201 });
}
