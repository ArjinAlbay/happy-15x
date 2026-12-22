import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  await prisma.learningItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
