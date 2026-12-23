import { NextRequest, NextResponse } from "next/server";
import { AttendanceStatus } from "@prisma/client";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const attendanceSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["PRESENT", "LATE", "EXCUSED", "ABSENT", "CLEAR"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!getAppProfile().features.meetings) {
    return NextResponse.json({ error: "Bu modül aktif değil." }, { status: 404 });
  }
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id: meetingId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = attendanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz yoklama verisi." }, { status: 400 });
  }

  if (parsed.data.status === "CLEAR") {
    await prisma.meetingAttendance.deleteMany({
      where: { meetingId, userId: parsed.data.userId },
    });
    return NextResponse.json({ ok: true, status: null });
  }

  const record = await prisma.meetingAttendance.upsert({
    where: {
      meetingId_userId: { meetingId, userId: parsed.data.userId },
    },
    update: {
      status: parsed.data.status as AttendanceStatus,
    },
    create: {
      meetingId,
      userId: parsed.data.userId,
      status: parsed.data.status as AttendanceStatus,
    },
  });

  return NextResponse.json({ attendance: record });
}
