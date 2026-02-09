"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useParams } from "next/navigation";
import { Loader2, AlertTriangle, Clock } from "lucide-react";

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
  const [timeLeft, setTimeLeft] = useState<string>("15:00"); // ⏰ 타이머 상태
  const [isExpired, setIsExpired] = useState(false);

  // 구매자 정보 입력 폼
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  useEffect(() => {
    // 부트페이 스크립트 로드
    const script = document.createElement("script");
    script.src = "https://js.bootpay.co.kr/bootpay-4.3.4.min.js";
    script.async = true;
    document.body.appendChild(script);

    fetchProduct();
  }, []);

  // ⏰ 타이머 로직 (1초마다 갱신)
  useEffect(() => {
    if (!product || !product.reserved_at) return;

    const timer = setInterval(() => {
      const reservedTime = new Date(product.reserved_at).getTime();
      const expireTime = reservedTime + 15 * 60 * 1000; // 15분 더하기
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
    // id가 배열일 경우 첫 번째 값을 사용, 아니면 그대로 사용
    const productId = Array.isArray(params.id) ? params.id[0] : params.id;

    if (!productId) return;

    const { data, error } = await supabase
      .from("product_slots")
      .select("*, profiles(shop_name)")
      .eq("id", productId)
      .single();

    if (error || !data) {
      alert("상품 정보를 찾을 수 없습니다.");
      return;
    }

    // 이미 팔렸으면 차단
    if (data.status === "sold_out") {
      alert("이미 판매된 상품입니다.");
      router.replace("/"); // 혹은 품절 페이지로 이동
      return;
    }

    setProduct(data);
    setLoading(false);
  };

  const handlePayment = async () => {
    if (!buyerName || !buyerPhone || !address || !detailAddress) {
      alert("배송 정보를 모두 입력해주세요.");
      return;
    }

    if (isExpired) {
      alert("결제 유효 시간이 만료되었습니다. 다시 시도해주세요.");
      return;
    }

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
        extra: {
          open_type: "iframe",
          card_quota: "0,2,3",
          escrow: false,
        },
      });

      if (response.event === "done") {
        // 결제 성공 시 DB 업데이트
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

        alert("결제가 완료되었습니다! 감사합니다.");
        // 결제 완료 페이지로 이동하려면 여기서 router.push('/success') 등 처리
      }
    } catch (e: any) {
      console.log(e.message);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex justify-center items-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-[32px] shadow-xl overflow-hidden border border-slate-100">
        {/* ⏰ 타임어택 헤더 (다시 추가됨!) */}
        <div
          className={`p-4 flex items-center justify-center gap-2 text-white font-bold transition-colors ${isExpired ? "bg-slate-500" : "bg-red-500 animate-pulse"}`}
        >
          <Clock size={20} />
          {isExpired ? (
            <span>결제 시간이 만료되었습니다</span>
          ) : (
            <span>남은 시간 {timeLeft}</span>
          )}
        </div>

        <div className="p-8">
          <div className="text-center mb-8">
            <p className="text-sm font-bold text-slate-400 mb-1">
              {product.profiles?.shop_name}
            </p>
            <h1 className="text-2xl font-black text-slate-900 leading-tight mb-4">
              {product.name}
            </h1>
            <div className="w-32 h-32 mx-auto rounded-2xl overflow-hidden shadow-md mb-4 bg-slate-100">
              <img
                src={product.image_url}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-3xl font-black text-blue-600">
              {product.price.toLocaleString()}원
            </p>
          </div>

          {/* 배송 정보 입력 폼 */}
          <div className="space-y-4 mb-8">
            <h3 className="text-sm font-black text-slate-900">
              배송 정보 입력
            </h3>
            <input
              placeholder="받는 분 성함"
              className="w-full p-4 bg-slate-50 rounded-xl font-bold border border-slate-200 outline-none focus:border-blue-500"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              disabled={isExpired}
            />
            <input
              placeholder="연락처 (010-0000-0000)"
              className="w-full p-4 bg-slate-50 rounded-xl font-bold border border-slate-200 outline-none focus:border-blue-500"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              disabled={isExpired}
            />
            <input
              placeholder="주소"
              className="w-full p-4 bg-slate-50 rounded-xl font-bold border border-slate-200 outline-none focus:border-blue-500"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={isExpired}
            />
            <input
              placeholder="상세 주소"
              className="w-full p-4 bg-slate-50 rounded-xl font-bold border border-slate-200 outline-none focus:border-blue-500"
              value={detailAddress}
              onChange={(e) => setDetailAddress(e.target.value)}
              disabled={isExpired}
            />
          </div>

          <button
            onClick={handlePayment}
            disabled={isExpired}
            className={`w-full py-5 rounded-2xl font-black text-lg shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${isExpired ? "bg-slate-300 text-slate-500 cursor-not-allowed" : "bg-blue-600 text-white hover:bg-blue-700"}`}
          >
            {isExpired ? "구매 불가" : "결제하기"}
          </button>
        </div>
      </div>
    </div>
  );
}
