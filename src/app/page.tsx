"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Loader2, ArrowRight } from "lucide-react";

export default function Home() {
  const router = useRouter();
  // 🔥 중요: 처음부터 로딩(true)으로 막지 않습니다. 화면은 바로 보여줍니다!
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    // 🕵️‍♂️ 페이지 켜지자마자 몰래 검사 시작
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        // 🎩 어! 사장님 오셨다! (관리자 페이지로 이동)
        setIsRedirecting(true); // 이때만 로딩 표시
        router.replace("/admin");
      }
      // 👤 손님이면? 아무것도 안 함. (그냥 버튼 누르게 둠)
    };

    checkSession();
  }, [router]);

  const handleEnter = () => {
    // 버튼 누르면 로그인 페이지로
    router.push("/login");
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-white font-sans">
      <div className="text-center space-y-6 animate-in fade-in zoom-in duration-500 max-w-lg w-full">
        {/* 로고 영역 */}
        <div className="space-y-3 mb-10">
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter">
            VINTIVE<span className="text-blue-600">.</span>
          </h1>
          <p className="text-slate-500 text-lg md:text-xl font-bold break-keep">
            빈티지 셀러를 위한
            <br className="md:hidden" /> 올인원 솔루션
          </p>
        </div>

        {/* 버튼 영역 */}
        <button
          onClick={handleEnter}
          disabled={isRedirecting}
          className="w-full md:w-auto inline-flex justify-center items-center gap-2 px-10 py-5 bg-slate-900 text-white rounded-2xl font-bold text-xl hover:bg-black transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isRedirecting ? (
            <>
              <Loader2 className="animate-spin" size={24} />
              관리자 페이지 이동 중...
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

        <div className="fixed bottom-8 left-0 w-full text-center text-slate-300 text-xs font-bold">
          © 2026 Vintive Corp. All rights reserved.
        </div>
      </div>
    </main>
  );
}
