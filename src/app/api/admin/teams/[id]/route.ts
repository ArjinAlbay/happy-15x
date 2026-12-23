import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppProfile } from "@/config/profile";
import { requireApiAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const patchTeamSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  projectName: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  githubRepo: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (!v) return null;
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
    .nullable()
    .refine(
      (v) =>
        v === null ||
        v === "" ||
        v.startsWith("https://") ||
        v.startsWith("http://"),
      "Demo linki https:// ile başlamalıdır.",
    )
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz takım verisi." }, { status: 400 });
  }

  const githubSync = getAppProfile().features.githubSync;

  try {
    const team = await prisma.team.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.projectName !== undefined
          ? { projectName: parsed.data.projectName }
          : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description || null }
          : {}),
        ...(githubSync && parsed.data.githubRepo !== undefined
          ? { githubRepo: parsed.data.githubRepo }
          : {}),
        ...(parsed.data.demoUrl !== undefined
          ? { demoUrl: parsed.data.demoUrl || null }
          : {}),
      },
    });
    return NextResponse.json({ team });
  } catch {
    return NextResponse.json(
      {
        error: githubSync
          ? "Takım güncellenemedi. Ad veya repo başka takımda kullanılıyor olabilir."
          : "Takım güncellenemedi. Bu takım adı başka takımda kullanılıyor olabilir.",
      },
      { status: 409 },
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  await prisma.team.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
