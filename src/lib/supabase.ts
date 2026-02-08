import { createClient } from "@supabase/supabase-js";

// 환경변수에서 키 가져오기
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// 연결 객체 생성 (이걸 가져다 쓸 겁니다)
export const supabase = createClient(supabaseUrl, supabaseKey);
