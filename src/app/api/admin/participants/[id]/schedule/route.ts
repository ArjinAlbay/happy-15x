import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const patchScheduleSchema = z.object({
  trackId: z.string().min(1),
  durationDays: z.number().int().min(1).max(730).nullable().optional(),
  startedAt: z.string().trim().nullable().optional(),
  reset: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id: userId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz takvim verisi." },
      { status: 400 },
    );
  }

  const [user, track] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
    prisma.learningTrack.findUnique({
      where: { id: parsed.data.trackId },
      select: { id: true },
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: "Katılımcı bulunamadı." }, { status: 404 });
  }
  if (!track) {
    return NextResponse.json({ error: "Eğitim parkuru bulunamadı." }, { status: 404 });
  }

  if (parsed.data.reset) {
    await prisma.userTrackSchedule.deleteMany({
      where: { userId, trackId: track.id },
    });
    return NextResponse.json({ ok: true, schedule: null });
  }

  let parsedStartedAt: Date | null | undefined = undefined;
  if (parsed.data.startedAt !== undefined) {
    if (!parsed.data.startedAt) {
      parsedStartedAt = null;
    } else {
      const dt = new Date(parsed.data.startedAt);
      if (Number.isNaN(dt.getTime())) {
        return NextResponse.json(
          { error: "Başlangıç tarihi geçerli değil." },
          { status: 400 },
        );
      }
      parsedStartedAt = dt;
    }
  }

  const nextDuration =
    parsed.data.durationDays === undefined ? undefined : parsed.data.durationDays;

  // Her iki özel alan da null ise kaydı temizle (otomatik sıralı takvime dön)
  const existing = await prisma.userTrackSchedule.findUnique({
    where: { userId_trackId: { userId, trackId: track.id } },
  });

  const finalDuration =
    nextDuration !== undefined ? nextDuration : (existing?.durationDays ?? null);
  const finalStartedAt =
    parsedStartedAt !== undefined ? parsedStartedAt : (existing?.startedAt ?? null);

  if (finalDuration === null && finalStartedAt === null) {
    await prisma.userTrackSchedule.deleteMany({
      where: { userId, trackId: track.id },
    });
    return NextResponse.json({ ok: true, schedule: null });
  }

  const schedule = await prisma.userTrackSchedule.upsert({
    where: { userId_trackId: { userId, trackId: track.id } },
    update: {
      durationDays: finalDuration,
      startedAt: finalStartedAt,
    },
    create: {
      userId,
      trackId: track.id,
      durationDays: finalDuration,
      startedAt: finalStartedAt,
    },
  });

  return NextResponse.json({ ok: true, schedule });
}
