import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { jwtVerify } from "jose";

/**
 * 확장 프로그램/스크립트에서 인스타그램 세션 저장 요청
 * POST /api/instagram/save-session
 * Body: { token, session: { cookies, origins }, instagram_id? }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, session, instagram_id } = body;

    if (!token || !session?.cookies) {
      return NextResponse.json(
        { error: "token과 session이 필요합니다." },
        { status: 400 },
      );
    }

    const secret = process.env.INSTAGRAM_LINK_SECRET;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!secret || !serviceKey) {
      return NextResponse.json(
        { error: "서버 설정 오류: INSTAGRAM_LINK_SECRET 또는 Supabase 키가 없습니다." },
        { status: 500 },
      );
    }

    let profileId: string;
    let jti: string;
    try {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(secret),
      );
      if (payload.purpose !== "ig_link" || !payload.profileId || !payload.jti) {
        throw new Error("Invalid token");
      }
      profileId = payload.profileId as string;
      jti = payload.jti;
    } catch {
      return NextResponse.json(
        { error: "유효하지 않거나 만료된 토큰입니다. 웹에서 '연동하기'를 다시 눌러주세요." },
        { status: 401 },
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    const updatePayload: {
      instagram_session: unknown;
      instagram_id?: string;
      ig_link_jti: null;
    } = {
      instagram_session: session,
      ig_link_jti: null, // 저장과 동시에 토큰 폐기
    };
    if (instagram_id && typeof instagram_id === "string" && instagram_id.trim()) {
      updatePayload.instagram_id = instagram_id.trim();
    }

    // jti가 일치할 때만 갱신하는 조건부 UPDATE: 확인과 폐기가 한 번에 일어나서
    // 같은 토큰으로 동시에 두 번 요청해도 한 번만 통과한다.
    const { data: updated, error } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", profileId)
      .eq("ig_link_jti", jti)
      .select("id");

    if (error) {
      console.error("[save-session]", error);
      return NextResponse.json(
        { error: "DB 저장 실패: " + error.message },
        { status: 500 },
      );
    }

    if (!updated || updated.length === 0) {
      return NextResponse.json(
        { error: "이미 사용된 토큰입니다. 웹에서 '연동하기'를 다시 눌러주세요." },
        { status: 401 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "인스타그램 연동이 완료되었습니다.",
    });
  } catch (e: any) {
    console.error("[save-session]", e);
    return NextResponse.json(
      { error: e.message || "저장 실패" },
      { status: 500 },
    );
  }
}
