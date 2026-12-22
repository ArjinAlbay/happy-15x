import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", service: "happy-15x" });
  } catch {
    return NextResponse.json(
      { status: "error", service: "happy-15x" },
      { status: 503 },
    );
  }
}
