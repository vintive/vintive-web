-- 방송 감시 시간대(요일별)와 "지금 방송 시작" 수동 감시 만료 시각
-- Supabase SQL Editor에서 한 번에 실행한다. (여러 번 실행해도 안전)
--
-- live_schedule 형식 (한국 시간, days: 0=일 ~ 6=토):
--   [{"days":[1,2,3,4,5],"start":"20:00","end":"24:00"}]
--   end가 start보다 작거나 같으면 자정을 넘기는 시간대로 본다.
-- watch_until: 이 시각 전까지는 시간대와 상관없이 빠르게(30초) 감시한다.

alter table profiles
  add column if not exists live_schedule jsonb,
  add column if not exists watch_until timestamptz;

comment on column profiles.live_schedule is '방송 감시 시간대(한국 시간, 요일별) JSON 배열';
comment on column profiles.watch_until is '지금 방송 시작 수동 감시 만료 시각';
