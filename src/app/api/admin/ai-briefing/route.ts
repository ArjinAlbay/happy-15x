import { NextRequest, NextResponse } from "next/server";
import { requireAdminOrApiKey } from "@/lib/api-auth";
import { parseWeekStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { generateAndSaveAiBriefing } from "@/lib/summary";

export async function GET(req: NextRequest) {
  const { error } = await requireAdminOrApiKey(req);
  if (error) return error;

  const briefings = await prisma.aiBriefing.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json({ briefings });
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdminOrApiKey(req);
  if (error) return error;

  const body = (await req.json().catch(() => ({}))) as { weekStart?: string };
  const weekStart = parseWeekStart(body.weekStart);
  const briefing = await generateAndSaveAiBriefing(weekStart);

  return NextResponse.json({ briefing }, { status: 201 });
}
