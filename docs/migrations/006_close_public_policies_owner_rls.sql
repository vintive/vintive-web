-- 공개(true) 정책 제거 + 소유자 기준 RLS 적용
-- Supabase SQL Editor에서 한 번에 실행한다. (여러 번 실행해도 안전)
--
-- 접근 구조
--  - 관리자 화면(로그인 사용자): 자기 데이터만 조회·수정·삭제 (auth.uid() 기준)
--  - 결제 페이지(비로그인 구매자): 직접 DB 접근 없음. 서버 API(/api/pay/*, service role)로만 처리
--  - 봇·웹훅·폴러: service role 키 사용 → RLS 영향 없음

-- 1) 대상 테이블의 기존 정책을 모두 제거 (조건이 true인 공개 정책 포함)
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','product_slots','orders','candidates','winning_bids','raw_chat_logs')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 2) RLS 활성화
alter table profiles      enable row level security;
alter table product_slots enable row level security;
alter table orders        enable row level security;
alter table candidates    enable row level security;
alter table winning_bids  enable row level security;
alter table raw_chat_logs enable row level security;

-- 3) 비로그인(anon) 직접 접근 차단 (방어선 이중화)
revoke all on profiles, product_slots, orders, candidates, winning_bids, raw_chat_logs from anon;

-- 4) profiles: 본인 행만
create policy profiles_select_own on profiles for select to authenticated using (auth.uid() = id);
create policy profiles_insert_own on profiles for insert to authenticated with check (auth.uid() = id);
create policy profiles_update_own on profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- 5) product_slots: 소유자만 전체
create policy slots_owner_all on product_slots for all to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- 6) orders: 소유자만 조회·수정·삭제 (생성은 서버 API만)
create policy orders_select_own on orders for select to authenticated using (auth.uid() = owner_id);
create policy orders_update_own on orders for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy orders_delete_own on orders for delete to authenticated using (auth.uid() = owner_id);

-- 7) candidates / winning_bids: 자기 슬롯의 행만 조회·삭제
create policy candidates_select_own on candidates for select to authenticated
  using (exists (select 1 from product_slots s where s.id = candidates.slot_id and s.owner_id = auth.uid()));
create policy candidates_delete_own on candidates for delete to authenticated
  using (exists (select 1 from product_slots s where s.id = candidates.slot_id and s.owner_id = auth.uid()));

create policy winning_bids_select_own on winning_bids for select to authenticated
  using (exists (select 1 from product_slots s where s.id = winning_bids.slot_id and s.owner_id = auth.uid()));
create policy winning_bids_delete_own on winning_bids for delete to authenticated
  using (exists (select 1 from product_slots s where s.id = winning_bids.slot_id and s.owner_id = auth.uid()));

-- raw_chat_logs: 정책 없음 → service role만 접근
