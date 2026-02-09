"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useParams } from "next/navigation";
import { Loader2, Clock } from "lucide-react";

declare global {
  interface Window {
    Bootpay: any;
  }
}

export default function PaymentPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // ⏰ 타이머 상태
  const [timeLeft, setTimeLeft] = useState<string>("15:00");
  const [isExpired, setIsExpired] = useState(false);

  // 입력 폼 상태
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://js.bootpay.co.kr/bootpay-4.3.4.min.js";
    script.async = true;
    document.body.appendChild(script);

    fetchProduct();
  }, []);

  // ⏰ 15분 타임어택 로직
  useEffect(() => {
    if (!product || !product.reserved_at) return;

    const timer = setInterval(() => {
      const reservedTime = new Date(product.reserved_at).getTime();
      const expireTime = reservedTime + 15 * 60 * 1000; // 15분 제한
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
      .select("*, profiles(shop_name)")
      .eq("id", productId)
      .single();

    if (error || !data) {
      alert("상품 없음");
      return;
    }
    if (data.status === "sold_out") {
      alert("이미 판매된 상품입니다.");
      router.replace("/");
      return;
    }

    setProduct(data);
    setLoading(false);
  };

  const handlePayment = async () => {
    if (!buyerName || !buyerPhone || !address || !detailAddress)
      return alert("모든 정보를 입력해주세요.");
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
        alert("결제 성공!");
      }
    } catch (e: any) {
      console.log(e.message);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-100">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );

  return (
    <div className="min-h-screen bg-[#F0F2F5] flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-[30px] shadow-2xl overflow-hidden">
        {/* 🔴 상단 빨간색 타임어택 바 (사진과 동일하게 복구) */}
        <div
          className={`py-4 flex justify-center items-center gap-2 text-white font-bold transition-colors ${isExpired ? "bg-gray-500" : "bg-[#FF6B6B]"}`}
        >
          <Clock size={18} />
          <span>{isExpired ? "시간 초과" : `남은 시간 ${timeLeft}`}</span>
        </div>

        <div className="p-8 pb-10">
          {/* 상품 정보 영역 (중앙 정렬) */}
          <div className="text-center mb-8">
            <p className="text-xs font-bold text-gray-400 mb-2">
              {product.profiles?.shop_name || "Vintive"}
            </p>
            <h1 className="text-2xl font-black text-slate-900 mb-6 break-keep">
              {product.name}
            </h1>

            <div className="w-40 h-40 mx-auto bg-gray-100 rounded-2xl overflow-hidden shadow-inner mb-6">
              <img
                src={product.image_url}
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-3xl font-black text-[#0055FF] tracking-tight">
              {product.price.toLocaleString()}원
            </p>
          </div>

          {/* 입력 폼 영역 */}
          <div className="space-y-3 mb-8">
            <p className="text-xs font-bold text-slate-900 mb-1 ml-1">
              배송 정보 입력
            </p>
            <input
              placeholder="받는 분 성함"
              className="w-full p-4 bg-gray-50 rounded-xl text-sm font-bold outline-none border border-transparent focus:bg-white focus:border-blue-500 transition-all"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
            />
            <input
              placeholder="연락처 (010-0000-0000)"
              className="w-full p-4 bg-gray-50 rounded-xl text-sm font-bold outline-none border border-transparent focus:bg-white focus:border-blue-500 transition-all"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
            />
            <input
              placeholder="주소"
              className="w-full p-4 bg-gray-50 rounded-xl text-sm font-bold outline-none border border-transparent focus:bg-white focus:border-blue-500 transition-all"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <input
              placeholder="상세 주소"
              className="w-full p-4 bg-gray-50 rounded-xl text-sm font-bold outline-none border border-transparent focus:bg-white focus:border-blue-500 transition-all"
              value={detailAddress}
              onChange={(e) => setDetailAddress(e.target.value)}
            />
          </div>

          {/* 파란색 결제 버튼 */}
          <button
            onClick={handlePayment}
            disabled={isExpired}
            className={`w-full py-4 rounded-xl font-black text-white text-lg shadow-lg transition-all active:scale-95 ${isExpired ? "bg-gray-300 cursor-not-allowed" : "bg-[#0055FF] hover:bg-blue-600"}`}
          >
            {isExpired ? "구매 불가" : "결제하기"}
          </button>
        </div>
      </div>
    </div>
  );
}
