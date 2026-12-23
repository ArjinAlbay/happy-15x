import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const createTeamSchema = z.object({
  name: z.string().trim().min(2, "Takım adı gerekli.").max(80),
  projectName: z.string().trim().min(2, "Proje adı gerekli.").max(120),
  description: z.string().trim().max(500).optional(),
  githubRepo: z
    .string()
    .trim()
    .max(200)
    .transform((v) => {
      if (!v) return "";
      const cleaned = v
        .replace(/^https?:\/\/github\.com\//i, "")
        .replace(/\.git$/i, "")
        .replace(/^\/+|\/+$/g, "");
      return cleaned.includes("/")
        ? cleaned.toLowerCase()
        : `${(process.env.GITHUB_ORG ?? "happyhackingspace").toLowerCase()}/${cleaned.toLowerCase()}`;
    })
    .optional(),
  demoUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (v) => v === "" || v.startsWith("https://") || v.startsWith("http://"),
      "Demo linki https:// ile başlamalıdır.",
    )
    .optional(),
});

export async function GET() {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const teams = await prisma.team.findMany({
    include: {
      members: {
        select: {
          id: true,
          name: true,
          username: true,
          githubUsername: true,
          avatarUrl: true,
          status: true,
        },
      },
      _count: {
        select: { githubEvents: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ teams });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = createTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz takım verisi." },
      { status: 400 },
    );
  }

  const githubSync = getAppProfile().features.githubSync;

  try {
    const team = await prisma.team.create({
      data: {
        name: parsed.data.name,
        projectName: parsed.data.projectName,
        description: parsed.data.description || null,
        githubRepo: githubSync ? parsed.data.githubRepo || null : null,
        demoUrl: parsed.data.demoUrl || null,
      },
    });
    return NextResponse.json({ team }, { status: 201 });
  } catch {
    return NextResponse.json(
      {
        error: githubSync
          ? "Bu takım adı veya GitHub reposu zaten kullanılıyor."
          : "Bu takım adı zaten kullanılıyor.",
      },
      { status: 409 },
    );
  }
}
