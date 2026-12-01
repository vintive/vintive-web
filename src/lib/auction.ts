import { createAdminClient } from "@/lib/supabase-admin";
import { sendPrivateReply } from "@/lib/instagram-graph";
import { findOrderedSlot } from "@/lib/order-parser";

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

/**
 * 라이브 댓글 1건 처리: 주문 감지 → 낙찰 판정(DB 함수, 원자적) → private reply 발송.
 * 낙찰자는 이번 댓글 작성자와 다를 수 있다(먼저 줄 선 대기자 우선).
 */
export async function handleLiveComment(c: LiveComment, baseUrl: string) {
  const supabase = createAdminClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, instagram_user_id, instagram_access_token")
    .eq("instagram_user_id", c.igUserId)
    .maybeSingle();
  if (!profile?.instagram_access_token) {
    console.log("[auction] 연동된 셀러 없음", c.igUserId);
    return;
  }

  const { data: slots } = await supabase
    .from("product_slots")
    .select("id, slot_number, name, price, payment_key")
    .eq("owner_id", profile.id)
    .eq("status", "active");

  const slot = findOrderedSlot(c.text, (slots ?? []) as Slot[]);
  if (!slot) return;

  const { data: result, error } = await supabase.rpc("award_winner", {
    p_slot_id: slot.id,
    p_username: c.username,
    p_comment_id: c.commentId,
    p_message: c.text,
  });
  if (error) {
    console.error("[auction] award_winner 실패", error.message);
    return;
  }
  console.log("[auction]", c.username, `${slot.slot_number}번`, result?.outcome);
  if (result?.outcome !== "won") return;

  // 낙찰자 댓글(comment_id)로 DM. 과거 봇이 만든 후보는 comment_id가 없어 발송 불가.
  if (!result.comment_id) {
    console.warn("[auction] 낙찰자 comment_id 없음, DM 생략", result.username);
    return;
  }

  const payLink = `${baseUrl}/pay/${slot.payment_key || slot.id}`;
  const text = `구매 감사합니다.

- 상품명: ${slot.slot_number}번 상품(${slot.name}) 구매하신 상품이 맞는지 다시 한번 확인해주세요!
- 가격: ${(slot.price ?? 0).toLocaleString()}원

⚠️ [필독]
15분 내에 입금하지 않으시면 자동으로 취소되고 다음 대기자에게 넘어갑니다.

🔻 아래 링크를 눌러 결제해주세요!
${payLink}`;

  try {
    await sendPrivateReply(
      c.igUserId,
      profile.instagram_access_token,
      result.comment_id,
      text,
    );
    await supabase
      .from("winning_bids")
      .update({ dm_sent: true })
      .eq("id", result.winning_bid_id);
  } catch (e) {
    // 라이브 중 + 댓글당 1회만 가능해 재시도하지 않는다. dm_sent=false로 남겨 수동 확인.
    console.error("[auction] private reply 실패", result.username, e);
  }
}
