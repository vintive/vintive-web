"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Instagram } from "lucide-react"; // 아이콘 추가

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  // 인스타그램으로 돌아가기 기능
  const handleGoBack = () => {
    // 1. 인스타그램 앱/웹으로 이동 (프로필 주소 입력)
    // (사장님 인스타 아이디를 여기에 넣으세요)
    window.location.href = "https://www.instagram.com/nows_ious/";
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md text-center space-y-6 animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>

        <h1 className="text-3xl font-black text-slate-900">결제 완료!</h1>
        <p className="text-slate-500 font-medium">
          구매해주셔서 감사합니다.
          <br />
          입금 확인 후 빠르게 배송해 드릴게요.
        </p>

        <div className="pt-6 border-t border-slate-100">
          <p className="text-xs text-slate-400 mb-2">주문번호: {orderId}</p>
        </div>

        <button
          onClick={handleGoBack}
          className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-black transition-all flex items-center justify-center gap-2"
        >
          <Instagram size={20} />
          방송으로 돌아가기
        </button>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
