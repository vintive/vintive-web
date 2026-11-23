import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { getInstagramAppCredentials } from "@/lib/instagram-oauth";

function isValidSignature(rawBody: string, header: string | null) {
  if (!header?.startsWith("sha256=")) return false;
  const { appSecret } = getInstagramAppCredentials();
  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  const received = Buffer.from(header.slice("sha256=".length), "hex");
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

/**
 * GET /api/instagram/webhook
 * Meta 콜백 URL 등록 시 verify token 확인 → challenge 반환
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const verifyToken = process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN;

  if (
    verifyToken &&
    p.get("hub.mode") === "subscribe" &&
    p.get("hub.verify_token") === verifyToken
  ) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

/**
 * POST /api/instagram/webhook
 * X-Hub-Signature-256 검증 후 이벤트 파싱.
 * 주문 처리(auction.ts → private reply)는 다음 단계에서 연결.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  if (!isValidSignature(rawBody, request.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }

  for (const entry of payload?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      if (change.field === "live_comments") {
        console.log("[ig-webhook] live_comment", entry.id, change.value);
      }
    }
  }

  // Meta는 빠른 200 응답을 요구 (실패 시 재시도)
  return NextResponse.json({ ok: true });
}
