import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const createMeetingSchema = z.object({
  title: z.string().trim().min(2, "Toplantı başlığı gerekli.").max(160),
  occurredAt: z.string().min(1),
  notes: z.string().trim().max(15000).optional(),
  decisions: z.string().trim().max(8000).optional(),
  privateNotes: z.string().trim().max(8000).optional(),
});

export async function GET() {
  if (!getAppProfile().features.meetings) {
    return NextResponse.json({ error: "Bu modül aktif değil." }, { status: 404 });
  }
  const { error } = await requireApiAdmin();
  if (error) return error;

  const meetings = await prisma.meeting.findMany({
    include: {
      attendances: {
        select: { userId: true, status: true },
      },
    },
    orderBy: { occurredAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ meetings });
}

export async function POST(req: NextRequest) {
  if (!getAppProfile().features.meetings) {
    return NextResponse.json({ error: "Bu modül aktif değil." }, { status: 404 });
  }
  const { error } = await requireApiAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = createMeetingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz toplantı verisi." },
      { status: 400 },
    );
  }

  const date = new Date(parsed.data.occurredAt);
  if (Number.isNaN(date.getTime())) {
    return NextResponse.json({ error: "Geçersiz tarih." }, { status: 400 });
  }

  const meeting = await prisma.meeting.create({
    data: {
      title: parsed.data.title,
      occurredAt: date,
      notes: parsed.data.notes || null,
      decisions: parsed.data.decisions || null,
      privateNotes: parsed.data.privateNotes || null,
    },
  });

  return NextResponse.json({ meeting }, { status: 201 });
}
