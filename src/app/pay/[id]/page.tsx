"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Check,
  Search,
  Loader2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import DaumPostcodeEmbed from "react-daum-postcode";

export default function PayPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id; // URL에서 가져온 상품 번호 (예: 12)

  const [product, setProduct] = useState<any>(null);
  const [loadingProduct, setLoadingProduct] = useState(true);

  // 타임어택 상태
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isExpired, setIsExpired] = useState(false);

  // 입력 폼 상태
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");
  const [isSameDepositor, setIsSameDepositor] = useState(true);
  const [depositorName, setDepositorName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [isAddressOpen, setIsAddressOpen] = useState(false);

  useEffect(() => {
    fetchProductAndTimer();

    // 1초마다 타이머 갱신
    const timerInterval = setInterval(() => {
      if (product && product.reserved_at) {
        calculateTimeLeft(product.reserved_at);
      }
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [productId, product?.reserved_at]); // reserved_at이 로드되면 타이머 시작

  const fetchProductAndTimer = async () => {
    const { data, error } = await supabase
      .from("product_slots")
      .select("*")
      .eq("id", productId)
      .single();

    if (error || !data) {
      alert("존재하지 않는 상품입니다.");
      router.push("/");
      return;
    }

    if (data.status === "sold_out") {
      alert("이미 판매된 상품입니다.");
      router.push("/");
      return;
    }

    setProduct(data);

    // 타이머 계산 (DB에 예약 시간이 있으면)
    if (data.reserved_at) {
      calculateTimeLeft(data.reserved_at);
    }
    setLoadingProduct(false);
  };

  const calculateTimeLeft = (reservedAtString: string) => {
    const reservedTime = new Date(reservedAtString).getTime();
    const now = new Date().getTime();
    const limitTime = 15 * 60 * 1000; // 15분 (밀리초)

    const passedTime = now - reservedTime;
    const remaining = limitTime - passedTime;

    if (remaining <= 0) {
      setTimeLeft(0);
      setIsExpired(true);
    } else {
      setTimeLeft(remaining);
      setIsExpired(false);
    }
  };

  // 시간을 00:00 형식으로 변환
  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const handleCompleteAddress = (data: any) => {
    let fullAddress = data.address;
    let extraAddress = "";
    if (data.addressType === "R") {
      if (data.bname !== "") extraAddress += data.bname;
      if (data.buildingName !== "")
        extraAddress +=
          extraAddress !== "" ? `, ${data.buildingName}` : data.buildingName;
      fullAddress += extraAddress !== "" ? ` (${extraAddress})` : "";
    }
    setAddress(fullAddress);
    setIsAddressOpen(false);
  };

  const handlePayment = async () => {
    if (isExpired) {
      alert("⏰ 결제 시간이 만료되었습니다.\n다른 분에게 기회가 넘어갔습니다.");
      return;
    }
    if (!buyerName || !buyerPhone || !address)
      return alert("배송지 정보를 모두 입력해주세요.");
    if (!isSameDepositor && !depositorName)
      return alert("입금자명을 입력해주세요.");
    if (!agreed) return alert("개인정보 수집 이용에 동의해주세요.");
    if (!confirm("주문을 진행하시겠습니까?")) return;

    setLoadingPayment(true);
    try {
      const finalPrice = product.price; // 배송비 로직은 필요시 추가

      const { error } = await supabase.from("orders").insert({
        product_name: product.name,
        buyer_name: buyerName,
        buyer_phone: buyerPhone,
        address: address,
        detail_address: detailAddress,
        depositor_name: isSameDepositor ? buyerName : depositorName,
        total_price: finalPrice,
        status: "pending",
      });

      if (error) throw error;

      // 상품 상태를 '판매 완료'로 변경
      await supabase
        .from("product_slots")
        .update({ status: "sold_out" })
        .eq("id", productId);

      alert(
        `✅ 주문 성공! (남은 시간 안에 세이프!)\n입금액: ${finalPrice.toLocaleString()}원`,
      );
      window.location.href = "/";
    } catch (error: any) {
      alert(`❌ 주문 실패: ${error.message}`);
    } finally {
      setLoadingPayment(false);
    }
  };

  if (loadingProduct)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={40} />
      </div>
    );

  // ⏰ 만료되었을 때 보여줄 화면
  if (isExpired) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mb-6">
          <Clock size={40} className="text-gray-400" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          결제 시간이 만료되었습니다
        </h1>
        <p className="text-gray-500 mb-8">
          15분 타임어택이 종료되어
          <br />
          다른 분에게 구매 기회가 넘어갔습니다.
        </p>
        <Link
          href="/"
          className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold"
        >
          홈으로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-24 text-gray-900">
      {/* 1. 타임어택 상단 바 (핵심!) */}
      <div className="bg-red-600 text-white px-4 py-3 sticky top-0 z-50 flex justify-between items-center shadow-md animate-pulse">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Clock size={18} /> 입금 대기중
        </div>
        <div className="font-mono text-xl font-black tracking-widest">
          {timeLeft !== null ? formatTime(timeLeft) : "15:00"}
        </div>
      </div>

      <header className="bg-white border-b border-gray-200 px-4 h-14 flex items-center">
        <Link href="/" className="mr-3 p-1">
          <ChevronLeft className="text-black" />
        </Link>
        <h1 className="font-bold text-lg text-black flex-1 text-center pr-8">
          주문/결제
        </h1>
      </header>

      {/* 주소 검색 팝업 */}
      {isAddressOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white w-full max-w-md rounded-xl overflow-hidden shadow-2xl relative">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="font-bold text-lg">주소 검색</h3>
              <button
                onClick={() => setIsAddressOpen(false)}
                className="p-2 text-gray-500 hover:text-black"
              >
                닫기
              </button>
            </div>
            <div className="h-[400px]">
              <DaumPostcodeEmbed
                onComplete={handleCompleteAddress}
                style={{ height: "100%" }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="max-w-lg mx-auto">
        {/* 상품 정보 */}
        <section className="bg-white p-5 mb-3 border-b border-gray-100">
          <h2 className="font-bold text-black mb-4 text-lg">주문 상품</h2>
          <div className="flex gap-4">
            <div className="w-20 h-20 bg-gray-100 rounded-md overflow-hidden flex-shrink-0 border border-gray-200">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                  No Image
                </div>
              )}
            </div>
            <div>
              <p className="text-black font-semibold line-clamp-2 leading-snug">
                {product.name}
              </p>
              <p className="font-bold text-blue-600 mt-2 text-lg">
                {product.price.toLocaleString()}원
              </p>
            </div>
          </div>
        </section>

        {/* 배송지 정보 */}
        <section className="bg-white p-5 mb-3 border-b border-gray-100">
          <h2 className="font-bold text-black mb-4 text-lg">배송지 정보</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">
                받는 분
              </label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full p-3.5 border border-gray-300 rounded-xl outline-none"
                placeholder="이름"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">
                연락처
              </label>
              <input
                type="tel"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="w-full p-3.5 border border-gray-300 rounded-xl outline-none"
                placeholder="010-0000-0000"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">
                주소
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={address}
                  readOnly
                  onClick={() => setIsAddressOpen(true)}
                  className="w-full p-3.5 bg-gray-50 border border-gray-300 rounded-xl outline-none"
                  placeholder="주소 검색"
                />
                <button
                  onClick={() => setIsAddressOpen(true)}
                  className="bg-gray-800 text-white px-4 rounded-xl font-medium whitespace-nowrap"
                >
                  <Search size={16} /> 검색
                </button>
              </div>
              <input
                type="text"
                value={detailAddress}
                onChange={(e) => setDetailAddress(e.target.value)}
                className="w-full p-3.5 border border-gray-300 rounded-xl outline-none"
                placeholder="상세 주소"
              />
            </div>
          </div>
        </section>

        {/* 결제 정보 */}
        <section className="bg-white p-5 mb-3 border-b border-gray-100">
          <h2 className="font-bold text-black mb-4 text-lg">결제 정보</h2>
          <div className="p-5 bg-blue-50 rounded-xl border border-blue-100 mb-5">
            <p className="text-sm text-blue-700 font-bold mb-1">
              무통장 입금 계좌
            </p>
            <p className="text-xl font-bold text-gray-900">국민 123-456-7890</p>
            <p className="text-sm text-gray-500 mt-1">예금주: 빈티브</p>
          </div>
          <div className="flex justify-between items-center mb-3">
            <label className="text-gray-700 font-bold text-sm">입금자명</label>
            <button
              onClick={() => setIsSameDepositor(!isSameDepositor)}
              className="flex items-center gap-2 text-sm font-medium text-gray-600"
            >
              <div
                className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSameDepositor ? "bg-blue-600 border-blue-600" : "border-gray-300"}`}
              >
                {isSameDepositor && <Check size={12} className="text-white" />}
              </div>
              주문자와 동일
            </button>
          </div>
          {!isSameDepositor && (
            <input
              type="text"
              value={depositorName}
              onChange={(e) => setDepositorName(e.target.value)}
              placeholder="입금자 성함"
              className="w-full p-3.5 border border-gray-300 rounded-xl outline-none"
            />
          )}
        </section>

        {/* 동의 및 버튼 */}
        <section className="bg-white p-5">
          <div
            onClick={() => setAgreed(!agreed)}
            className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer border hover:border-gray-200 transition mb-4"
          >
            <div
              className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center ${agreed ? "bg-blue-600 border-blue-600" : "bg-white border-gray-300"}`}
            >
              {agreed && <Check size={14} className="text-white" />}
            </div>
            <div className="text-sm text-gray-600">
              <span className="text-red-500 mr-1 font-bold">(필수)</span>
              개인정보 수집 및 이용 동의
            </div>
          </div>
        </section>
      </div>

      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 p-4 safe-area-pb z-40">
        <div className="max-w-lg mx-auto">
          <button
            onClick={handlePayment}
            disabled={!agreed || loadingPayment}
            className={`w-full py-4 rounded-xl font-bold text-lg transition shadow-lg flex justify-center gap-2 ${agreed ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-gray-300 text-gray-500"}`}
          >
            {loadingPayment
              ? "처리 중..."
              : `${product.price.toLocaleString()}원 결제하기`}
          </button>
        </div>
      </div>
    </div>
  );
}
