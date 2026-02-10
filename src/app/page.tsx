"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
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

        {/* 🔥 [수정됨] 로딩 걸리는 버튼 삭제 -> 즉시 이동하는 링크(Link)로 교체 */}
        <Link
          href="/login"
          className="group w-full md:w-auto inline-flex justify-center items-center gap-2 px-10 py-5 bg-slate-900 text-white rounded-2xl font-bold text-xl hover:bg-black transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 active:translate-y-0"
        >
          지금 시작하기
          <ArrowRight
            size={24}
            className="group-hover:translate-x-1 transition-transform"
          />
        </Link>

        {/* 하단 카피라이트 */}
        <div className="fixed bottom-8 left-0 w-full text-center text-slate-300 text-xs font-bold">
          © 2026 Vintive Corp. All rights reserved.
        </div>
      </div>
    </main>
  );
}
