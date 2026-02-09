"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useParams } from "next/navigation";
import {
  Loader2,
  Clock,
  CheckSquare,
  Square,
  CheckCircle2,
} from "lucide-react";

declare global {
  interface Window {
    daum: any;
  }
}

export default function PaymentPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // ⏰ 타이머 상태
  const [timeLeft, setTimeLeft] = useState<string>("15:00");
  const [isExpired, setIsExpired] = useState(false);

  // ✅ 주문 성공 상태
  const [isSuccess, setIsSuccess] = useState(false);

  // 입력 폼 상태
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zonecode, setZonecode] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  // ✅ 체크박스 상태
  const [isAgreed, setIsAgreed] = useState(false);

  useEffect(() => {
    // 다음 주소 검색 스크립트 로드
    const daumScript = document.createElement("script");
    daumScript.src =
      "//t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
    daumScript.async = true;
    document.body.appendChild(daumScript);

    fetchProduct();
  }, []);

  // ⏰ 타이머 로직
  useEffect(() => {
    if (!product || !product.reserved_at || isSuccess) return;

    const timer = setInterval(() => {
      const reservedTime = new Date(product.reserved_at).getTime();
      const expireTime = reservedTime + 15 * 60 * 1000;
      const now = new Date().getTime();
      const diff = expireTime - now;

      if (diff <= 0) {
        clearInterval(timer);
        setTimeLeft("00:00");
        setIsExpired(true);
      } else {
        const minutes = Math.floor(diff / 1000 / 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft(
          `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
        );
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [product, isSuccess]);

  const fetchProduct = async () => {
    const productId = Array.isArray(params.id) ? params.id[0] : params.id;
    if (!productId) return;

    const { data, error } = await supabase
      .from("product_slots")
      .select("*, profiles(*)")
      .eq("id", productId)
      .single();

    if (error || !data) {
      alert("상품 정보를 불러올 수 없습니다.");
      return;
    }
    if (data.status === "sold_out") {
      alert("이미 판매된 상품입니다.");
      router.replace("/");
      return;
    }

    setProduct(data);
    setProfile(data.profiles);
    setLoading(false);
  };

  // 📞 연락처 자동 포맷팅 (숫자만 + 하이픈)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    let formatted = raw;
    if (raw.length < 4) formatted = raw;
    else if (raw.length < 8) formatted = `${raw.slice(0, 3)}-${raw.slice(3)}`;
    else
      formatted = `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`;

    if (formatted.length <= 13) setBuyerPhone(formatted);
  };

  const handleAddressSearch = () => {
    if (!window.daum || !window.daum.Postcode)
      return alert(
        "주소 검색 서비스를 불러오는 중입니다. 잠시 후 다시 시도해주세요.",
      );
    new window.daum.Postcode({
      oncomplete: function (data: any) {
        setAddress(data.address);
        setZonecode(data.zonecode);
      },
    }).open();
  };

  // ✅ 카드 결제(Bootpay) 삭제 -> 바로 DB 저장으로 변경
  const handlePayment = async () => {
    // 1. 필수 입력값 확인
    if (!buyerName || !buyerPhone || !address || !detailAddress)
      return alert("배송 정보를 모두 입력해주세요.");

    // 2. 체크박스 확인
    if (!isAgreed) {
      alert("안내사항을 확인 후 체크 부탁드립니다.");
      return;
    }

    if (isExpired) return alert("결제 시간이 만료되었습니다.");

    setLoading(true);

    try {
      // 3. 주문 정보 DB 저장 (무통장 입금 처리)
      // payment_id는 카드결제가 아니므로 임의의 입금확인용 코드를 생성해서 넣습니다.
      const depositId = `DEPOSIT_${Date.now()}`;

      const { error } = await supabase.from("orders").insert({
        product_id: product.id,
        owner_id: product.owner_id,
        buyer_name: buyerName,
        buyer_phone: buyerPhone,
        address: address,
        detail_address: detailAddress,
        total_price: product.price,
        product_name: product.name,
        payment_id: depositId, // 입금 식별 ID
      });

      if (error) throw error;

      // 4. 상품 상태 '판매완료(sold_out)'로 변경
      await supabase
        .from("product_slots")
        .update({ status: "sold_out" })
        .eq("id", product.id);

      setLoading(false);
      setIsSuccess(true); // 🎉 성공 화면으로 전환!
    } catch (e: any) {
      console.error(e);
      alert(`주문 처리 중 오류가 발생했습니다.\n${e.message}`);
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex justify-center items-center bg-white">
        <Loader2 className="animate-spin text-blue-600" />
      </div>
    );

  // 🎉 [결제 완료 화면]
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-[32px] shadow-xl p-10 text-center animate-in zoom-in-95">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="text-green-600 w-10 h-10" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 mb-2">
            주문이 정상적으로 완료되었습니다.
          </h1>
          <p className="text-slate-500 font-bold mb-8">
            꼼꼼히 포장해서 빠르게 보내드리겠습니다!
          </p>

          <div className="bg-slate-50 rounded-2xl p-6 mb-8 text-left border border-slate-100">
            <p className="text-xs font-bold text-slate-400 mb-1">
              입금하실 금액
            </p>
            <p className="text-lg font-black text-blue-600 mb-4">
              {product.price.toLocaleString()}원
            </p>

            {profile && (
              <>
                <p className="text-xs font-bold text-slate-400 mb-1">
                  입금 계좌
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {profile.bank_name} {profile.bank_account} <br />
                  (예금주: {profile.account_holder})
                </p>
              </>
            )}
          </div>

          <button
            onClick={() => router.replace("/")}
            className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-black transition-all"
          >
            확인
          </button>
        </div>
      </div>
    );
  }

  // 💳 [결제 입력 화면]
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 🔴 상단 빨간색 타임어택 바 */}
      <div
        className={`w-full py-3 flex justify-center items-center gap-2 text-white font-bold transition-colors shadow-sm ${isExpired ? "bg-slate-500" : "bg-[#FF0033]"}`}
      >
        <Clock size={16} />
        <span>
          {isExpired
            ? "결제 시간이 만료되었습니다"
            : `타임어택 결제 진행중 ${timeLeft}`}
        </span>
      </div>

      <div className="max-w-xl mx-auto p-4 md:p-8">
        {/* 1. 상품 정보 카드 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-4 flex gap-4 items-center shadow-sm">
          <div className="w-20 h-20 bg-slate-100 rounded-lg overflow-hidden shrink-0 border border-slate-100">
            <img
              src={product.image_url}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-bold mb-1">주문 상품</p>
            <h2 className="text-lg font-black text-slate-900 leading-tight mb-1">
              {product.name}
            </h2>
            <p className="text-sm font-medium text-slate-500 mb-1">
              {product.size ? `${product.size} / ` : ""}
              {Number(product.price).toLocaleString()}원
            </p>
          </div>
        </div>

        {/* 2. 배송 정보 입력 폼 */}
        <div className="space-y-3 mb-6">
          <input
            placeholder="받는 분 성함 (입금자명과 동일한지 확인)"
            className="w-full p-4 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-300"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
          />
          {/* 📞 연락처: 숫자만 입력 + 자동 하이픈 */}
          <input
            placeholder="연락처"
            className="w-full p-4 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-300"
            value={buyerPhone}
            onChange={handlePhoneChange}
            maxLength={13}
          />

          <div className="flex gap-2">
            <input
              placeholder="주소"
              className="flex-1 p-4 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none placeholder:text-slate-300"
              value={address}
              readOnly
            />
            <button
              onClick={handleAddressSearch}
              className="bg-slate-900 text-white px-6 rounded-xl font-bold text-sm whitespace-nowrap hover:bg-black transition-colors"
            >
              검색
            </button>
          </div>
          <input
            placeholder="상세주소"
            className="w-full p-4 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-300"
            value={detailAddress}
            onChange={(e) => setDetailAddress(e.target.value)}
          />
        </div>

        {/* 3. 입금 계좌 정보 */}
        {profile && (
          <div className="bg-[#EBF5FF] p-6 rounded-2xl border border-blue-100 mb-6 text-center">
            <p className="text-xs font-bold text-blue-500 mb-2">입금 계좌</p>
            <div className="text-xl font-black text-slate-900 mb-1">
              {profile.bank_name}{" "}
              <span className="text-blue-600">{profile.bank_account}</span>
            </div>
            <p className="text-sm font-bold text-slate-500">
              예금주: {profile.account_holder}
            </p>
          </div>
        )}

        {/* 4. 체크박스 */}
        <div
          className="flex items-start gap-3 mb-8 cursor-pointer group"
          onClick={() => setIsAgreed(!isAgreed)}
        >
          <div
            className={`mt-0.5 shrink-0 transition-all duration-200 ${isAgreed ? "text-blue-600 scale-105" : "text-slate-300 group-hover:text-slate-400"}`}
          >
            {isAgreed ? <CheckSquare size={28} /> : <Square size={28} />}
          </div>
          <p
            className={`text-sm font-bold leading-snug break-keep select-none transition-colors ${isAgreed ? "text-slate-800" : "text-slate-500"}`}
          >
            원활한 확인을 위해 [주문자명]과 [입금자명]을 동일하게 입력해 주세요.
            입금자명이 주문자명과 다를 경우 확인이 늦어질 수 있습니다.
          </p>
        </div>

        {/* 5. 결제하기 버튼 */}
        <button
          onClick={handlePayment}
          disabled={isExpired}
          className={`w-full py-5 rounded-2xl font-black text-white text-lg shadow-lg transition-all active:scale-95 ${isExpired ? "bg-slate-300 cursor-not-allowed" : "bg-[#0055FF] hover:bg-blue-600"}`}
        >
          {isExpired ? "결제 시간이 만료되었습니다" : "결제하기"}
        </button>
      </div>
    </div>
  );
}
