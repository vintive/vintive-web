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
  Settings,
  Power,
  PowerOff,
  LogOut,
} from "lucide-react";
import * as XLSX from "xlsx";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "register" | "orders" | "settings"
  >("dashboard");

  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 상품 등록 폼 (Description 복구)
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
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      router.replace("/login");
      return;
    }
    setUser(user);
    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (prof) setProfile(prof);
    fetchData(user.id);
  };

  const fetchData = async (uid: string) => {
    setLoading(true);
    const { data: p } = await supabase
      .from("product_slots")
      .select("*")
      .eq("owner_id", uid)
      .order("slot_number", { ascending: true });
    const { data: o } = await supabase
      .from("orders")
      .select("*")
      .eq("owner_id", uid)
      .order("created_at", { ascending: false });
    if (p) setProducts(p);
    if (o) setOrders(o);
    setLoading(false);
  };

  // 1. START 버튼 활성화 로직
  const startTimeAttack = async (id: number) => {
    if (
      !confirm(
        "⏱️ 타임어택을 시작하시겠습니까? 결제 링크가 클립보드에 복사됩니다.",
      )
    )
      return;
    const link = `${window.location.origin}/pay/${id}`;
    try {
      await navigator.clipboard.writeText(link);
      const now = new Date().toISOString();
      await supabase
        .from("product_slots")
        .update({ reserved_at: now })
        .eq("id", id);
      alert(`✅ 성공적으로 복사되었습니다!\n${link}`);
      fetchData(user.id);
    } catch (err) {
      alert("링크 복사 실패");
    }
  };

  // 2. 로그아웃 기능
  const handleLogout = async () => {
    if (!confirm("정말 로그아웃 하시겠습니까?")) return;
    await supabase.auth.signOut();
    router.replace("/login");
  };

  // 3. 가게 설정 저장 로직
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
    if (error) alert(error.message);
    else alert("✅ 설정이 저장되었습니다.");
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      let imageUrl = null;
      if (imageFile) {
        const fileName = `${user.id}/${Date.now()}`;
        await supabase.storage
          .from("product-images")
          .upload(fileName, imageFile);
        imageUrl = supabase.storage
          .from("product-images")
          .getPublicUrl(fileName).data.publicUrl;
      }
      const { error } = await supabase.from("product_slots").insert({
        owner_id: user.id,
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
      alert("상품이 성공적으로 등록되었습니다.");
      setForm({
        slot_number: "",
        name: "",
        size: "",
        price: "",
        stock_qty: "1",
        description: "",
      });
      setImageFile(null);
      setPreviewUrl(null);
      fetchData(user.id);
      setActiveTab("dashboard");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading || !profile)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f172a]">
        <Loader2 className="animate-spin text-white" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-[#0f172a] text-slate-200">
      {/* 사이드바 - 호버/액티브 효과 추가 */}
      <aside className="w-64 bg-[#1e293b] border-r border-slate-700 fixed h-full p-6 flex flex-col shadow-2xl">
        <div className="mb-10">
          <h1 className="text-2xl font-black text-blue-500 tracking-tighter">
            Vintive.
          </h1>
        </div>
        <nav className="flex-1 space-y-2">
          {[
            { id: "dashboard", icon: LayoutDashboard, label: "대시보드" },
            { id: "orders", icon: Truck, label: "주문 관리" },
            { id: "register", icon: PackagePlus, label: "상품 등록" },
            { id: "settings", icon: Settings, label: "가게 설정" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition-all active:scale-95 ${activeTab === tab.id ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:bg-slate-700"}`}
            >
              <tab.icon size={20} /> {tab.label}
            </button>
          ))}
        </nav>

        {/* 로그아웃 섹션 */}
        <div className="mt-auto p-4 bg-slate-800/40 rounded-3xl border border-slate-700/50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-3 text-[11px] font-black text-slate-500 hover:text-white hover:bg-red-500/10 rounded-xl transition-all active:scale-95"
          >
            <LogOut size={14} /> 로그아웃
          </button>
        </div>
      </aside>

      {/* 메인 화면 */}
      <main className="flex-1 ml-64 p-10 overflow-y-auto">
        {activeTab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="mb-10">
              <h2 className="text-4xl font-black text-white tracking-tighter">
                마스터 페이지
              </h2>
              <p className="text-slate-500 font-bold mt-1">
                인스타그램 연결: @{profile.instagram_id || "미연결"}
              </p>
            </div>
            <div className="bg-[#1e293b] rounded-[32px] border border-slate-700 overflow-hidden shadow-2xl">
              <table className="w-full text-left">
                <thead className="bg-[#1e293b] border-b border-slate-700 text-slate-500 text-[11px] font-black uppercase">
                  <tr>
                    <th className="p-6">상품 정보</th>
                    <th className="p-6">사이즈</th>
                    <th className="p-6">가격</th>
                    <th className="p-6">상태</th>
                    <th className="p-6 text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {products.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-700 overflow-hidden border border-slate-600 shrink-0">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-black">
                            No.{p.slot_number}
                          </p>
                          <p className="font-black text-white">{p.name}</p>
                        </div>
                      </td>
                      <td className="p-6 font-bold text-slate-400">
                        {p.size || "-"}
                      </td>
                      <td className="p-6 font-black text-blue-400 text-lg">
                        {p.price.toLocaleString()}원
                      </td>
                      <td className="p-6">
                        <span
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-black border ${p.status === "active" ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-red-500/10 text-red-500 border-red-500/20"}`}
                        >
                          {p.status === "active" ? "판매중" : "품절"}
                        </span>
                      </td>
                      <td className="p-6 text-right">
                        <button
                          onClick={() => startTimeAttack(p.id)}
                          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-90 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-900/40 transition-all"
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

        {/* 상품 등록 (Description 복구됨) */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto bg-[#1e293b] p-12 rounded-[48px] shadow-2xl border border-slate-700 animate-in zoom-in-95">
            <h2 className="text-3xl font-black text-white mb-10 tracking-tighter">
              상품 등록
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex gap-4">
                <div className="w-1/4">
                  <label className="block text-[11px] font-black text-slate-500 mb-2 uppercase">
                    No.
                  </label>
                  <input
                    className="w-full p-5 bg-slate-800 rounded-3xl text-slate-400 font-bold border-none"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-3/4">
                  <label className="block text-[11px] font-black text-slate-300 mb-2 uppercase">
                    Name
                  </label>
                  <input
                    className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-3xl text-white font-bold outline-none focus:border-blue-500"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="block text-[11px] font-black text-slate-300 mb-2 uppercase">
                    Size
                  </label>
                  <input
                    className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-3xl text-white font-bold"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-[11px] font-black text-slate-300 mb-2 uppercase">
                    Price (₩)
                  </label>
                  <input
                    type="number"
                    className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-3xl text-white font-black"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              {/* 📝 상품 설명 (선택 항목) */}
              <div>
                <label className="block text-[11px] font-black text-slate-300 mb-2 uppercase">
                  Description
                </label>
                <textarea
                  className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-3xl text-white h-32 resize-none focus:border-blue-500 outline-none"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="상품에 대한 설명을 입력하세요"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-300 mb-2 uppercase">
                  Image
                </label>
                <label className="flex flex-col items-center justify-center w-full h-48 bg-slate-800 border-4 border-dashed border-slate-700 rounded-[32px] cursor-pointer hover:bg-slate-700/50 transition-all overflow-hidden">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="text-slate-500" size={40} />
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="w-full py-6 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-[32px] font-black shadow-xl shadow-blue-900/50 transition-all"
              >
                {uploading ? (
                  <Loader2 className="animate-spin mx-auto" />
                ) : (
                  "지금 상품 등록"
                )}
              </button>
            </form>
          </div>
        )}

        {/* 가게 설정 탭 (완전 복구) */}
        {activeTab === "settings" && (
          <div className="max-w-xl mx-auto bg-[#1e293b] p-12 rounded-[48px] shadow-2xl border border-slate-700 animate-in fade-in">
            <h2 className="text-3xl font-black text-white mb-10 tracking-tighter">
              가게 정보 설정
            </h2>
            <form onSubmit={handleProfileUpdate} className="space-y-6">
              <div>
                <label className="block text-[11px] font-black text-slate-500 mb-2 uppercase">
                  Shop Name
                </label>
                <input
                  className="w-full p-4 bg-slate-800 border-2 border-slate-700 rounded-2xl text-white font-bold"
                  value={profile.shop_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, shop_name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-500 mb-2 uppercase">
                  Instagram ID
                </label>
                <input
                  className="w-full p-4 bg-slate-800 border-2 border-slate-700 rounded-2xl text-white font-bold"
                  value={profile.instagram_id || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, instagram_id: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input
                  className="w-full p-4 bg-slate-800 border-2 border-slate-700 rounded-2xl text-white font-bold"
                  placeholder="은행명"
                  value={profile.bank_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, bank_name: e.target.value })
                  }
                />
                <input
                  className="w-full p-4 bg-slate-800 border-2 border-slate-700 rounded-2xl text-white font-bold"
                  placeholder="예금주"
                  value={profile.account_holder || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, account_holder: e.target.value })
                  }
                />
              </div>
              <input
                className="w-full p-4 bg-slate-800 border-2 border-slate-700 rounded-2xl text-white font-bold"
                placeholder="계좌번호"
                value={profile.bank_account || ""}
                onChange={(e) =>
                  setProfile({ ...profile, bank_account: e.target.value })
                }
              />
              <button
                type="submit"
                className="w-full py-5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-[24px] font-black shadow-xl shadow-blue-900/50 transition-all mt-4"
              >
                설정 저장하기
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
