"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        // 1. 현재 입장한 사람이 누군지 확인 (세션 체크)
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          // 🎩 사장님이다! -> 관리자 페이지로 모셔!
          router.replace("/admin");
        } else {
          // 👤 모르는 사람이다! -> 로그인부터 하러 가세요.
          router.replace("/login");
        }
      } catch (error) {
        // 에러 나면 안전하게 로그인 페이지로
        router.replace("/login");
      } finally {
        // 체크 끝났으니 로딩 상태 해제 (화면 전환됨)
        setIsLoading(false);
      }
    };

    checkSession();
  }, [router]);

  // 검사하는 0.5초 동안 보여줄 '잠시만요...' 화면
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        <p className="text-slate-400 font-bold text-sm animate-pulse">
          VINTIVE 접속 중...
        </p>
      </div>
    );
  }

  return null; // 검사가 끝나면 페이지가 이동되므로 빈 화면 유지
}
