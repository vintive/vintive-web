-- 공식 API(웹훅) 주문 처리용: 웹훅 재전송 중복 방지 + 재고 초과 낙찰 방지
-- Supabase SQL Editor에서 한 번에 실행한다. (여러 번 실행해도 안전)

-- 1) 댓글 단위 중복 방지: 같은 comment_id의 이벤트는 한 번만 처리
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS comment_id text;
CREATE UNIQUE INDEX IF NOT EXISTS candidates_comment_id_key
  ON candidates (comment_id) WHERE comment_id IS NOT NULL;

-- 2) 낙찰 판정을 슬롯 행 잠금 안에서 원자적으로 수행
--    결과(outcome): duplicate | slot_inactive | no_winner | won
CREATE OR REPLACE FUNCTION award_winner(
  p_slot_id    bigint,
  p_username   text,
  p_comment_id text,
  p_message    text
) RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_slot   product_slots%ROWTYPE;
  v_taken  int;
  v_cand   candidates%ROWTYPE;
  v_win_id bigint;
BEGIN
  -- 같은 슬롯의 동시 요청을 순서대로 처리하도록 슬롯 행을 잠근다
  SELECT * INTO v_slot FROM product_slots WHERE id = p_slot_id FOR UPDATE;
  IF NOT FOUND OR v_slot.status IS DISTINCT FROM 'active' THEN
    RETURN jsonb_build_object('outcome', 'slot_inactive');
  END IF;

  -- 후보 등록 (웹훅 재전송이면 이미 있으므로 중단)
  INSERT INTO candidates (slot_id, username, message, is_valid, comment_id)
  VALUES (p_slot_id, p_username, p_message, true, p_comment_id)
  ON CONFLICT (comment_id) WHERE comment_id IS NOT NULL DO NOTHING;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'duplicate');
  END IF;

  SELECT count(*) INTO v_taken FROM winning_bids WHERE slot_id = p_slot_id;
  IF v_taken >= coalesce(v_slot.stock_qty, 0) THEN
    RETURN jsonb_build_object('outcome', 'no_winner');
  END IF;

  -- 가장 먼저 줄 선 유효 후보 중 아직 낙찰 안 된 사람 (기존 봇 processWinners와 동일 규칙)
  SELECT c.* INTO v_cand
  FROM candidates c
  WHERE c.slot_id = p_slot_id
    AND c.is_valid = true
    AND NOT EXISTS (
      SELECT 1 FROM winning_bids w
      WHERE w.slot_id = p_slot_id AND w.username = c.username
    )
  ORDER BY c.created_at ASC, c.id ASC
  LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'no_winner');
  END IF;

  INSERT INTO winning_bids (slot_id, username, final_price, payment_status, dm_sent)
  VALUES (p_slot_id, v_cand.username, v_slot.price, 'pending', false)
  RETURNING id INTO v_win_id;

  RETURN jsonb_build_object(
    'outcome', 'won',
    'winning_bid_id', v_win_id,
    'username', v_cand.username,
    'comment_id', v_cand.comment_id,   -- 과거 봇이 만든 후보는 NULL (DM 불가)
    'final_price', v_slot.price
  );
END;
$$;

-- 공개 API(anon/로그인 유저)로 직접 호출하지 못하게 막고 service role만 허용
REVOKE EXECUTE ON FUNCTION award_winner(bigint, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION award_winner(bigint, text, text, text) TO service_role;
