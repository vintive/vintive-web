import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { subscribeWebhooks } from "@/lib/instagram-graph";
import {
  exchangeCodeForShortLivedToken,
  exchangeForLongLivedToken,
  fetchInstagramMe,
  getInstagramAppCredentials,
  getOAuthRedirectUri,
  verifyOAuthState,
} from "@/lib/instagram-oauth";

function adminRedirect(origin: string, query: Record<string, string>) {
  const q = new URLSearchParams(query);
  return NextResponse.redirect(`${origin}/admin?${q.toString()}`);
}

/**
 * GET /api/instagram/oauth/callback?code=&state=
 * Instagram OAuth 콜백 → 토큰 저장 → /admin 리다이렉트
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
    const { appId, appSecret } = getInstagramAppCredentials();
    const profileId = await verifyOAuthState(state);
    const redirectUri = getOAuthRedirectUri(origin);

    // Instagram sometimes appends #_ to the code
    const cleanCode = code.replace(/#_+$/, "");

    const short = await exchangeCodeForShortLivedToken({
      code: cleanCode,
      redirectUri,
      appId,
      appSecret,
    });

    const longLived = await exchangeForLongLivedToken({
      shortLivedToken: short.access_token,
      appSecret,
    });

    const me = await fetchInstagramMe(longLived.access_token);
    if (me.account_type && me.account_type === "PERSONAL") {
      return adminRedirect(origin, {
        ig_oauth: "error",
        msg: "professional_account_required",
      });
    }
    const igUserId = String(me.user_id || me.id || short.user_id);
    const username = me.username || null;
    const expiresAt = new Date(
      Date.now() + (longLived.expires_in || 60 * 24 * 3600) * 1000,
    ).toISOString();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!serviceKey) {
      throw new Error("SUPABASE_SERVICE_ROLE_KEY가 없습니다.");
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const updatePayload: Record<string, unknown> = {
      instagram_user_id: igUserId,
      instagram_access_token: longLived.access_token,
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
      return adminRedirect(origin, {
        ig_oauth: "error",
        msg: "db_save_failed",
      });
    }

    // 구독 실패해도 토큰 저장은 유지 (재연동/재시도로 복구 가능)
    try {
      await subscribeWebhooks(igUserId, longLived.access_token);
    } catch (e: any) {
      console.error("[oauth/callback] subscribeWebhooks", e);
      return adminRedirect(origin, {
        ig_oauth: "error",
        msg: "webhook_subscribe_failed",
      });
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
