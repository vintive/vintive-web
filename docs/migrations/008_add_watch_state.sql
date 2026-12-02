-- 폴러가 기록하는 감시 상태 (관리자 화면의 "감시 상태" 표시용)
-- Supabase SQL Editor에서 한 번에 실행한다. (여러 번 실행해도 안전)
--
-- watch_state 형식 (폴러가 service role로 기록, 소유자는 조회만):
--   {"mode":"fast|slow","liveId":"...","liveSeenAt":"ISO","lastCommentAt":"ISO",
--    "lastCheckAt":"ISO","error":null,"heartbeatAt":"ISO"}

alter table profiles
  add column if not exists watch_state jsonb;

comment on column profiles.watch_state is '폴러가 기록하는 감시 상태(모드, 라이브·댓글 감지 시각, 하트비트, 최근 오류)';
