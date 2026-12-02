/**
 * 브라우저(로그인한 셀러)가 profiles에서 읽고 쓰는 컬럼 목록.
 * 마이그레이션 010의 GRANT 목록과 같아야 한다. 토큰·세션 컬럼(instagram_access_token,
 * instagram_session, ig_link_jti)은 서버(service role)만 접근하므로 여기에 넣지 않는다.
 */
export const PROFILE_READ_COLUMNS = [
  "id",
  "email",
  "shop_name",
  "instagram_id",
  "bank_name",
  "bank_account",
  "account_holder",
  "bot_status",
  "created_at",
  "instagram_user_id",
  "instagram_token_expires_at",
  "instagram_link_method",
  "instagram_connected",
  "live_schedule",
  "watch_until",
  "watch_state",
].join(", ");

/** 가게 설정 폼이 저장하는 컬럼 */
export const PROFILE_FORM_COLUMNS = [
  "shop_name",
  "instagram_id",
  "bank_name",
  "bank_account",
  "account_holder",
  "live_schedule",
] as const;
