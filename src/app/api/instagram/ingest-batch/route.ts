import { NextRequest, NextResponse } from "next/server";
import { handleLiveCommentBatch } from "@/lib/auction";
import { isIngestAuthorized } from "@/lib/ingest-auth";

// 댓글이 몰려 낙찰·DM이 여러 건이어도 한 번에 끝나도록 실행 시간을 늘린다.
export const maxDuration = 60;

const MAX_COMMENTS = 100;

/**
 * POST /api/instagram/ingest-batch
 * 폴러가 한 번 조회로 얻은 같은 셀러의 라이브 댓글 여러 건을 **오래된 순서대로** 받아 주문 처리.
 * Authorization: Bearer <INGEST_SECRET>
 * body: { igUserId, comments: [{ commentId, username, text }] }  (최대 100건)
 * 응답: { results: [{ commentId, ok }] }  ok=false인 댓글만 다시 보내면 된다.
 */
export async function POST(request: NextRequest) {
  if (!isIngestAuthorized(request.headers.get("authorization"))) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const igUserId = body?.igUserId;
  const comments = body?.comments;
  if (
    typeof igUserId !== "string" ||
    !igUserId ||
    !Array.isArray(comments) ||
    comments.length === 0 ||
    comments.length > MAX_COMMENTS ||
    !comments.every(
      (c: unknown) =>
        !!c &&
        typeof (c as Record<string, unknown>).commentId === "string" &&
        !!(c as Record<string, unknown>).commentId &&
        typeof (c as Record<string, unknown>).username === "string" &&
        !!(c as Record<string, unknown>).username &&
        typeof (c as Record<string, unknown>).text === "string",
    )
  ) {
    return new NextResponse("Bad request", { status: 400 });
  }

  const baseUrl = process.env.APP_BASE_URL ?? request.nextUrl.origin;
  const results = await handleLiveCommentBatch(igUserId, comments, baseUrl);
  return NextResponse.json({ results });
}
