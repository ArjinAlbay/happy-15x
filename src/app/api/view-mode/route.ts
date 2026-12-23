import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { getAppProfile } from "@/config/profile";
import { getApiUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const user = await getApiUser();
  const baseUrl = req.nextUrl.origin;

  if (!user) {
    return NextResponse.redirect(new URL("/login", baseUrl));
  }

  if (user.role !== Role.ADMIN) {
    return NextResponse.redirect(new URL("/dashboard", baseUrl));
  }

  const mode =
    req.nextUrl.searchParams.get("mode") === "participant"
      ? "participant"
      : "admin";

  const profile = getAppProfile();
  const targetPath = mode === "participant" ? "/dashboard" : "/admin";
  const res = NextResponse.redirect(new URL(targetPath, baseUrl));
  res.cookies.set(profile.brand.viewModeCookie, mode, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return res;
}
