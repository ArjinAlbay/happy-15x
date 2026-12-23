import { NextRequest, NextResponse } from "next/server";
import { getAppProfile } from "@/config/profile";
import { ingestWebhookPayload, verifyGithubSignature } from "@/lib/github";

export async function POST(req: NextRequest) {
  if (!getAppProfile().features.githubSync) {
    return NextResponse.json({ error: "Bu modül aktif değil." }, { status: 404 });
  }
  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256");
  const eventName = req.headers.get("x-github-event") ?? "";

  if (!verifyGithubSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Geçersiz webhook imzası." }, { status: 401 });
  }

  if (eventName === "ping") {
    return NextResponse.json({ ok: true, event: "ping" });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON gövdesi." }, { status: 400 });
  }

  const result = await ingestWebhookPayload(eventName, payload);
  return NextResponse.json({ ok: true, event: eventName, ...result });
}
