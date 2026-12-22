import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Role, UserStatus } from "@prisma/client";
import { auth } from "./auth";
import { prisma } from "./prisma";

export async function getApiUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user || user.status === UserStatus.PAUSED) {
    return null;
  }

  return user;
}

export async function requireApiUser() {
  const user = await getApiUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Oturum gerekli." }, { status: 401 }),
    };
  }
  return { user, error: null };
}

export async function requireApiAdmin() {
  const { user, error } = await requireApiUser();
  if (error || !user) return { user: null, error };
  if (user.role !== Role.ADMIN) {
    return {
      user: null,
      error: NextResponse.json({ error: "Bu işlem için yönetici yetkisi gerekli." }, { status: 403 }),
    };
  }
  return { user, error: null };
}

/**
 * Harici AI araçları için Bearer ADMIN_API_KEY veya aktif Admin oturumu doğrular.
 */
export async function requireAdminOrApiKey(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const expectedKey = process.env.ADMIN_API_KEY?.trim();

  if (expectedKey && authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const a = Buffer.from(token);
    const b = Buffer.from(expectedKey);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { authorized: true, error: null };
    }
    return {
      authorized: false,
      error: NextResponse.json({ error: "Geçersiz API anahtarı." }, { status: 401 }),
    };
  }

  const { error } = await requireApiAdmin();
  if (error) {
    return { authorized: false, error };
  }
  return { authorized: true, error: null };
}
