"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PackagePlus,
  Truck,
  Settings,
  Power,
  PowerOff,
  LogOut,
  Download,
  ChevronDown,
  Image as ImageIcon,
  Loader2,
  Store,
  Banknote,
  User,
  Hash, // Store 아이콘 추가됨
} from "lucide-react";
import * as XLSX from "xlsx";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "register" | "orders" | "settings"
  >("dashboard");

  // 엑셀 다운로드를 위한 택배사 상태 복구
  const [courierType, setCourierType] = useState<
    "CJ" | "POST" | "ROSEN" | "LOTTE" | "HANJIN" | "GENERAL"
  >("CJ");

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
    // ⚠️ 오류 수정: ascending: true/false 문법으로 변경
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

  // 엑셀 다운로드 로직 복구
  const downloadExcel = () => {
    if (orders.length === 0) return alert("다운로드할 주문 내역이 없습니다.");

    let data = [];
    let fileName = "";
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");

    if (courierType === "CJ") {
      fileName = `CJ대한통운_발송명단_${dateStr}.xlsx`;
      data = orders.map((o) => ({
        받는분: o.buyer_name,
        전화번호: o.buyer_phone,
        주소: `${o.address} ${o.detail_address}`,
        품목: o.product_name,
        수량: 1,
      }));
    } else {
      fileName = `주문내역_${dateStr}.xlsx`;
      data = orders.map((o) => ({
        주문일시: o.created_at,
        상품명: o.product_name,
        구매자: o.buyer_name,
        연락처: o.buyer_phone,
        주소: `${o.address} ${o.detail_address}`,
        입금자: o.depositor_name,
        금액: o.total_price,
      }));
    }

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Orders");
    XLSX.writeFile(wb, fileName);
  };

  // 상품 등록 관련
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const fetchNextSlot = async () => {
    // ⚠️ 오류 수정: descending 대신 ascending: false 사용
    const { data } = await supabase
      .from("product_slots")
      .select("slot_number")
      .eq("owner_id", user.id)
      .order("slot_number", { ascending: false })
      .limit(1);
    const next = data && data.length > 0 ? data[0].slot_number + 1 : 1;
    setForm((prev) => ({ ...prev, slot_number: String(next) }));
  };
  useEffect(() => {
    if (activeTab === "register" && user) fetchNextSlot();
  }, [activeTab]);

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
      alert("상품 등록 완료!");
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

  // 타임어택 시작
  const startTimeAttack = async (id: number) => {
    if (!confirm("타임어택을 시작하시겠습니까? (결제 링크 복사됨)")) return;
    const link = `${window.location.origin}/pay/${id}`;
    try {
      await navigator.clipboard.writeText(link);
      await supabase
        .from("product_slots")
        .update({ reserved_at: new Date().toISOString() })
        .eq("id", id);
      alert("링크 복사 완료!");
      fetchData(user.id);
    } catch (e) {
      alert("복사 실패");
    }
  };

  if (loading || !profile)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin text-blue-600" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* 사이드바 (Light Mode) */}
      <aside className="w-64 bg-white border-r border-slate-200 fixed h-full p-6 flex flex-col shadow-sm z-10">
        <div className="mb-10">
          <h1 className="text-2xl font-black text-blue-600 tracking-tighter">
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
              className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all active:scale-95 ${activeTab === tab.id ? "bg-blue-600 text-white shadow-md" : "text-slate-500 hover:bg-slate-100"}`}
            >
              <tab.icon size={20} /> {tab.label}
            </button>
          ))}
        </nav>

        {/* 봇 제어 및 로그아웃 (복구됨) */}
        <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              Bot Status
            </span>
            <span
              className={`w-2 h-2 rounded-full ${profile.bot_status === "RUNNING" ? "bg-green-500 animate-pulse" : "bg-red-400"}`}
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
            className={`w-full py-2.5 rounded-xl text-xs font-black shadow-sm transition-all active:scale-95 ${profile.bot_status === "RUNNING" ? "bg-white text-red-500 border border-red-100" : "bg-slate-800 text-white"}`}
          >
            {profile.bot_status === "RUNNING" ? "봇 끄기" : "봇 켜기"}
          </button>
          <button
            onClick={() => {
              if (confirm("로그아웃?")) {
                supabase.auth.signOut();
                router.replace("/login");
              }
            }}
            className="flex items-center justify-center gap-2 w-full text-[11px] font-bold text-slate-400 hover:text-slate-600 py-2"
          >
            <LogOut size={14} /> 로그아웃
          </button>
        </div>
      </aside>

      {/* 메인 컨텐츠 */}
      <main className="flex-1 ml-64 p-10 overflow-y-auto">
        {/* 대시보드 탭 */}
        {activeTab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8">
              <h2 className="text-3xl font-black text-slate-900">
                {profile.shop_name}
              </h2>
              <p className="text-slate-500 font-bold">
                @{profile.instagram_id}
              </p>
            </div>
            <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-6">상품</th>
                    <th className="p-6">사이즈</th>
                    <th className="p-6">가격</th>
                    <th className="p-6">상태</th>
                    <th className="p-6 text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span className="font-bold text-slate-900">
                          No.{p.slot_number} {p.name}
                        </span>
                      </td>
                      <td className="p-6 text-slate-500 font-medium">
                        {p.size || "-"}
                      </td>
                      <td className="p-6 text-blue-600 font-black">
                        {p.price.toLocaleString()}원
                      </td>
                      <td className="p-6">
                        <span
                          className={`px-2 py-1 rounded text-[10px] font-bold ${p.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                        >
                          {p.status === "active" ? "판매중" : "품절"}
                        </span>
                      </td>
                      <td className="p-6 text-right">
                        <button
                          onClick={() => startTimeAttack(p.id)}
                          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-black active:scale-95 transition-all"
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

        {/* 상품 등록 탭 */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto bg-white p-10 rounded-[32px] shadow-lg border border-slate-200 animate-in zoom-in-95">
            <h2 className="text-2xl font-black text-slate-900 mb-8">
              상품 등록
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex gap-4">
                <div className="w-1/4">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    번호
                  </label>
                  <input
                    className="w-full p-4 bg-slate-100 rounded-xl font-bold text-slate-500"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-3/4">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    상품명
                  </label>
                  <input
                    className="w-full p-4 border border-slate-200 rounded-xl font-bold focus:border-blue-500 outline-none"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    사이즈
                  </label>
                  <input
                    className="w-full p-4 border border-slate-200 rounded-xl font-bold"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  />
                </div>
                <div className="w-1/2">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    가격
                  </label>
                  <input
                    type="number"
                    className="w-full p-4 border border-slate-200 rounded-xl font-bold"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">
                  설명
                </label>
                <textarea
                  className="w-full p-4 border border-slate-200 rounded-xl font-medium h-24 resize-none focus:border-blue-500 outline-none"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="상세 설명 입력"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">
                  이미지
                </label>
                <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      className="h-full w-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="mx-auto text-slate-400 mb-2" />
                      <span className="text-xs text-slate-400 font-bold">
                        이미지 업로드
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
                className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-lg transition-all"
              >
                {uploading ? "등록 중..." : "등록하기"}
              </button>
            </form>
          </div>
        )}

        {/* 주문 관리 탭 (엑셀 복구됨) */}
        {activeTab === "orders" && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black text-slate-900">주문 관리</h2>
              <div className="flex gap-2">
                <div className="relative">
                  <select
                    className="appearance-none bg-white border border-slate-300 text-slate-700 py-3 pl-4 pr-10 rounded-xl font-bold outline-none cursor-pointer"
                    value={courierType}
                    onChange={(e) => setCourierType(e.target.value as any)}
                  >
                    <option value="CJ">CJ대한통운</option>
                    <option value="POST">우체국택배</option>
                    <option value="ROSEN">로젠택배</option>
                    <option value="LOTTE">롯데택배</option>
                    <option value="HANJIN">한진택배</option>
                    <option value="GENERAL">일반 엑셀</option>
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-3.5 text-slate-400 pointer-events-none"
                    size={16}
                  />
                </div>
                <button
                  onClick={downloadExcel}
                  className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold shadow-md"
                >
                  <Download size={18} /> 엑셀 다운로드
                </button>
              </div>
            </div>
            <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-6">일시</th>
                    <th className="p-6">상품</th>
                    <th className="p-6">구매자</th>
                    <th className="p-6">입금자</th>
                    <th className="p-6 text-right">금액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="p-6 text-xs text-slate-400 font-bold">
                        {new Date(o.created_at).toLocaleString()}
                      </td>
                      <td className="p-6 font-bold text-slate-900">
                        {o.product_name}
                      </td>
                      <td className="p-6">
                        <p className="font-bold text-slate-800">
                          {o.buyer_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {o.buyer_phone}
                        </p>
                      </td>
                      <td className="p-6 text-blue-600 font-bold">
                        {o.depositor_name}
                      </td>
                      <td className="p-6 text-right font-black text-slate-900">
                        {(o.total_price || 0).toLocaleString()}원
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-20 text-center text-slate-400 font-bold"
                      >
                        주문 내역이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 가게 설정 탭 */}
        {activeTab === "settings" && (
          <div className="max-w-xl mx-auto bg-white p-10 rounded-[32px] shadow-lg border border-slate-200 animate-in fade-in">
            <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-2">
              <Settings className="text-blue-600" /> 가게 설정
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await supabase
                  .from("profiles")
                  .update(profile)
                  .eq("id", user.id);
                alert("저장 완료!");
              }}
              className="space-y-6"
            >
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">
                  상호명
                </label>
                <div className="relative">
                  <input
                    className="w-full p-4 pl-10 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    value={profile.shop_name || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, shop_name: e.target.value })
                    }
                  />
                  <Store
                    className="absolute left-3 top-4 text-slate-400"
                    size={18}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">
                  인스타그램 ID
                </label>
                <div className="relative">
                  <input
                    className="w-full p-4 pl-10 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    value={profile.instagram_id || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, instagram_id: e.target.value })
                    }
                  />
                  <User
                    className="absolute left-3 top-4 text-slate-400"
                    size={18}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    은행명
                  </label>
                  <div className="relative">
                    <input
                      className="w-full p-4 pl-10 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                      value={profile.bank_name || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, bank_name: e.target.value })
                      }
                    />
                    <Banknote
                      className="absolute left-3 top-4 text-slate-400"
                      size={18}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    예금주
                  </label>
                  <div className="relative">
                    <input
                      className="w-full p-4 pl-10 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                      value={profile.account_holder || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          account_holder: e.target.value,
                        })
                      }
                    />
                    <User
                      className="absolute left-3 top-4 text-slate-400"
                      size={18}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">
                  계좌번호
                </label>
                <div className="relative">
                  <input
                    className="w-full p-4 pl-10 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    value={profile.bank_account || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, bank_account: e.target.value })
                    }
                  />
                  <Hash
                    className="absolute left-3 top-4 text-slate-400"
                    size={18}
                  />
                </div>
              </div>
              <button className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-md mt-4 transition-all">
                저장하기
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
