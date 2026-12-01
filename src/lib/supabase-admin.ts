import { createClient } from "@supabase/supabase-js";

/**
 * 서버 전용 service role 클라이언트 (웹훅처럼 로그인 유저가 없는 경로용).
 * 키가 없으면 anon 키로 조용히 대체하지 않고 오류를 낸다.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY가 필요합니다.");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
