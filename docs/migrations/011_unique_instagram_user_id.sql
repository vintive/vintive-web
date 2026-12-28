-- 한 인스타 계정이 하나의 빈티브 계정에만 연동되도록 유니크 인덱스를 만든다.
-- Supabase SQL Editor에서 실행한다.
--
-- 1단계: 중복 조회. 결과가 0행이어야 2단계가 성공한다.
--   (행이 나오면 같은 인스타 계정이 여러 프로필에 연동된 것이므로, 남길 프로필만 두고
--    나머지의 연동을 해제한 뒤 다시 실행한다.)
select instagram_user_id, count(*) as profiles_count
from profiles
where instagram_user_id is not null
group by instagram_user_id
having count(*) > 1;

-- 2단계: 유니크 인덱스. 연동하지 않은 프로필(null)은 여러 개여도 된다.
create unique index if not exists profiles_instagram_user_id_key
  on profiles (instagram_user_id)
  where instagram_user_id is not null;

-- 확인: 인덱스가 만들어졌는지 본다.
-- select indexname from pg_indexes where tablename = 'profiles' and indexname = 'profiles_instagram_user_id_key';
