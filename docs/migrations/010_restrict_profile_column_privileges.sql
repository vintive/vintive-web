-- profiles의 컬럼 권한 제한: 로그인한 셀러(authenticated)가 토큰·세션 같은 민감 컬럼을 읽거나 쓰지 못하게 한다.
-- 009를 먼저 실행하고, 이 SQL이 의존하는 웹 코드(필요한 컬럼만 읽기)가 배포된 뒤에 실행한다.
-- Supabase SQL Editor에서 실행한다. (여러 번 실행해도 안전)
--
-- 읽을 수 없는 컬럼(서버의 service role만 접근): instagram_access_token, instagram_session, ig_link_jti
-- 수정할 수 있는 컬럼: shop_name, instagram_id, bank_name, bank_account, account_holder, live_schedule, watch_until
--   (watch_state는 폴러가, 인스타 연동 정보는 OAuth 콜백·연동 해제 API가 service role로만 변경)
--
-- 주의: 컬럼 권한은 "테이블 전체 권한"을 먼저 회수한 뒤 컬럼 목록으로 다시 부여해야 효과가 있다.
--       profiles에 새 컬럼을 추가하면 아래 GRANT SELECT 목록에도 추가해야 화면에서 읽을 수 있다.

revoke select, update on profiles from authenticated;

grant select (
  id, email, shop_name, instagram_id, bank_name, bank_account, account_holder,
  bot_status, created_at, instagram_user_id, instagram_token_expires_at,
  instagram_link_method, instagram_connected, live_schedule, watch_until, watch_state
) on profiles to authenticated;

grant update (
  shop_name, instagram_id, bank_name, bank_account, account_holder, live_schedule, watch_until
) on profiles to authenticated;

-- 확인 (모두 기대값과 같아야 한다)
--   select has_column_privilege('authenticated','profiles','instagram_access_token','SELECT');  -- false
--   select has_column_privilege('authenticated','profiles','instagram_session','SELECT');       -- false
--   select has_column_privilege('authenticated','profiles','ig_link_jti','SELECT');             -- false
--   select has_column_privilege('authenticated','profiles','instagram_access_token','UPDATE');  -- false
--   select has_column_privilege('authenticated','profiles','shop_name','SELECT');               -- true
--   select has_column_privilege('authenticated','profiles','shop_name','UPDATE');               -- true
--
-- 되돌리기 (문제가 생기면):
--   grant select, update on profiles to authenticated;
