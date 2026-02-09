"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useParams } from "next/navigation";
import { Check, Search, Loader2, Clock } from "lucide-react";
import DaumPostcodeEmbed from "react-daum-postcode";

export default function PayPage() {
  const params = useParams();
  const productId = params.id;

  const [product, setProduct] = useState<any>(null);
  const [ownerProfile, setOwnerProfile] = useState<any>(null); // 👈 사장님 정보
  const [loading, setLoading] = useState(true);
  const [isSuccess, setIsSuccess] = useState(false);

  // 폼 상태... (전화번호 하이픈 로직 포함)
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  useEffect(() => {
    fetchData();
  }, [productId]);

  const fetchData = async () => {
    const { data: pData } = await supabase
      .from("product_slots")
      .select("*")
      .eq("id", productId)
      .single();
    if (pData) {
      setProduct(pData);
      // 사장님 계좌정보 가져오기
      const { data: profData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", pData.owner_id)
        .single();
      if (profData) setOwnerProfile(profData);
    }
    setLoading(false);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    let formatted =
      raw.length < 4
        ? raw
        : raw.length < 8
          ? `${raw.slice(0, 3)}-${raw.slice(3)}`
          : `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`;
    if (formatted.length <= 13) setBuyerPhone(formatted);
  };

  const handlePayment = async () => {
    const { error } = await supabase.from("orders").insert({
      owner_id: product.owner_id, // 사장님 아이디 매칭
      product_name: product.name,
      buyer_name: buyerName,
      buyer_phone: buyerPhone,
      address,
      detail_address: detailAddress,
      total_price: product.price,
      depositor_name: buyerName,
      status: "pending",
    });
    if (!error) {
      await supabase
        .from("product_slots")
        .update({ status: "sold_out" })
        .eq("id", productId);
      setIsSuccess(true);
    }
  };

  if (loading || !product || !ownerProfile)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <Check className="text-green-600" size={40} />
        </div>
        <h1 className="text-2xl font-bold mb-2">주문 완료!</h1>
        <p className="text-slate-500 mb-8">
          {ownerProfile.shop_name}을 이용해주셔서 감사합니다.
        </p>
        <div className="w-full max-w-sm bg-slate-50 p-6 rounded-2xl text-left space-y-3">
          <div className="flex justify-between">
            <span>입금액</span>
            <span className="font-bold text-blue-600">
              {product.price.toLocaleString()}원
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span>입금계좌</span>
            <span className="font-bold">
              {ownerProfile.bank_name} {ownerProfile.bank_account}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span>예금주</span>
            <span className="font-bold">{ownerProfile.account_holder}</span>
          </div>
        </div>
        <p className="mt-8 text-xs text-slate-400">
          화면 상단의 X를 눌러 창을 닫아주세요.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-red-600 text-white p-3 text-center font-bold">
        ⏱️ 15분 타임어택 결제 대기중
      </div>
      <div className="max-w-lg mx-auto p-4 space-y-4">
        <section className="bg-white p-4 rounded-2xl shadow-sm">
          <h2 className="font-bold mb-4">주문 상품</h2>
          <div className="flex gap-4 items-center">
            <div className="w-16 h-16 bg-slate-100 rounded-lg overflow-hidden">
              <img
                src={product.image_url}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="font-bold">{product.name}</p>
              <p className="text-sm text-slate-400">사이즈: {product.size}</p>
            </div>
          </div>
        </section>

        {/* 배송지 입력 폼... (기존 하이픈 로직 포함하여 유지) */}
        <section className="bg-white p-4 rounded-2xl shadow-sm space-y-3">
          <input
            className="w-full p-3 border rounded-xl"
            placeholder="받는 분 성함"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
          />
          <input
            className="w-full p-3 border rounded-xl"
            placeholder="연락처 (010-0000-0000)"
            value={buyerPhone}
            onChange={handlePhoneChange}
          />
          <input
            className="w-full p-3 border rounded-xl"
            placeholder="주소"
            value={address}
            readOnly
          />
          <input
            className="w-full p-3 border rounded-xl"
            placeholder="상세주소"
            value={detailAddress}
            onChange={(e) => setDetailAddress(e.target.value)}
          />
        </section>

        <section className="bg-white p-5 rounded-2xl shadow-sm">
          <p className="text-xs text-slate-400 mb-1">무통장 입금 계좌</p>
          <p className="text-lg font-bold">
            {ownerProfile.bank_name} {ownerProfile.bank_account}
          </p>
          <p className="text-sm text-slate-500">
            예금주: {ownerProfile.account_holder}
          </p>
        </section>

        <button
          onClick={handlePayment}
          className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold fixed bottom-4 left-0 max-w-lg mx-auto right-0 shadow-xl"
        >
          결제하기
        </button>
      </div>
    </div>
  );
}
