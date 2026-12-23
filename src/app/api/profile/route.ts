import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  personalRepoUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://github.com/") ||
        val.startsWith("http://github.com/"),
      "Geçerli bir GitHub URL'i girin (https://github.com/...).",
    )
    .optional(),
  statusNote: z.string().trim().max(240).optional(),
});

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireApiUser();
  if (error || !user) return error!;

  const body = await req.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz veri." },
      { status: 400 },
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name ?? user.name,
      personalRepoUrl:
        parsed.data.personalRepoUrl !== undefined
          ? parsed.data.personalRepoUrl || null
          : user.personalRepoUrl,
      statusNote:
        parsed.data.statusNote !== undefined
          ? parsed.data.statusNote || null
          : user.statusNote,
      lastActiveAt: new Date(),
    },
    select: {
      id: true,
      name: true,
      username: true,
      githubUsername: true,
      personalRepoUrl: true,
      statusNote: true,
    },
  });

  return NextResponse.json({ user: updated });
}
