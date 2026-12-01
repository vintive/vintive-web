import { SignJWT, jwtVerify } from "jose";

// Unified Login(Facebook Login for Business 구성): 권한은 구성(config_id)에 정의되어 있어 scope를 보내지 않는다.
const GRAPH = "https://graph.facebook.com/v27.0";

export function getMetaAppCredentials() {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const configId = process.env.INSTAGRAM_CONFIG_ID;
  if (!appId || !appSecret || !configId) {
    throw new Error(
      "META_APP_ID / META_APP_SECRET / INSTAGRAM_CONFIG_ID 가 설정되지 않았습니다.",
    );
  }
  return { appId, appSecret, configId };
}

export function getOAuthRedirectUri(requestOrigin?: string | null) {
  if (process.env.INSTAGRAM_OAUTH_REDIRECT_URI) {
    return process.env.INSTAGRAM_OAUTH_REDIRECT_URI;
  }
  const origin =
    requestOrigin ||
    (process.env.NEXT_PUBLIC_VERCEL_URL
      ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`
      : "http://localhost:3000");
  return `${origin.replace(/\/$/, "")}/api/instagram/oauth/callback`;
}

export function buildLoginUrl(params: {
  appId: string;
  configId: string;
  redirectUri: string;
  state: string;
}) {
  const q = new URLSearchParams({
    client_id: params.appId,
    config_id: params.configId,
    redirect_uri: params.redirectUri,
    response_type: "code",
    override_default_response_type: "true",
    state: params.state,
  });
  return `https://www.facebook.com/dialog/oauth?${q.toString()}`;
}

export async function createOAuthState(profileId: string) {
  const secret = process.env.INSTAGRAM_LINK_SECRET;
  if (!secret) throw new Error("INSTAGRAM_LINK_SECRET이 없습니다.");
  return new SignJWT({ profileId, purpose: "ig_oauth" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("15m")
    .sign(new TextEncoder().encode(secret));
}

export async function verifyOAuthState(state: string) {
  const secret = process.env.INSTAGRAM_LINK_SECRET;
  if (!secret) throw new Error("INSTAGRAM_LINK_SECRET이 없습니다.");
  const { payload } = await jwtVerify(
    state,
    new TextEncoder().encode(secret),
  );
  if (payload.purpose !== "ig_oauth" || !payload.profileId) {
    throw new Error("Invalid OAuth state");
  }
  return payload.profileId as string;
}

/** authorization code → 시스템 사용자 액세스 토큰 (구성에 따라 만료 없음) */
export async function exchangeCodeForToken(params: {
  code: string;
  redirectUri: string;
  appId: string;
  appSecret: string;
}) {
  const q = new URLSearchParams({
    client_id: params.appId,
    client_secret: params.appSecret,
    redirect_uri: params.redirectUri,
    code: params.code,
  });
  const res = await fetch(`${GRAPH}/oauth/access_token?${q.toString()}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || "토큰 교환 실패");
  }
  return data as {
    access_token: string;
    token_type?: string;
    expires_in?: number; // 만료 없는 토큰이면 없음
  };
}

/** 연동한 셀러가 공유한 인스타그램 프로페셔널 계정 목록 */
export async function fetchAssignedInstagramAccounts(accessToken: string) {
  const q = new URLSearchParams({
    fields: "id,username",
    access_token: accessToken,
  });
  const res = await fetch(`${GRAPH}/me/assigned_instagram_accounts?${q.toString()}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || "인스타그램 계정 조회 실패");
  }
  return (data.data ?? []) as Array<{ id: string; username?: string }>;
}
