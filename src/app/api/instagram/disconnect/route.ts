import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase-admin";

/**
 * POST /api/instagram/disconnect
 * Body: { access_token } — Supabase 세션 access_token (또는 Authorization: Bearer)
 * 로그인한 셀러의 인스타 연동 정보(토큰·계정 ID·만료일·방식)를 서버에서 삭제한다.
 * 토큰 컬럼은 브라우저가 쓸 수 없어 이 API(service role)로만 지운다.
 * Instagram 쪽 앱 권한 철회는 인스타그램 설정의 「앱 및 웹사이트」에서 별도로 한다.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const accessToken =
    body.access_token ??
    request.headers.get("authorization")?.replace("Bearer ", "");
  if (!accessToken) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
  const {
    data: { user },
    error: authError,
  } = await anon.auth.getUser(accessToken);
  if (authError || !user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const { error } = await createAdminClient()
    .from("profiles")
    .update({
      instagram_access_token: null,
      instagram_user_id: null,
      instagram_token_expires_at: null,
      instagram_link_method: null,
    })
    .eq("id", user.id);
  if (error) {
    console.error("[disconnect]", error.message);
    return NextResponse.json({ error: "연동 해제에 실패했습니다." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
