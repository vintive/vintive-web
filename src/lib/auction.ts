import { createAdminClient } from "@/lib/supabase-admin";
import { sendPrivateReply } from "@/lib/instagram-graph";
import { findOrderedSlot } from "@/lib/order-parser";
import { decryptToken } from "@/lib/token-crypto";

export type LiveComment = {
  igUserId: string; // 셀러 IG user id (webhook entry.id)
  commentId: string;
  username: string;
  text: string;
};

type Slot = {
  id: number;
  slot_number: number;
  name: string | null;
  price: number | null;
  payment_key: string | null;
};

type SellerContext = {
  supabase: ReturnType<typeof createAdminClient>;
  igUserId: string;
  token: string;
  slots: Slot[];
  baseUrl: string;
};

/** 셀러 프로필(토큰)과 활성 슬롯을 한 번만 읽는다. 연동된 셀러가 없으면 null. */
async function loadSellerContext(
  igUserId: string,
  baseUrl: string,
): Promise<SellerContext | null> {
  const supabase = createAdminClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, instagram_user_id, instagram_access_token")
    .eq("instagram_user_id", igUserId)
    .maybeSingle();
  if (!profile?.instagram_access_token) {
    console.log("[auction] 연동된 셀러 없음", igUserId);
    return null;
  }

  const { data: slots } = await supabase
    .from("product_slots")
    .select("id, slot_number, name, price, payment_key")
    .eq("owner_id", profile.id)
    .eq("status", "active");

  return {
    supabase,
    igUserId,
    token: decryptToken(profile.instagram_access_token, igUserId),
    slots: (slots ?? []) as Slot[],
    baseUrl,
  };
}

/**
 * 댓글 1건 처리: 주문 감지 → 낙찰 판정(DB 함수, 원자적) → private reply 발송.
 * 낙찰자는 이번 댓글 작성자와 다를 수 있다(먼저 줄 선 대기자 우선).
 * @returns 다시 시도해도 되는 일시 오류(낙찰 판정 실패)면 false
 */
async function processComment(
  ctx: SellerContext,
  c: { commentId: string; username: string; text: string },
): Promise<boolean> {
  const slot = findOrderedSlot(c.text, ctx.slots);
  if (!slot) return true;

  const { data: result, error } = await ctx.supabase.rpc("award_winner", {
    p_slot_id: slot.id,
    p_username: c.username,
    p_comment_id: c.commentId,
    p_message: c.text,
  });
  if (error) {
    console.error("[auction] award_winner 실패", error.message);
    return false;
  }
  console.log("[auction]", c.username, `${slot.slot_number}번`, result?.outcome);
  if (result?.outcome !== "won") return true;

  // 낙찰자 댓글(comment_id)로 DM. 과거 봇이 만든 후보는 comment_id가 없어 발송 불가.
  if (!result.comment_id) {
    console.warn("[auction] 낙찰자 comment_id 없음, DM 생략", result.username);
    return true;
  }

  const winSlot = ctx.slots.find((x) => x.id === slot.id) ?? slot;
  const payLink = `${ctx.baseUrl}/pay/${winSlot.payment_key || winSlot.id}`;
  const text = `구매 감사합니다.

- 상품명: ${winSlot.slot_number}번 상품(${winSlot.name}) 구매하신 상품이 맞는지 다시 한번 확인해주세요!
- 가격: ${(winSlot.price ?? 0).toLocaleString()}원

⚠️ [필독]
15분 내에 입금하지 않으시면 자동으로 취소되고 다음 대기자에게 넘어갑니다.

🔻 아래 링크를 눌러 결제해주세요!
${payLink}`;

  try {
    await sendPrivateReply(ctx.igUserId, ctx.token, result.comment_id, text);
    await ctx.supabase
      .from("winning_bids")
      .update({ dm_sent: true })
      .eq("id", result.winning_bid_id);
  } catch (e) {
    // 라이브 중 + 댓글당 1회만 가능해 재시도하지 않는다. dm_sent=false로 남겨 수동 확인.
    console.error("[auction] private reply 실패", result.username, e);
  }
  return true;
}

/** 댓글 1건 처리 (웹훅·단건 ingest용) */
export async function handleLiveComment(c: LiveComment, baseUrl: string) {
  const ctx = await loadSellerContext(c.igUserId, baseUrl);
  if (!ctx) return;
  await processComment(ctx, c);
}

/**
 * 같은 셀러의 댓글 여러 건을 입력 순서(오래된 순)대로 처리한다.
 * 셀러·슬롯 조회를 한 번만 하고, 슬롯에 매칭되는 댓글만 DB·DM 작업을 한다.
 * 결과의 ok=false인 댓글만 호출자가 다시 보내면 된다.
 */
export async function handleLiveCommentBatch(
  igUserId: string,
  comments: Array<{ commentId: string; username: string; text: string }>,
  baseUrl: string,
): Promise<Array<{ commentId: string; ok: boolean }>> {
  const ctx = await loadSellerContext(igUserId, baseUrl);
  const results: Array<{ commentId: string; ok: boolean }> = [];
  for (const c of comments) {
    // 연동된 셀러가 없으면 다시 보내도 소용없으므로 처리 완료로 본다.
    results.push({ commentId: c.commentId, ok: ctx ? await processComment(ctx, c) : true });
  }
  return results;
}
