import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await prisma.resource.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Kaynak bulunamadı." }, { status: 404 });
  }

  if (existing.userId !== user.id && user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 403 });
  }

  await prisma.resource.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
