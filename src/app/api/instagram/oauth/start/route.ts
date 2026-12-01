import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  buildLoginUrl,
  createOAuthState,
  getMetaAppCredentials,
  getOAuthRedirectUri,
} from "@/lib/instagram-oauth";

/**
 * POST /api/instagram/oauth/start
 * Body: { access_token } — Supabase session access_token
 * → { authorizeUrl }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const accessToken =
      body.access_token ??
      request.headers.get("authorization")?.replace("Bearer ", "");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    if (!accessToken) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    let appId: string;
    let configId: string;
    try {
      ({ appId, configId } = getMetaAppCredentials());
    } catch (e: any) {
      return NextResponse.json(
        { error: e.message || "Meta 앱 설정이 없습니다." },
        { status: 500 },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const origin = request.headers.get("origin");
    const redirectUri = getOAuthRedirectUri(origin);
    const state = await createOAuthState(user.id);
    const authorizeUrl = buildLoginUrl({ appId, configId, redirectUri, state });

    return NextResponse.json({ authorizeUrl, redirectUri });
  } catch (e: any) {
    console.error("[oauth/start]", e);
    return NextResponse.json(
      { error: e.message || "OAuth 시작 실패" },
      { status: 500 },
    );
  }
}
