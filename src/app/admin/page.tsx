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
  Hash,
  Edit,
  Menu,
  X, // 📱 햄버거 메뉴, 닫기 아이콘 추가
} from "lucide-react";
import * as XLSX from "xlsx";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "register" | "orders" | "settings"
  >("dashboard");
  const [courierType, setCourierType] = useState<
    "CJ" | "POST" | "ROSEN" | "LOTTE" | "HANJIN" | "GENERAL"
  >("CJ");

  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 📱 모바일 메뉴 상태 관리
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // 폼 상태
  const [form, setForm] = useState({
    id: null,
    slot_number: "",
    name: "",
    size: "",
    price: "",
    stock_qty: "1",
    description: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [fileSize, setFileSize] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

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

  const copyLink = async (product: any) => {
    if (product.status === "sold_out")
      return alert("이미 판매가 완료된 상품입니다.");
    if (!confirm(`'${product.name}'의 결제 링크를 복사하시겠습니까?`)) return;
    // id 대신 payment_key를 사용합니다.
    const link = `${window.location.origin}/pay/${product.payment_key}`;
    try {
      await navigator.clipboard.writeText(link);
      await supabase
        .from("product_slots")
        .update({ reserved_at: new Date().toISOString() })
        .eq("id", product.id);
      alert(`✅ 링크 복사 완료!\n구매자에게 전달하세요: ${link}`);
      fetchData(user.id);
    } catch (e) {
      alert("복사 실패");
    }
  };

  const handleEditProduct = (product: any) => {
    setForm({
      id: product.id,
      slot_number: String(product.slot_number),
      name: product.name,
      size: product.size || "",
      price: String(product.price),
      stock_qty: String(product.stock_qty),
      description: product.description || "",
    });
    setPreviewUrl(product.image_url);
    setIsEditing(true);
    setActiveTab("register");
    setIsMobileMenuOpen(false); // 메뉴 선택 시 모바일 메뉴 닫기
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
      if (Number(sizeInMB) > 10) {
        alert(
          `❌ 파일이 너무 큽니다 (${sizeInMB}MB).\n10MB 이하의 이미지만 가능합니다.`,
        );
        return;
      }
      setFileSize(`${sizeInMB} MB`);
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      let imageUrl = previewUrl;
      if (imageFile) {
        const fileName = `${user.id}/${Date.now()}`;
        const { error: upErr } = await supabase.storage
          .from("product-images")
          .upload(fileName, imageFile);
        if (upErr) throw upErr;
        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(fileName);
        imageUrl = data.publicUrl;
      }

      if (isEditing) {
        const { error } = await supabase
          .from("product_slots")
          .update({
            name: form.name,
            size: form.size,
            price: Number(form.price),
            stock_qty: Number(form.stock_qty),
            description: form.description,
            image_url: imageUrl,
          })
          .eq("id", form.id);
        if (error) throw error;
        alert("상품이 수정되었습니다!");
        setIsEditing(false);
      } else {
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
      }
      setForm({
        id: null,
        slot_number: "",
        name: "",
        size: "",
        price: "",
        stock_qty: "1",
        description: "",
      });
      setImageFile(null);
      setPreviewUrl(null);
      setFileSize("");
      fetchData(user.id);
      setActiveTab("dashboard");
    } catch (e: any) {
      if (e.message.includes("Bucket not found"))
        alert(
          '❌ [오류] Supabase 저장소가 없습니다.\nStorage 메뉴에서 "product-images" 라는 Public Bucket을 만들어주세요!',
        );
      else alert(e.message);
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "register" && user && !isEditing) {
      const getNext = async () => {
        const { data } = await supabase
          .from("product_slots")
          .select("slot_number")
          .eq("owner_id", user.id)
          .order("slot_number", { ascending: false })
          .limit(1);
        const next = data && data.length > 0 ? data[0].slot_number + 1 : 1;
        setForm((prev) => ({ ...prev, slot_number: String(next) }));
      };
      getNext();
    }
  }, [activeTab, isEditing]);

  const downloadExcel = () => {
    if (orders.length === 0) return alert("내역 없음");
    let data = [];
    if (courierType === "CJ") {
      data = orders.map((o) => ({
        받는분: o.buyer_name,
        전화번호: o.buyer_phone,
        주소: `${o.address} ${o.detail_address}`,
        품목: o.product_name,
        수량: 1,
      }));
    } else {
      data = orders.map((o) => ({
        일시: o.created_at,
        상품: o.product_name,
        구매자: o.buyer_name,
        연락처: o.buyer_phone,
        주소: o.address,
      }));
    }
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Orders");

    // 📅 날짜 생성 로직 (YYMMDD 형식)
    const date = new Date();
    const year = String(date.getFullYear()).slice(2); // 2026 -> 26
    const month = String(date.getMonth() + 1).padStart(2, "0"); // 2 -> 02
    const day = String(date.getDate()).padStart(2, "0"); // 9 -> 09
    const fileName = `주문내역_${year}${month}${day}.xlsx`; // 주문내역_260209.xlsx

    XLSX.writeFile(wb, fileName);
  };

  if (loading || !profile)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin text-blue-600" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* 📱 모바일 헤더 (모바일에서만 보임) */}
      <div className="md:hidden fixed top-0 left-0 w-full bg-white border-b border-slate-200 z-50 p-4 flex justify-between items-center shadow-sm">
        <h1 className="text-xl font-black text-blue-600 tracking-tighter">
          Vintive.
        </h1>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* 📱 모바일 오버레이 배경 (메뉴 열렸을 때 뒷배경 어둡게) */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* 🖥️ 사이드바 (PC: 고정, 모바일: 슬라이드 메뉴) */}
      <aside
        className={`
          fixed top-0 left-0 h-full bg-white border-r border-slate-200 flex flex-col shadow-sm z-50 transition-transform duration-300 ease-in-out w-64 p-6
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"} 
          md:translate-x-0 md:static md:flex
      `}
      >
        <div className="mb-10 hidden md:block">
          <h1 className="text-2xl font-black text-blue-600 tracking-tighter">
            Vintive.
          </h1>
        </div>

        {/* 모바일에서만 보이는 닫기 버튼 */}
        <div className="md:hidden flex justify-end mb-4">
          <button onClick={() => setIsMobileMenuOpen(false)}>
            <X className="text-slate-400" />
          </button>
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
              onClick={() => {
                setActiveTab(tab.id as any);
                if (tab.id === "register") setIsEditing(false);
                setIsMobileMenuOpen(false); // 📱 메뉴 클릭 시 닫기
              }}
              className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all active:scale-95 ${activeTab === tab.id ? "bg-blue-600 text-white shadow-md" : "text-slate-500 hover:bg-slate-100"}`}
            >
              <tab.icon size={20} /> {tab.label}
            </button>
          ))}
        </nav>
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
              if (confirm("로그아웃 하시겠습니까?")) {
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

      {/* 🖥️ 메인 콘텐츠 영역 (모바일에서는 여백 제거하여 넓게 씀) */}
      <main className="flex-1 p-4 md:p-10 overflow-y-auto mt-16 md:mt-0 w-full">
        {activeTab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                {profile.shop_name}
              </h2>
              <p className="text-slate-500 font-bold">
                @{profile.instagram_id}
              </p>
            </div>

            {/* 📱 모바일: 카드형 리스트 / PC: 테이블 */}
            <div className="space-y-4 md:hidden">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex gap-4 mb-3">
                    <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          className="w-full h-full object-cover"
                          onError={(e) =>
                            (e.currentTarget.style.display = "none")
                          }
                        />
                      ) : (
                        <ImageIcon className="w-full h-full p-3 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-400">
                        No.{p.slot_number}
                      </span>
                      <h3 className="font-bold text-slate-900 text-lg">
                        {p.name}
                      </h3>
                      <p className="text-blue-600 font-black">
                        {p.price.toLocaleString()}원
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span
                      className={`px-2 py-1 rounded text-[10px] font-bold ${p.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                    >
                      {p.status === "active" ? "판매중" : "품절"}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditProduct(p)}
                        className="px-3 py-2 bg-slate-100 rounded-lg text-xs font-bold text-slate-600"
                      >
                        수정
                      </button>
                      <button
                        onClick={() => copyLink(p)}
                        disabled={p.status === "sold_out"}
                        className={`px-3 py-2 rounded-lg text-xs font-bold text-white ${p.status === "sold_out" ? "bg-slate-300" : "bg-slate-900"}`}
                      >
                        {p.status === "sold_out" ? "완료" : "링크"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* PC용 테이블 (기존 유지) */}
            <div className="hidden md:block bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-6">상품</th>
                    <th className="p-6">사이즈</th>
                    <th className="p-6">가격</th>
                    <th className="p-6">상태</th>
                    <th className="p-6 text-right">제어</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                              onError={(e) =>
                                (e.currentTarget.style.display = "none")
                              }
                            />
                          ) : (
                            <ImageIcon className="w-full h-full p-3 text-slate-300" />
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
                      <td className="p-6 text-right flex justify-end gap-2">
                        <button
                          onClick={() => handleEditProduct(p)}
                          className="px-3 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 active:scale-95 transition-all"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => copyLink(p)}
                          disabled={p.status === "sold_out"}
                          className={`px-4 py-2 rounded-xl text-xs font-bold active:scale-95 transition-all ${p.status === "sold_out" ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-slate-900 text-white hover:bg-black"}`}
                        >
                          {p.status === "sold_out" ? "판매완료" : "결제링크"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 📱 상품 등록 폼 반응형 수정 */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto bg-white p-6 md:p-10 rounded-[32px] shadow-lg border border-slate-200 animate-in zoom-in-95">
            <h2 className="text-2xl font-black text-slate-900 mb-8">
              {isEditing ? "상품 수정하기" : "새 상품 등록"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex gap-4">
                <div className="w-1/3 md:w-1/4">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">
                    번호
                  </label>
                  <input
                    className="w-full p-4 bg-slate-100 rounded-xl font-bold text-slate-500"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-2/3 md:w-3/4">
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
                  이미지{" "}
                  {fileSize && (
                    <span className="text-blue-600">({fileSize})</span>
                  )}
                </label>
                <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 relative overflow-hidden">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="mx-auto text-slate-400 mb-2" />
                      <span className="text-xs text-slate-400 font-bold">
                        클릭하여 이미지 업로드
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
                <p className="text-[10px] text-slate-400 mt-2 font-bold text-right">
                  * 이미지 용량 제한: 10MB 이하
                </p>
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-lg transition-all"
              >
                {uploading
                  ? "저장 중..."
                  : isEditing
                    ? "수정 완료"
                    : "등록 완료"}
              </button>
            </form>
          </div>
        )}

        {/* 📱 주문 관리 반응형 수정 */}
        {activeTab === "orders" && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
              <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                주문 관리
              </h2>
              <div className="flex gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:flex-none">
                  <select
                    className="w-full appearance-none bg-white border border-slate-300 text-slate-700 py-3 pl-4 pr-10 rounded-xl font-bold outline-none cursor-pointer"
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
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold shadow-md"
                >
                  <Download size={18} /> <span className="md:hidden">엑셀</span>
                  <span className="hidden md:inline">엑셀 다운로드</span>
                </button>
              </div>
            </div>

            {/* 📱 모바일: 주문 카드 리스트 */}
            <div className="space-y-4 md:hidden">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-slate-400">
                      {new Date(o.created_at).toLocaleDateString()}
                    </span>
                    <span className="font-black text-slate-900">
                      {(o.total_price || 0).toLocaleString()}원
                    </span>
                  </div>
                  <div className="font-bold text-lg mb-1">{o.product_name}</div>
                  <div className="text-sm text-slate-600">
                    {o.buyer_name} ({o.buyer_phone})
                  </div>
                  <div className="text-xs text-slate-400 mt-2">
                    {o.address} {o.detail_address}
                  </div>
                </div>
              ))}
            </div>

            {/* PC: 테이블 */}
            <div className="hidden md:block bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-6">일시</th>
                    <th className="p-6">상품</th>
                    <th className="p-6">구매자</th>
                    <th className="p-6">금액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-6 text-xs text-slate-400">
                        {new Date(o.created_at).toLocaleString()}
                      </td>
                      <td className="p-6 font-bold">{o.product_name}</td>
                      <td className="p-6">
                        {o.buyer_name}{" "}
                        <span className="text-xs text-slate-400">
                          ({o.buyer_phone})
                        </span>
                      </td>
                      <td className="p-6 font-black">
                        {(o.total_price || 0).toLocaleString()}원
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 가게 설정은 입력폼이라 기본적으로 반응형이 잘 먹어서 수정 불필요 */}
        {activeTab === "settings" && (
          <div className="max-w-xl mx-auto bg-white p-6 md:p-10 rounded-[32px] shadow-lg border border-slate-200 animate-in fade-in">
            <h2 className="text-2xl font-black text-slate-900 mb-8">
              가게 설정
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
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  value={profile.shop_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, shop_name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">
                  인스타그램 ID
                </label>
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  value={profile.instagram_id || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, instagram_id: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  placeholder="은행명"
                  value={profile.bank_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, bank_name: e.target.value })
                  }
                />
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  placeholder="예금주"
                  value={profile.account_holder || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, account_holder: e.target.value })
                  }
                />
              </div>
              <input
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                placeholder="계좌번호"
                value={profile.bank_account || ""}
                onChange={(e) =>
                  setProfile({ ...profile, bank_account: e.target.value })
                }
              />
              <button className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-md mt-4">
                저장하기
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
