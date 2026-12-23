import { NextResponse } from "next/server";
import { getAppProfile } from "@/config/profile";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const profile = getAppProfile();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", service: profile.serviceName });
  } catch {
    return NextResponse.json(
      { status: "error", service: profile.serviceName },
      { status: 503 },
    );
  }
}
