import { SignJWT, jwtVerify } from "jose";

const SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_comments",
  "instagram_business_manage_messages",
].join(",");

export function getInstagramAppCredentials() {
  const appId = process.env.META_INSTAGRAM_APP_ID;
  const appSecret = process.env.META_INSTAGRAM_APP_SECRET;
  if (!appId || !appSecret) {
    throw new Error(
      "META_INSTAGRAM_APP_ID / META_INSTAGRAM_APP_SECRET 이 설정되지 않았습니다.",
    );
  }
  return { appId, appSecret };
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

export function buildAuthorizeUrl(params: {
  appId: string;
  redirectUri: string;
  state: string;
}) {
  const q = new URLSearchParams({
    client_id: params.appId,
    redirect_uri: params.redirectUri,
    response_type: "code",
    scope: SCOPES,
    state: params.state,
  });
  return `https://www.instagram.com/oauth/authorize?${q.toString()}`;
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

/** authorization code → short-lived token */
export async function exchangeCodeForShortLivedToken(params: {
  code: string;
  redirectUri: string;
  appId: string;
  appSecret: string;
}) {
  const body = new URLSearchParams({
    client_id: params.appId,
    client_secret: params.appSecret,
    grant_type: "authorization_code",
    redirect_uri: params.redirectUri,
    code: params.code,
  });
  const res = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      data?.error_message || data?.error?.message || "숏 토큰 교환 실패",
    );
  }
  return data as {
    access_token: string;
    user_id: number | string;
  };
}

/** short-lived → long-lived (~60 days) */
export async function exchangeForLongLivedToken(params: {
  shortLivedToken: string;
  appSecret: string;
}) {
  const q = new URLSearchParams({
    grant_type: "ig_exchange_token",
    client_secret: params.appSecret,
    access_token: params.shortLivedToken,
  });
  const res = await fetch(
    `https://graph.instagram.com/access_token?${q.toString()}`,
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || "롱 토큰 교환 실패");
  }
  return data as {
    access_token: string;
    token_type: string;
    expires_in: number;
  };
}

export async function fetchInstagramMe(accessToken: string) {
  const q = new URLSearchParams({
    fields: "user_id,username,name,account_type",
    access_token: accessToken,
  });
  const res = await fetch(`https://graph.instagram.com/v25.0/me?${q.toString()}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || "Instagram me 조회 실패");
  }
  return data as {
    user_id?: string;
    id?: string;
    username?: string;
    name?: string;
    account_type?: string;
  };
}
