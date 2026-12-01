import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { handleLiveComment } from "@/lib/auction";

function isAuthorized(header: string | null) {
  const secret = process.env.INGEST_SECRET;
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const received = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

/**
 * POST /api/instagram/ingest
 * 웹훅 대신 EC2 폴러(vintive-bot)가 조회한 라이브 댓글을 한 건씩 전달받아 주문 처리.
 * Authorization: Bearer <INGEST_SECRET>
 * body: { igUserId, commentId, username, text }
 */
export async function POST(request: NextRequest) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const { igUserId, commentId, username, text } = body ?? {};
  if (
    ![igUserId, commentId, username].every((v) => typeof v === "string" && v) ||
    typeof text !== "string"
  ) {
    return new NextResponse("Bad request", { status: 400 });
  }

  const baseUrl = process.env.APP_BASE_URL ?? request.nextUrl.origin;
  // private reply는 방송 중에만 가능해 응답 전에 처리를 끝낸다.
  await handleLiveComment({ igUserId, commentId, username, text }, baseUrl);
  return NextResponse.json({ ok: true });
}
