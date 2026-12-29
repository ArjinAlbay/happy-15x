import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface SelfCritiqueRow {
  id: string;
  userId: string;
  trackId: string;
  title: string;
  content: string;
  plan: string | null;
  readByAdmin: boolean;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SelfCritiqueWithTrack extends SelfCritiqueRow {
  track: { id: string; title: string };
}

export interface SelfCritiqueAdminItem extends SelfCritiqueRow {
  track: { id: string; title: string };
  user: {
    id: string;
    name: string | null;
    username: string | null;
    githubUsername: string | null;
  };
}

function isMissingSelfCritiqueTableError(err: unknown): boolean {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    (err.code === "P2021" || err.code === "P2022")
  ) {
    return true;
  }
  const msg = err instanceof Error ? err.message : "";
  return msg.includes("SelfCritique");
}

export async function safeLoadUserSelfCritiques(
  userId: string,
): Promise<SelfCritiqueWithTrack[]> {
  try {
    return await prisma.selfCritique.findMany({
      where: { userId },
      include: { track: { select: { id: true, title: true } } },
      orderBy: { updatedAt: "desc" },
    });
  } catch (err) {
    if (isMissingSelfCritiqueTableError(err)) {
      return [];
    }
    throw err;
  }
}

export async function safeLoadAllSelfCritiques(): Promise<
  SelfCritiqueAdminItem[]
> {
  try {
    return await prisma.selfCritique.findMany({
      include: {
        track: { select: { id: true, title: true } },
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            githubUsername: true,
          },
        },
      },
      orderBy: [{ readByAdmin: "asc" }, { updatedAt: "desc" }],
      take: 50,
    });
  } catch (err) {
    if (isMissingSelfCritiqueTableError(err)) {
      return [];
    }
    throw err;
  }
}
