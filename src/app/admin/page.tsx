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
        const { error: upErr } = await supabase.storage
          .from("product-images")
          .upload(fileName, imageFile);
        if (upErr) throw upErr;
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
      alert("등록 완료!");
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
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <Loader2 className="animate-spin text-white" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-[#0f172a] text-slate-200 font-sans">
      {/* 1. 사이드바 (기존 UI 복구) */}
      <aside className="w-64 bg-[#1e293b] border-r border-slate-700 fixed h-full p-6 flex flex-col">
        <div className="mb-10">
          <h1 className="text-2xl font-black text-blue-500 tracking-tighter">
            Vintive.
          </h1>
          <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
            SaaS Admin v1.1
          </p>
        </div>
        <nav className="flex-1 space-y-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition ${activeTab === "dashboard" ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition ${activeTab === "orders" ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <Truck size={20} /> 주문 관리
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition ${activeTab === "register" ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <PackagePlus size={20} /> 상품 등록
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition ${activeTab === "settings" ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <Settings size={20} /> 가게 설정
          </button>
        </nav>

        {/* 🤖 봇 상태 컨트롤러 (사이드바 삽입) */}
        <div className="mt-auto p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 text-center space-y-3">
          <div className="flex justify-between items-center px-1">
            <span className="text-[10px] font-black text-slate-500">
              BOT STATUS
            </span>
            <span
              className={`w-2 h-2 rounded-full ${profile.bot_status === "RUNNING" ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
            ></span>
          </div>
          <button
            onClick={async () => {
              const ns =
                profile.bot_status === "RUNNING" ? "STOPPED" : "RUNNING";
              await supabase
                .from("profiles")
                .update({ bot_status: ns })
                .eq("id", user.id);
              setProfile({ ...profile, bot_status: ns });
            }}
            className={`w-full py-2.5 rounded-xl text-xs font-black transition ${profile.bot_status === "RUNNING" ? "bg-white text-red-600 shadow-sm" : "bg-blue-600 text-white"}`}
          >
            {profile.bot_status === "RUNNING" ? (
              <>
                <PowerOff size={14} className="inline mr-1" /> 봇 가동 중지
              </>
            ) : (
              <>
                <Power size={14} className="inline mr-1" /> 봇 가동 시작
              </>
            )}
          </button>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-[10px] font-bold text-slate-500 hover:text-white flex items-center justify-center gap-1 w-full mt-2"
          >
            <LogOut size={12} /> 로그아웃
          </button>
        </div>
      </aside>

      {/* 2. 메인 컨텐츠 */}
      <main className="flex-1 ml-64 p-10 overflow-y-auto">
        {/* 대시보드 탭 */}
        {activeTab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10">
              <h2 className="text-4xl font-black text-white tracking-tighter mb-2">
                {profile.shop_name || "마스터 페이지"}
              </h2>
              <p className="text-slate-400 font-bold">
                인스타그램 연결: @{profile.instagram_id || "미연결"}
              </p>
            </div>
            <div className="bg-[#1e293b] rounded-[32px] border border-slate-700 shadow-2xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-[#1e293b] border-b border-slate-700 text-slate-400 text-[11px] font-black uppercase tracking-wider">
                  <tr className="text-slate-500">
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
                      className="hover:bg-slate-800/50 transition group"
                    >
                      <td className="p-6 flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-slate-700 overflow-hidden border border-slate-600">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 font-bold">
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
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-black border ${p.status === "active" ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-slate-700/50 text-slate-500 border-slate-600/50"}`}
                        >
                          {p.status === "active" ? "판매중" : "품절"}
                        </span>
                      </td>
                      <td className="p-6 text-right">
                        <button className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition">
                          START
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {products.length === 0 && (
                <div className="p-20 text-center text-slate-500 font-bold">
                  등록된 상품이 없습니다. '상품 등록' 탭에서 시작하세요!
                </div>
              )}
            </div>
          </div>
        )}

        {/* 상품 등록 탭 (이미지 업로드 UI 완벽 복구) */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto bg-[#1e293b] p-12 rounded-[48px] shadow-2xl border border-slate-700 animate-in zoom-in-95 duration-300">
            <h2 className="text-3xl font-black text-white mb-10 tracking-tighter">
              새 상품 등록하기
            </h2>
            <form onSubmit={handleSubmit} className="space-y-8 font-bold">
              <div className="flex gap-6">
                <div className="w-1/4">
                  <label className="block text-xs font-black text-slate-400 mb-3">
                    번호
                  </label>
                  <input
                    className="w-full p-5 bg-slate-800 rounded-[20px] text-slate-500 font-black border-none"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-3/4">
                  <label className="block text-xs font-black text-slate-200 mb-3">
                    상품명
                  </label>
                  <input
                    className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-[20px] text-white focus:border-blue-500 outline-none transition"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-6">
                <div className="w-1/2">
                  <label className="block text-xs font-black text-slate-200 mb-3">
                    사이즈
                  </label>
                  <input
                    className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-[20px] text-white"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    placeholder="Free, L, XL..."
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-xs font-black text-slate-200 mb-3">
                    가격
                  </label>
                  <input
                    type="number"
                    className="w-full p-5 bg-slate-800 border-2 border-slate-700 rounded-[20px] text-white font-black"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-black text-slate-200 mb-3">
                  이미지 업로드
                </label>
                <label className="flex flex-col items-center justify-center w-full h-56 bg-slate-800 border-4 border-dashed border-slate-700 rounded-[32px] cursor-pointer hover:bg-slate-700/50 transition-all overflow-hidden group">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      className="h-full w-full object-cover rounded-[28px]"
                    />
                  ) : (
                    <div className="flex flex-col items-center">
                      <ImageIcon
                        className="text-slate-500 group-hover:text-blue-500 transition-colors"
                        size={40}
                      />
                      <span className="text-xs font-black text-slate-500 mt-2">
                        클릭하여 사진 선택
                      </span>
                    </div>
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
                className="w-full py-6 bg-blue-600 text-white rounded-[24px] font-black shadow-2xl shadow-blue-900 hover:bg-blue-700 hover:scale-[1.02] active:scale-95 transition-all"
              >
                {uploading ? (
                  <Loader2 className="animate-spin mx-auto" />
                ) : (
                  "지금 상품 등록 완료"
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
