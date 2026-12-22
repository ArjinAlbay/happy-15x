import { NextRequest, NextResponse } from "next/server";
import { ingestWebhookPayload, verifyGithubSignature } from "@/lib/github";

export async function POST(req: NextRequest) {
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
