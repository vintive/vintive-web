-- 브라우저가 토큰 컬럼을 읽지 못하게 막기 전에, 연동 여부를 알려 주는 파생 컬럼을 추가한다.
-- Supabase SQL Editor에서 실행한다. (여러 번 실행해도 안전, 기존 데이터에 영향 없음)
--
-- instagram_connected: 토큰이 저장돼 있으면 true. 토큰 값 자체는 노출하지 않고 연동 상태만 보여 준다.

alter table profiles
  add column if not exists instagram_connected boolean
  generated always as (instagram_access_token is not null) stored;

comment on column profiles.instagram_connected is '인스타 토큰 저장 여부(파생 컬럼). 관리자 화면이 토큰 대신 이 값을 읽는다.';
