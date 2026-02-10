"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, ArrowRight } from "lucide-react";

export default function Home() {
  const router = useRouter();
  // 🔥 처음에는 로딩 상태가 아닙니다. 화면부터 보여줍니다.
  const [isLoading, setIsLoading] = useState(false);

  const handleEnter = async () => {
    // 버튼 눌렀을 때만 로딩 시작
    setIsLoading(true);
    try {
      // 1. 현재 로그인 상태 확인
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        // 🎩 사장님(로그인 됨) -> 관리자 페이지로
        router.push("/admin");
      } else {
        // 👤 친구/손님(로그인 안 됨) -> 로그인 페이지로
        router.push("/login");
      }
    } catch (e) {
      // 에러 나도 로그인 페이지로 보냄
      router.push("/login");
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-white font-sans">
      <div className="text-center space-y-6 animate-in fade-in zoom-in duration-500 max-w-lg w-full">
        {/* 사장님이 좋아하시던 그 초기 화면 디자인 */}
        <div className="space-y-3 mb-10">
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter">
            VINTIVE<span className="text-blue-600">.</span>
          </h1>
          <p className="text-slate-500 text-lg md:text-xl font-bold break-keep">
            빈티지 셀러를 위한
            <br className="md:hidden" /> 올인원 솔루션
          </p>
        </div>

        {/* 버튼을 눌러야만 검사를 시작합니다 (무한 로딩 원천 차단) */}
        <button
          onClick={handleEnter}
          disabled={isLoading}
          className="w-full md:w-auto inline-flex justify-center items-center gap-2 px-10 py-5 bg-slate-900 text-white rounded-2xl font-bold text-xl hover:bg-black transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin" size={24} />
              접속 중...
            </>
          ) : (
            <>
              지금 시작하기
              <ArrowRight
                size={24}
                className="group-hover:translate-x-1 transition-transform"
              />
            </>
          )}
        </button>

        {/* 하단 저작권 표시 */}
        <div className="fixed bottom-8 left-0 w-full text-center text-slate-300 text-xs font-bold">
          © 2026 Vintive Corp. All rights reserved.
        </div>
      </div>
    </main>
  );
}
