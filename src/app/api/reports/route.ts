import { NextRequest, NextResponse } from "next/server";
import { ProgressStatus, ReportStatus, Role } from "@prisma/client";
import { z } from "zod";
import { requireApiUser } from "@/lib/api-auth";
import { getWeekStart, parseWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  computeUserTrackTimeline,
  isTrackReportBlocked,
  safeLoadUserTrackSchedules,
} from "@/lib/schedule";
import { detectPossibleSecrets } from "@/lib/secrets-check";

const createReportSchema = z.object({
  title: z.string().trim().min(2, "Başlık en az 2 karakter olmalı.").max(160),
  content: z.string().trim().min(5, "Rapor metni çok kısa.").max(20000),
  weekStart: z.string().optional(),
  completedItemIds: z
    .array(z.string())
    .max(1, "Bir raporda en fazla 1 konu seçilebilir.")
    .optional(),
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
          username: true,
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

  if (user.role === Role.PARTICIPANT) {
    const revisionReports = await prisma.report.findMany({
      where: { userId: user.id, status: ReportStatus.REVISION_REQUESTED },
      select: { id: true, title: true },
    });
    if (revisionReports.length > 0) {
      const titles = revisionReports.map((r) => `"${r.title}"`).join(", ");
      return NextResponse.json(
        {
          error: `Tekrar yazılması istenen raporun var (${titles}). Önce mevcut raporunu Raporlarım sayfasından düzenleyip tekrar gönder, ardından yeni adımlara geçebilirsin.`,
        },
        { status: 403 },
      );
    }
  }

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

  const requestedIds = Array.from(new Set(parsed.data.completedItemIds ?? []));
  const validItems =
    requestedIds.length > 0
      ? await prisma.learningItem.findMany({
          where: { id: { in: requestedIds } },
          select: { id: true, trackId: true },
        })
      : [];
  const validItemIds = validItems.map((i) => i.id);

  const now = new Date();

  // Katılımcılar için süre dolumu ve dersin son günü rapor gönderme kilidi
  if (user.role === Role.PARTICIPANT) {
    const [tracks, userProgress, trackOverrides] = await Promise.all([
      prisma.learningTrack.findMany({
        include: { items: { select: { id: true } } },
        orderBy: { order: "asc" },
      }),
      prisma.learningProgress.findMany({
        where: { userId: user.id, status: ProgressStatus.COMPLETED },
        select: { itemId: true, status: true, completedAt: true, updatedAt: true },
      }),
      safeLoadUserTrackSchedules(user.id),
    ]);

    const timeline = computeUserTrackTimeline({
      userCreatedAt: user.createdAt,
      tracks,
      progress: userProgress,
      overrides: trackOverrides,
      now,
    });
    const scheduleByTrackId = new Map(timeline.map((s) => [s.trackId, s]));

    if (validItems.length > 0) {
      for (const item of validItems) {
        const trackSchedule = scheduleByTrackId.get(item.trackId);
        if (
          trackSchedule &&
          isTrackReportBlocked(trackSchedule.reportLockState)
        ) {
          return NextResponse.json(
            {
              error:
                trackSchedule.reportLockMessage ??
                "Bu eğitim için rapor gönderimi şu an kapalıdır.",
            },
            { status: 403 },
          );
        }
      }
    } else {
      // Konu seçilmemiş genel rapor: açık/başlamış ve tamamlanmamış tüm parkurlar kilitliyse engelle
      const activeIncompleteTracks = timeline.filter(
        (t) => !t.isCompleted && t.state !== "LOCKED",
      );
      if (
        activeIncompleteTracks.length > 0 &&
        activeIncompleteTracks.every((t) =>
          isTrackReportBlocked(t.reportLockState),
        )
      ) {
        const blockingTrack = activeIncompleteTracks[0];
        return NextResponse.json(
          {
            error:
              blockingTrack.reportLockMessage ??
              "Aktif eğitimin rapor gönderim penceresi kapalıdır.",
          },
          { status: 403 },
        );
      }
    }
  }

  const report = await prisma.$transaction(async (tx) => {
    const created = await tx.report.create({
      data: {
        userId: user.id,
        weekStart,
        title: parsed.data.title,
        content: parsed.data.content,
        completedItemIds: validItemIds,
        links: parsed.data.links ?? [],
        blockers: parsed.data.blockers || null,
      },
    });

    for (const itemId of validItemIds) {
      await tx.learningProgress.upsert({
        where: { userId_itemId: { userId: user.id, itemId } },
        update: {
          status: ProgressStatus.COMPLETED,
          completedAt: now,
        },
        create: {
          userId: user.id,
          itemId,
          status: ProgressStatus.COMPLETED,
          completedAt: now,
        },
      });
    }

    await tx.user.update({
      where: { id: user.id },
      data: { lastActiveAt: now },
    });

    return created;
  });

  return NextResponse.json(
    { report, completedItemIds: validItemIds },
    { status: 201 },
  );
}
