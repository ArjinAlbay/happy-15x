import { NextRequest, NextResponse } from "next/server";
import { requireAdminOrApiKey } from "@/lib/api-auth";
import { syncTeamGithubRepo } from "@/lib/github";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { error } = await requireAdminOrApiKey(req);
  if (error) return error;

  const body = (await req.json().catch(() => ({}))) as { teamId?: string };

  if (body.teamId) {
    const result = await syncTeamGithubRepo(body.teamId);
    return NextResponse.json({ results: [result] });
  }

  const teams = await prisma.team.findMany({
    where: { githubRepo: { not: null } },
    select: { id: true },
  });

  const results = [];
  for (const team of teams) {
    results.push(await syncTeamGithubRepo(team.id));
  }

  return NextResponse.json({ results });
}
