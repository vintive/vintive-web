import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SignJWT } from "jose";

/**
 * 로그인된 사용자에게 인스타그램 연동용 일회성 토큰 발급
 * POST /api/instagram/link-token
 * Body: { access_token } - Supabase 세션의 access_token (클라이언트에서 전달)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const accessToken = body.access_token ?? request.headers.get("authorization")?.replace("Bearer ", "");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const secret = process.env.INSTAGRAM_LINK_SECRET;

    if (!secret) {
      return NextResponse.json(
        { error: "서버 설정 오류: INSTAGRAM_LINK_SECRET이 없습니다." },
        { status: 500 },
      );
    }

    if (!accessToken) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    // 토큰마다 고유 ID(jti)를 두고 DB에 저장한다. save-session이 이 값을 한 번만 받아준다.
    // 새로 발급하면 값이 덮어써져 이전 토큰은 자동으로 무효가 된다.
    const jti = crypto.randomUUID();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) {
      console.error("[link-token] SUPABASE_SERVICE_ROLE_KEY가 없습니다.");
      return NextResponse.json({ error: "서버 설정 오류" }, { status: 500 });
    }
    const { error: jtiError } = await createClient(supabaseUrl, serviceKey)
      .from("profiles")
      .update({ ig_link_jti: jti })
      .eq("id", user.id);

    if (jtiError) {
      console.error("[link-token] jti 저장 실패", jtiError);
      return NextResponse.json({ error: "토큰 발급 실패" }, { status: 500 });
    }

    const token = await new SignJWT({ profileId: user.id, purpose: "ig_link" })
      .setProtectedHeader({ alg: "HS256" })
      .setJti(jti)
      .setExpirationTime("10m")
      .sign(new TextEncoder().encode(secret));

    const apiUrl =
      process.env.NEXT_PUBLIC_VERCEL_URL
        ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`
        : request.headers.get("origin") || "http://localhost:3000";

    const command = `npx ts-node scripts/link-instagram.ts --token=${token} --api-url=${apiUrl}`;

    return NextResponse.json({
      token,
      apiUrl,
      command,
      expiresIn: 600,
    });
  } catch (e: any) {
    console.error("[link-token]", e);
    return NextResponse.json(
      { error: e.message || "토큰 발급 실패" },
      { status: 500 },
    );
  }
}
