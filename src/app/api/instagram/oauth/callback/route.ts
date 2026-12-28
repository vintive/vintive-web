import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { subscribeWebhooks } from "@/lib/instagram-graph";
import { encryptToken } from "@/lib/token-crypto";
import {
  exchangeCodeForToken,
  fetchAssignedInstagramAccounts,
  getMetaAppCredentials,
  getOAuthRedirectUri,
  verifyOAuthState,
} from "@/lib/instagram-oauth";

const ALREADY_LINKED_MESSAGE =
  "이 인스타그램 계정은 이미 다른 빈티브 계정에 연동되어 있습니다. 기존 계정에서 연동을 해제한 뒤 다시 시도해 주세요.";

function adminRedirect(origin: string, query: Record<string, string>) {
  const q = new URLSearchParams(query);
  return NextResponse.redirect(`${origin}/admin?${q.toString()}`);
}

/**
 * GET /api/instagram/oauth/callback?code=&state=
 * Unified Login 콜백 → 토큰·인스타 계정 저장 → /admin 리다이렉트
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const error = request.nextUrl.searchParams.get("error");
  const errorReason = request.nextUrl.searchParams.get("error_reason");

  if (error) {
    return adminRedirect(origin, {
      ig_oauth: "error",
      msg: errorReason || error,
    });
  }

  if (!code || !state) {
    return adminRedirect(origin, {
      ig_oauth: "error",
      msg: "missing_code_or_state",
    });
  }

  try {
    const { appId, appSecret } = getMetaAppCredentials();
    const profileId = await verifyOAuthState(state);
    const redirectUri = getOAuthRedirectUri(origin);

    const token = await exchangeCodeForToken({
      code,
      redirectUri,
      appId,
      appSecret,
    });

    const accounts = await fetchAssignedInstagramAccounts(token.access_token);
    if (!accounts.length) {
      return adminRedirect(origin, {
        ig_oauth: "error",
        msg: "no_instagram_account",
      });
    }
    if (accounts.length > 1) {
      console.warn("[oauth/callback] 인스타 계정이 여러 개라 첫 번째를 사용", accounts.length);
    }
    const igUserId = accounts[0].id;
    const username = accounts[0].username || null;
    // 만료 없는 시스템 사용자 토큰이면 expires_in이 없다.
    const expiresAt = token.expires_in
      ? new Date(Date.now() + token.expires_in * 1000).toISOString()
      : null;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceKey) {
      throw new Error("SUPABASE_SERVICE_ROLE_KEY가 없습니다.");
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    // 한 인스타 계정은 하나의 빈티브 계정에만 연동한다. (자기 프로필의 재연동은 허용)
    const { data: linkedElsewhere } = await supabase
      .from("profiles")
      .select("id")
      .eq("instagram_user_id", igUserId)
      .neq("id", profileId)
      .limit(1);
    if (linkedElsewhere && linkedElsewhere.length > 0) {
      return adminRedirect(origin, { ig_oauth: "error", msg: ALREADY_LINKED_MESSAGE });
    }

    const updatePayload: Record<string, unknown> = {
      instagram_user_id: igUserId,
      // 토큰은 암호화해서 저장한다(계정 ID를 AAD로 묶음)
      instagram_access_token: encryptToken(token.access_token, igUserId),
      instagram_token_expires_at: expiresAt,
      instagram_link_method: "oauth",
    };
    if (username) updatePayload.instagram_id = username;

    const { error: dbError } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", profileId);

    if (dbError) {
      console.error("[oauth/callback] db", dbError);
      // 위의 검사와 저장 사이에 다른 계정이 먼저 연동한 경우(유니크 인덱스 위반)
      if (dbError.code === "23505") {
        return adminRedirect(origin, { ig_oauth: "error", msg: ALREADY_LINKED_MESSAGE });
      }
      return adminRedirect(origin, {
        ig_oauth: "error",
        msg: "db_save_failed",
      });
    }

    // 웹훅 구독은 폴링 방식에서는 필수가 아니라서 실패해도 연동은 성공으로 처리한다.
    try {
      await subscribeWebhooks(igUserId, token.access_token);
    } catch (e: any) {
      console.error("[oauth/callback] subscribeWebhooks", e);
    }

    return adminRedirect(origin, { ig_oauth: "ok" });
  } catch (e: any) {
    console.error("[oauth/callback]", e);
    return adminRedirect(origin, {
      ig_oauth: "error",
      msg: encodeURIComponent(e.message || "oauth_failed").slice(0, 200),
    });
  }
}
