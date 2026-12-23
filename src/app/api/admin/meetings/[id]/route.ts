import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const patchMeetingSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  occurredAt: z.string().optional(),
  notes: z.string().trim().max(15000).nullable().optional(),
  decisions: z.string().trim().max(8000).nullable().optional(),
  privateNotes: z.string().trim().max(8000).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!getAppProfile().features.meetings) {
    return NextResponse.json({ error: "Bu modül aktif değil." }, { status: 404 });
  }
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchMeetingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz toplantı verisi." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) data.title = parsed.data.title;
  if (parsed.data.occurredAt !== undefined) {
    const dt = new Date(parsed.data.occurredAt);
    if (!Number.isNaN(dt.getTime())) data.occurredAt = dt;
  }
  if (parsed.data.notes !== undefined) data.notes = parsed.data.notes || null;
  if (parsed.data.decisions !== undefined) data.decisions = parsed.data.decisions || null;
  if (parsed.data.privateNotes !== undefined) {
    data.privateNotes = parsed.data.privateNotes || null;
  }

  const meeting = await prisma.meeting.update({
    where: { id },
    data,
  });

  return NextResponse.json({ meeting });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!getAppProfile().features.meetings) {
    return NextResponse.json({ error: "Bu modül aktif değil." }, { status: 404 });
  }
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  await prisma.meeting.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
