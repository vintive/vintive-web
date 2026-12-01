import { after, NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { handleLiveComment } from "@/lib/auction";

function isValidSignature(rawBody: string, header: string | null) {
  if (!header?.startsWith("sha256=")) return false;
  const received = Buffer.from(header.slice("sha256=".length), "hex");
  // 서명 키가 Instagram 앱 시크릿인지 Meta 앱 기본 시크릿인지 문서가 모호해 둘 다 허용
  const secrets = [
    process.env.META_APP_SECRET,
    process.env.META_INSTAGRAM_APP_SECRET,
  ].filter((v): v is string => !!v);
  return secrets.some((secret) => {
    const expected = createHmac("sha256", secret).update(rawBody).digest();
    return (
      received.length === expected.length && timingSafeEqual(received, expected)
    );
  });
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
 * 200을 먼저 응답한 뒤 after()에서 주문 처리(auction.ts → private reply).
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

  const baseUrl = process.env.APP_BASE_URL ?? request.nextUrl.origin;
  for (const entry of payload?.entry ?? []) {
    // Instagram Login 예시는 field/value가 entry 바로 아래에 오는 형태도 있어 둘 다 처리
    const changes = entry?.changes ?? (entry?.field ? [entry] : []);
    if (!changes.length) {
      console.log("[ig-webhook] entry keys", Object.keys(entry ?? {}).join(","));
    }
    for (const change of changes) {
      if (change.field !== "live_comments") {
        // 수신 여부 진단용: 값은 남기지 않고 필드 이름만 기록
        console.log("[ig-webhook] other field", change.field);
        continue;
      }
      const v = change.value;
      console.log("[ig-webhook] live_comment", entry.id, JSON.stringify(v));
      // 댓글 ID 키가 payload 형태에 따라 comment_id 또는 id
      const commentId = v?.comment_id ?? v?.id;
      if (!commentId || !v?.from?.username || typeof v?.text !== "string") continue;
      after(() =>
        handleLiveComment(
          {
            igUserId: String(entry.id),
            commentId: String(commentId),
            username: v.from.username,
            text: v.text,
          },
          baseUrl,
        ).catch((e) => console.error("[ig-webhook] 처리 실패", e)),
      );
    }
  }

  // Meta는 빠른 200 응답을 요구 (실패 시 재시도)
  return NextResponse.json({ ok: true });
}
