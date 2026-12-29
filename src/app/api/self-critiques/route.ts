import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { requireApiAdmin, requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { detectPossibleSecrets } from "@/lib/secrets-check";

const upsertCritiqueSchema = z.object({
  trackId: z.string().min(1, "Eğitim parkuru seçilmelidir."),
  content: z
    .string()
    .trim()
    .min(20, "Özeleştiri mektubu en az 20 karakter olmalıdır.")
    .max(6000, "Mektup en fazla 6000 karakter olabilir."),
  plan: z
    .string()
    .trim()
    .max(3000, "Sonraki adım planı en fazla 3000 karakter olabilir.")
    .optional(),
});

const patchCritiqueSchema = z.object({
  id: z.string().min(1),
  readByAdmin: z.boolean(),
});

export async function GET() {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const where = user.role === Role.ADMIN ? {} : { userId: user.id };
  const items = await prisma.selfCritique.findMany({
    where,
    include: {
      track: { select: { id: true, title: true } },
      user: {
        select: {
          id: true,
          name: true,
          username: true,
          githubUsername: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ selfCritiques: items });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const body = await req.json().catch(() => null);
  const parsed = upsertCritiqueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz mektup verisi." },
      { status: 400 },
    );
  }

  const secretHits = detectPossibleSecrets(
    `${parsed.data.content}\n${parsed.data.plan ?? ""}`,
  );
  if (secretHits.length > 0) {
    return NextResponse.json(
      {
        error: `Metinde gizli anahtar benzeri ifade görünüyor (${secretHits.join(", ")}). Lütfen temizleyip tekrar gönder.`,
      },
      { status: 400 },
    );
  }

  const track = await prisma.learningTrack.findUnique({
    where: { id: parsed.data.trackId },
    select: { id: true, title: true },
  });
  if (!track) {
    return NextResponse.json(
      { error: "Eğitim parkuru bulunamadı." },
      { status: 404 },
    );
  }

  const now = new Date();
  const critique = await prisma.selfCritique.upsert({
    where: {
      userId_trackId: { userId: user.id, trackId: track.id },
    },
    update: {
      content: parsed.data.content,
      plan: parsed.data.plan?.trim() || null,
      readByAdmin: false,
      readAt: null,
    },
    create: {
      userId: user.id,
      trackId: track.id,
      title: `Özeleştirini Yaz — ${track.title}`,
      content: parsed.data.content,
      plan: parsed.data.plan?.trim() || null,
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastActiveAt: now },
  });

  return NextResponse.json({ selfCritique: critique }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = patchCritiqueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const updated = await prisma.selfCritique.update({
    where: { id: parsed.data.id },
    data: {
      readByAdmin: parsed.data.readByAdmin,
      readAt: parsed.data.readByAdmin ? new Date() : null,
    },
  });

  return NextResponse.json({ selfCritique: updated });
}
