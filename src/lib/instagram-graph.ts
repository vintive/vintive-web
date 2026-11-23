const GRAPH = "https://graph.instagram.com";
const GRAPH_V = `${GRAPH}/v25.0`;

const WEBHOOK_FIELDS = "live_comments,comments,messages";

async function parse(res: Response, fallback: string) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || fallback);
  }
  return data;
}

/**
 * 라이브 댓글에 private reply 발송 (라이브 방송 중 + 댓글당 1회만 가능)
 */
export async function sendPrivateReply(
  igId: string,
  token: string,
  commentId: string,
  text: string,
) {
  const res = await fetch(`${GRAPH_V}/${igId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      recipient: { comment_id: commentId },
      message: { text },
    }),
  });
  return (await parse(res, "private reply 발송 실패")) as {
    recipient_id: string;
    message_id: string;
  };
}

/** 셀러 계정의 웹훅 구독 등록 (live_comments, comments, messages) */
export async function subscribeWebhooks(token: string) {
  const q = new URLSearchParams({
    subscribed_fields: WEBHOOK_FIELDS,
    access_token: token,
  });
  const res = await fetch(`${GRAPH}/me/subscribed_apps?${q.toString()}`, {
    method: "POST",
  });
  return (await parse(res, "웹훅 구독 등록 실패")) as { success: boolean };
}

/** long-lived 토큰 갱신 (발급 24시간 이후, 만료 전에만 가능) */
export async function refreshLongLivedToken(token: string) {
  const q = new URLSearchParams({
    grant_type: "ig_refresh_token",
    access_token: token,
  });
  const res = await fetch(`${GRAPH}/refresh_access_token?${q.toString()}`);
  return (await parse(res, "토큰 갱신 실패")) as {
    access_token: string;
    token_type: string;
    expires_in: number;
  };
}
