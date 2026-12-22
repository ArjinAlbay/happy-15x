import { NextRequest, NextResponse } from "next/server";
import { requireAdminOrApiKey } from "@/lib/api-auth";
import { parseWeekStart } from "@/lib/dates";
import { buildWeeklySummary } from "@/lib/summary";

export async function GET(req: NextRequest) {
  const { error } = await requireAdminOrApiKey(req);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const weekStart = parseWeekStart(searchParams.get("weekStart"));
  const summary = await buildWeeklySummary(weekStart);

  return NextResponse.json(summary);
}
