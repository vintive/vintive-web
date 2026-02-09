"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useParams } from "next/navigation";
import { Loader2, Clock, CheckSquare, Square } from "lucide-react";

declare global {
  interface Window {
    Bootpay: any;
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

  // 입력 폼 상태
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zonecode, setZonecode] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  // ✅ 체크박스 상태 (기본값: 체크 안됨)
  const [isAgreed, setIsAgreed] = useState(false);

  useEffect(() => {
    const bootpayScript = document.createElement("script");
    bootpayScript.src = "https://js.bootpay.co.kr/bootpay-4.3.4.min.js";
    bootpayScript.async = true;
    document.body.appendChild(bootpayScript);

    const daumScript = document.createElement("script");
    daumScript.src =
      "//t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
    daumScript.async = true;
    document.body.appendChild(daumScript);

    fetchProduct();
  }, []);

  useEffect(() => {
    if (!product || !product.reserved_at) return;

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
  }, [product]);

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

  // 📞 연락처 자동 포맷팅 함수 (복구됨!)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, ""); // 숫자만 남기기
    let formatted = raw;
    if (raw.length < 4) formatted = raw;
    else if (raw.length < 8) formatted = `${raw.slice(0, 3)}-${raw.slice(3)}`;
    else
      formatted = `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`;

    if (formatted.length <= 13) setBuyerPhone(formatted);
  };

  const handleAddressSearch = () => {
    new window.daum.Postcode({
      oncomplete: function (data: any) {
        setAddress(data.address);
        setZonecode(data.zonecode);
      },
    }).open();
  };

  const handlePayment = async () => {
    if (!buyerName || !buyerPhone || !address || !detailAddress)
      return alert("배송 정보를 모두 입력해주세요.");

    // ✅ 체크박스 필수 확인 로직
    if (!isAgreed) {
      alert("안내사항을 확인 후 체크 부탁드립니다.");
      return;
    }

    if (isExpired) return alert("결제 시간이 만료되었습니다.");

    try {
      const response = await window.Bootpay.requestPayment({
        application_id: process.env.NEXT_PUBLIC_BOOTPAY_APP_ID,
        price: product.price,
        order_name: product.name,
        order_id: `ORDER_${Date.now()}`,
        pg: "다날",
        method: "카드",
        user: {
          username: buyerName,
          phone: buyerPhone,
          addr: `${address} ${detailAddress}`,
        },
        extra: { open_type: "iframe", card_quota: "0,2,3", escrow: false },
      });

      if (response.event === "done") {
        await supabase.from("orders").insert({
          product_id: product.id,
          owner_id: product.owner_id,
          buyer_name: buyerName,
          buyer_phone: buyerPhone,
          address: address,
          detail_address: detailAddress,
          total_price: product.price,
          product_name: product.name,
          payment_id: response.data.receipt_id,
        });
        await supabase
          .from("product_slots")
          .update({ status: "sold_out" })
          .eq("id", product.id);
        alert("결제가 완료되었습니다!");
      }
    } catch (e: any) {
      console.log(e.message);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex justify-center items-center bg-white">
        <Loader2 className="animate-spin text-blue-600" />
      </div>
    );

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
            placeholder="받는 분 성함"
            className="w-full p-4 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-300"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
          />
          {/* 📞 연락처 입력 (자동 포맷팅 적용됨) */}
          <input
            placeholder="연락처 (010-0000-0000)"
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

        {/* 3. 입금 계좌 정보 (파란색 박스) */}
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

        {/* 4. 수정된 체크박스 영역 (크게, 왼쪽 정렬) */}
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
