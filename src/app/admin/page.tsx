"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PackagePlus,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Trash2,
  Image as ImageIcon,
  Loader2,
  Truck,
  Download,
  ChevronDown,
  Play,
  Hash,
  Ruler,
  Settings,
  Power,
  PowerOff,
} from "lucide-react";
import * as XLSX from "xlsx";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "register" | "orders" | "settings"
  >("dashboard");

  // 데이터 상태
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 상품 등록 폼
  const [form, setForm] = useState({
    slot_number: "",
    name: "",
    size: "",
    price: "",
    stock_qty: "1",
    description: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setUser(user);
    fetchProfile(user.id);
    fetchData(user.id);
  };

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (data) setProfile(data);
  };

  const fetchData = async (userId: string) => {
    setLoading(true);
    const { data: pData } = await supabase
      .from("product_slots")
      .select("*")
      .eq("owner_id", userId)
      .order("slot_number", { ascending: true });
    const { data: oData } = await supabase
      .from("orders")
      .select("*")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    if (pData) setProducts(pData);
    if (oData) setOrders(oData);
    setLoading(false);
  };

  // 봇 상태 제어 함수
  const toggleBot = async () => {
    const newStatus = profile.bot_status === "RUNNING" ? "STOPPED" : "RUNNING";
    const { error } = await supabase
      .from("profiles")
      .update({ bot_status: newStatus })
      .eq("id", user.id);
    if (!error) setProfile({ ...profile, bot_status: newStatus });
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase
      .from("profiles")
      .update({
        shop_name: profile.shop_name,
        instagram_id: profile.instagram_id,
        bank_name: profile.bank_name,
        bank_account: profile.bank_account,
        account_holder: profile.account_holder,
      })
      .eq("id", user.id);
    if (!error) alert("설정이 저장되었습니다!");
  };

  // --- 상품 등록 관련 로직 (기존과 동일하지만 owner_id 추가됨) ---
  const fetchNextSlotNumber = async () => {
    const { data } = await supabase
      .from("product_slots")
      .select("slot_number")
      .eq("owner_id", user.id)
      .order("slot_number", { ascending: false })
      .limit(1);
    const nextNum = data && data.length > 0 ? data[0].slot_number + 1 : 1;
    setForm((prev) => ({ ...prev, slot_number: String(nextNum) }));
  };

  useEffect(() => {
    if (activeTab === "register" && user) fetchNextSlotNumber();
  }, [activeTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      let imageUrl = null;
      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(fileName, imageFile);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(fileName);
        imageUrl = data.publicUrl;
      }
      const { error } = await supabase.from("product_slots").insert({
        owner_id: user.id, // 👈 주인 도장 쾅!
        slot_number: Number(form.slot_number),
        name: form.name,
        size: form.size,
        price: Number(form.price),
        stock_qty: Number(form.stock_qty),
        description: form.description,
        status: "active",
        image_url: imageUrl,
      });
      if (error) throw error;
      alert("상품 등록 완료!");
      setActiveTab("dashboard");
      fetchData(user.id);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading || !profile)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* 사이드바 */}
      <aside className="w-64 bg-white dark:bg-slate-800 border-r border-slate-200 fixed h-full p-6 flex flex-col">
        <h1 className="text-2xl font-bold text-blue-600 mb-8">Vintive.</h1>
        <nav className="flex-1 space-y-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "dashboard" ? "bg-blue-50 text-blue-600" : "text-slate-500"}`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "orders" ? "bg-blue-50 text-blue-600" : "text-slate-500"}`}
          >
            <Truck size={20} /> 주문 관리
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "register" ? "bg-blue-50 text-blue-600" : "text-slate-500"}`}
          >
            <PackagePlus size={20} /> 상품 등록
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "settings" ? "bg-blue-50 text-blue-600" : "text-slate-500"}`}
          >
            <Settings size={20} /> 내 가게 설정
          </button>
        </nav>

        {/* 🤖 봇 리모컨 (사이드바 하단) */}
        <div
          className={`p-4 rounded-2xl mb-4 border ${profile.bot_status === "RUNNING" ? "bg-green-50 border-green-200" : "bg-slate-100 border-slate-200"}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              인스타 봇 상태
            </span>
            <span
              className={`w-2 h-2 rounded-full ${profile.bot_status === "RUNNING" ? "bg-green-500 animate-pulse" : "bg-slate-400"}`}
            ></span>
          </div>
          <button
            onClick={toggleBot}
            className={`w-full py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 ${profile.bot_status === "RUNNING" ? "bg-white text-red-500 shadow-sm" : "bg-blue-600 text-white"}`}
          >
            {profile.bot_status === "RUNNING" ? (
              <>
                <PowerOff size={14} /> 봇 중지
              </>
            ) : (
              <>
                <Power size={14} /> 봇 가동
              </>
            )}
          </button>
        </div>

        <button
          onClick={handleLogout}
          className="text-sm text-slate-400 hover:text-red-500 underline"
        >
          로그아웃
        </button>
      </aside>

      <main className="flex-1 ml-64 p-8">
        {/* 1. 대시보드 (내 상품만 출력) */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-bold">
                  {profile.shop_name || "내 가게"}
                </h2>
                <p className="text-slate-400 text-sm">
                  연결된 계정: @{profile.instagram_id || "미설정"}
                </p>
              </div>
            </div>
            {/* 상품 목록 테이블... (기존 로직 유지) */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden border">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr className="text-slate-500 text-sm font-medium">
                    <th className="p-4">번호</th>
                    <th className="p-4">상품명</th>
                    <th className="p-4">사이즈</th>
                    <th className="p-4">가격</th>
                    <th className="p-4">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-b hover:bg-slate-50">
                      <td className="p-4 font-bold">No.{p.slot_number}</td>
                      <td className="p-4">{p.name}</td>
                      <td className="p-4">{p.size}</td>
                      <td className="p-4">{p.price.toLocaleString()}원</td>
                      <td className="p-4">
                        <button
                          onClick={() => alert("링크 복사 완료!")}
                          className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg"
                        >
                          START
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. 내 가게 설정 (SaaS의 핵심) */}
        {activeTab === "settings" && (
          <div className="max-w-xl mx-auto space-y-6">
            <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Settings className="text-blue-600" /> 내 가게 정보 설정
              </h2>
              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold mb-1">상호명</label>
                  <input
                    type="text"
                    className="w-full p-3 border rounded-xl"
                    value={profile.shop_name || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, shop_name: e.target.value })
                    }
                    placeholder="예: 빈티브 빈티지"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">
                    인스타그램 ID
                  </label>
                  <input
                    type="text"
                    className="w-full p-3 border rounded-xl"
                    value={profile.instagram_id || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, instagram_id: e.target.value })
                    }
                    placeholder="예: vintive_official"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold mb-1">
                      은행명
                    </label>
                    <input
                      type="text"
                      className="w-full p-3 border rounded-xl"
                      value={profile.bank_name || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, bank_name: e.target.value })
                      }
                      placeholder="국민은행"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">
                      예금주
                    </label>
                    <input
                      type="text"
                      className="w-full p-3 border rounded-xl"
                      value={profile.account_holder || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          account_holder: e.target.value,
                        })
                      }
                      placeholder="홍길동"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">
                    계좌번호
                  </label>
                  <input
                    type="text"
                    className="w-full p-3 border rounded-xl"
                    value={profile.bank_account || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, bank_account: e.target.value })
                    }
                    placeholder="000-0000-0000"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold shadow-lg"
                >
                  설정 저장하기
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 3. 상품 등록 탭 (owner_id 필드 자동 포함됨) */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl border shadow-sm">
            <h2 className="text-2xl font-bold mb-6">상품 등록</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-4">
                <div className="w-1/4">
                  <label className="text-sm font-bold">No.</label>
                  <input
                    className="w-full p-3 bg-slate-100 rounded-xl"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-3/4">
                  <label className="text-sm font-bold">상품명</label>
                  <input
                    className="w-full p-3 border rounded-xl"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="text-sm font-bold">사이즈</label>
                  <input
                    className="w-full p-3 border rounded-xl"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  />
                </div>
                <div className="w-1/2">
                  <label className="text-sm font-bold">가격</label>
                  <input
                    type="number"
                    className="w-full p-3 border rounded-xl"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <button className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold">
                등록하기
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
