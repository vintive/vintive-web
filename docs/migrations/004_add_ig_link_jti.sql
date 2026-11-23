-- 인스타 연동 토큰 일회성 처리용 컬럼
-- link-token 발급 시 jti 저장, save-session 성공 시 NULL로 비워 재사용을 막는다.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ig_link_jti text;
