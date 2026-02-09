"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useParams } from "next/navigation";
import { Check, Search, Loader2, Clock, X } from "lucide-react";
import DaumPostcodeEmbed from "react-daum-postcode"; // ✅ 주소검색 복구

export default function PayPage() {
  const params = useParams();
  const productId = params.id;

  const [product, setProduct] = useState<any>(null);
  const [owner, setOwner] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isAddressOpen, setIsAddressOpen] = useState(false); // 주소창 상태

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    detail: "",
    depositor: "",
  });
  const [isSame, setIsSame] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: p } = await supabase
        .from("product_slots")
        .select("*")
        .eq("id", productId)
        .single();
      if (!p) return alert("상품 없음");
      setProduct(p);
      const { data: o } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", p.owner_id)
        .single();
      setOwner(o);
      setLoading(false);
    };
    load();
  }, [productId]);

  const handleAddress = (data: any) => {
    setForm({ ...form, address: data.address });
    setIsAddressOpen(false);
  };

  const handlePhone = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    let fmt =
      raw.length < 4
        ? raw
        : raw.length < 8
          ? `${raw.slice(0, 3)}-${raw.slice(3)}`
          : `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`;
    if (fmt.length <= 13) setForm({ ...form, phone: fmt });
  };

  const handlePay = async () => {
    if (!form.name || !form.phone || !form.address)
      return alert("정보를 모두 입력해주세요.");
    if (confirm("주문하시겠습니까?")) {
      const { error } = await supabase.from("orders").insert({
        owner_id: product.owner_id, // ⚠️ 관리자 페이지 연동 핵심
        product_name: product.name,
        buyer_name: form.name,
        buyer_phone: form.phone,
        address: form.address,
        detail_address: form.detail,
        depositor_name: isSame ? form.name : form.depositor,
        total_price: product.price,
        status: "pending",
      });
      if (!error) {
        await supabase
          .from("product_slots")
          .update({ status: "sold_out" })
          .eq("id", productId);
        setIsSuccess(true);
      } else {
        alert("주문 실패: " + error.message);
      }
    }
  };

  if (loading || !product || !owner)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin text-black" />
      </div>
    );

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <Check size={40} className="text-green-600" />
        </div>
        {/* ✅ 문구 수정됨 */}
        <h1 className="text-2xl font-black text-slate-900 mb-2">
          주문이 접수되었습니다!
        </h1>
        <p className="text-slate-500 mb-8 font-medium">
          꼼꼼히 포장해서 빠르게 보내드릴게요.
          <br />
          이용해 주셔서 감사합니다.
        </p>

        <div className="bg-slate-50 p-6 rounded-2xl w-full max-w-sm mb-8 text-left border border-slate-100">
          <div className="flex justify-between mb-2">
            <span className="text-slate-500 font-bold">상품명</span>
            <span className="font-black text-slate-900">{product.name}</span>
          </div>
          <div className="flex justify-between mb-2">
            <span className="text-slate-500 font-bold">입금액</span>
            <span className="font-black text-blue-600">
              {product.price.toLocaleString()}원
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">입금계좌</span>
            <span className="font-bold text-slate-900">
              {owner.bank_name} {owner.bank_account}
            </span>
          </div>
        </div>
        <div className="text-slate-400 text-xs font-bold">
          화면 상단의 X를 눌러 창을 닫아주세요.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-20">
      <div className="bg-red-600 text-white p-3 text-center font-bold sticky top-0 z-10">
        ⏱️ 타임어택 결제 진행중
      </div>

      {/* 주소 검색 모달 */}
      {isAddressOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden relative h-[500px]">
            <button
              onClick={() => setIsAddressOpen(false)}
              className="absolute top-2 right-2 p-2"
            >
              <X />
            </button>
            <DaumPostcodeEmbed
              onComplete={handleAddress}
              style={{ height: "100%" }}
            />
          </div>
        </div>
      )}

      <div className="max-w-lg mx-auto p-5 space-y-4">
        {/* 상품 정보 (검정 글씨 적용) */}
        <section className="border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-slate-400 text-xs mb-2">주문 상품</h3>
          <div className="flex gap-4 items-center">
            <div className="w-16 h-16 bg-slate-100 rounded-lg overflow-hidden border border-slate-200">
              {product.image_url && (
                <img
                  src={product.image_url}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div>
              <p className="font-black text-lg text-slate-900">
                {product.name}
              </p>
              <p className="text-sm text-slate-500 font-bold">
                {product.size} / {product.price.toLocaleString()}원
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <input
            className="w-full p-4 border border-slate-200 rounded-xl font-bold placeholder:text-slate-300 text-slate-900"
            placeholder="받는 분 성함"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className="w-full p-4 border border-slate-200 rounded-xl font-bold placeholder:text-slate-300 text-slate-900"
            placeholder="연락처"
            value={form.phone}
            onChange={handlePhone}
          />
          <div className="flex gap-2">
            <input
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
              placeholder="주소"
              value={form.address}
              readOnly
              onClick={() => setIsAddressOpen(true)}
            />
            <button
              onClick={() => setIsAddressOpen(true)}
              className="bg-slate-900 text-white px-4 rounded-xl font-bold shrink-0"
            >
              검색
            </button>
          </div>
          <input
            className="w-full p-4 border border-slate-200 rounded-xl font-bold placeholder:text-slate-300 text-slate-900"
            placeholder="상세주소"
            value={form.detail}
            onChange={(e) => setForm({ ...form, detail: e.target.value })}
          />
        </section>

        <section className="bg-blue-50 p-5 rounded-2xl border border-blue-100">
          <p className="text-xs font-bold text-blue-500 mb-1">
            무통장 입금 계좌
          </p>
          <p className="text-xl font-black text-slate-900">
            {owner.bank_name} {owner.bank_account}
          </p>
          <p className="text-sm font-bold text-slate-500 mt-1">
            예금주: {owner.account_holder}
          </p>
        </section>

        <div className="flex items-center gap-2 mb-4">
          <input
            type="checkbox"
            checked={isSame}
            onChange={(e) => setIsSame(e.target.checked)}
            className="w-5 h-5"
          />
          <span className="font-bold text-slate-700">
            주문자와 입금자가 같아요
          </span>
        </div>
        {!isSame && (
          <input
            className="w-full p-4 border border-slate-200 rounded-xl font-bold mb-4"
            placeholder="입금자 성함"
            value={form.depositor}
            onChange={(e) => setForm({ ...form, depositor: e.target.value })}
          />
        )}

        <button
          onClick={handlePay}
          className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-xl sticky bottom-4"
        >
          결제하기
        </button>
      </div>
    </div>
  );
}
