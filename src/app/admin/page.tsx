"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { supabase } from "@/lib/supabase";
import { ProductSlot } from "@/types";
import * as XLSX from "xlsx";
import {
  LayoutDashboard,
  PackagePlus,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Trash2,
  Menu,
  Image as ImageIcon,
  Loader2,
  Moon,
  Sun,
  Truck,
  Download,
  ChevronDown,
  Play,
  Hash,
  Ruler, // 👈 자 아이콘 추가
} from "lucide-react";

export default function AdminPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "dashboard" | "register" | "orders"
  >("dashboard");
  const [courierType, setCourierType] = useState<
    "CJ" | "POST" | "ROSEN" | "LOTTE" | "HANJIN" | "GENERAL"
  >("CJ");

  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  // 폼 상태 (size 추가됨)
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

  useEffect(() => {
    setMounted(true);
    fetchProducts();
    fetchOrders();
  }, []);

  useEffect(() => {
    if (activeTab === "register") {
      fetchNextSlotNumber();
    }
  }, [activeTab]);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from("product_slots")
      .select("*")
      .order("slot_number", { ascending: true });
    if (data) setProducts(data);
  };

  const fetchOrders = async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setOrders(data);
  };

  const fetchNextSlotNumber = async () => {
    const { data } = await supabase
      .from("product_slots")
      .select("slot_number")
      .order("slot_number", { ascending: false })
      .limit(1);

    const nextNum = data && data.length > 0 ? data[0].slot_number + 1 : 1;
    setForm((prev) => ({ ...prev, slot_number: String(nextNum) }));
  };

  const startTimeAttack = async (id: number) => {
    if (
      !confirm(
        "⏱️ 타임어택을 시작하시겠습니까?\n지금부터 15분 카운트다운이 시작됩니다.",
      )
    )
      return;

    const link = `${window.location.origin}/pay/${id}`;

    try {
      await navigator.clipboard.writeText(link);
    } catch (err) {
      console.error("클립보드 복사 실패:", err);
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("product_slots")
      .update({ reserved_at: now })
      .eq("id", id);

    if (error) {
      alert("오류 발생: " + error.message);
      return;
    }

    alert(`✅ 타임어택 시작!\n결제 링크가 복사되었습니다.\n\n🔗 ${link}`);
    fetchProducts();
  };

  const downloadExcel = () => {
    if (orders.length === 0) {
      alert("다운로드할 주문 내역이 없습니다.");
      return;
    }

    let excelData = [];
    let fileName = "";
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");

    if (courierType === "CJ") {
      fileName = `CJ대한통운_발송명단_${dateStr}.xlsx`;
      excelData = orders.map((order) => ({
        받는분성명: order.buyer_name,
        받는분전화번호: order.buyer_phone,
        받는분기타연락처: order.buyer_phone,
        우편번호: "",
        주소: order.address,
        상세주소: order.detail_address,
        품목명: order.product_name,
        수량: 1,
        배송메시지: "부재시 문 앞에 놓아주세요",
        운임구분: "신용",
        주문번호: order.id,
      }));
    } else if (courierType === "POST") {
      fileName = `우체국택배_발송명단_${dateStr}.xlsx`;
      excelData = orders.map((order) => ({
        수취인명: order.buyer_name,
        우편번호: "",
        수취인기본주소: order.address,
        수취인상세주소: order.detail_address,
        수취인전화번호: order.buyer_phone,
        수취인이동통신: order.buyer_phone,
        배송메세지: "배송 전 연락바랍니다",
        내용물코드: "01",
        내용물명: order.product_name,
        수량: 1,
      }));
    } else {
      const courierName = {
        ROSEN: "로젠택배",
        LOTTE: "롯데택배",
        HANJIN: "한진택배",
        GENERAL: "통합발송명단",
      }[courierType];

      fileName = `${courierName}_발송명단_${dateStr}.xlsx`;
      excelData = orders.map((order) => ({
        주문일시: new Date(order.created_at).toLocaleString("ko-KR"),
        수령인: order.buyer_name,
        연락처: order.buyer_phone,
        우편번호: "",
        주소: `${order.address} ${order.detail_address}`,
        상품명: order.product_name,
        수량: 1,
        배송메모: "배송 전 연락 주세요",
        주문번호: order.id,
      }));
    }

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "발송명단");
    XLSX.writeFile(workbook, fileName);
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
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${form.slot_number}_${Date.now()}.${fileExt}`;
        const filePath = `product_images/${fileName}`;
        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, imageFile);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);
        imageUrl = data.publicUrl;
      }
      const { error } = await supabase.from("product_slots").insert({
        slot_number: Number(form.slot_number),
        name: form.name,
        size: form.size, // 👈 사이즈 저장
        price: Number(form.price),
        stock_qty: Number(form.stock_qty),
        description: form.description,
        status: "active",
        image_url: imageUrl,
      });
      if (error) throw error;
      alert(`✅ No.${form.slot_number} 상품 등록 완료!`);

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
      fetchProducts();
      setActiveTab("dashboard");
    } catch (error: any) {
      alert(`오류: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const toggleStatus = async (id: number, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "sold_out" : "active";
    await supabase
      .from("product_slots")
      .update({ status: newStatus })
      .eq("id", id);
    fetchProducts();
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("정말 삭제하시겠습니까? (삭제된 번호는 돌아오지 않습니다)"))
      return;
    await supabase.from("product_slots").delete().eq("id", id);
    fetchProducts();
  };

  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.status === "active").length;

  if (!mounted) return null;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* 사이드바 */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 fixed h-full z-10 transition-colors duration-300 overflow-y-auto">
        <div className="p-6 border-b border-slate-100 dark:border-slate-700">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Vintive.
          </h1>
          <p className="text-xs text-slate-400 mt-1">SaaS Admin v1.1</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeTab === "dashboard" ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeTab === "orders" ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
          >
            <Truck size={20} /> 주문 관리 ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeTab === "register" ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
          >
            <PackagePlus size={20} /> 상품 등록
          </button>
        </nav>
        <div className="p-4 border-t border-slate-100 dark:border-slate-700 space-y-3">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-full flex items-center justify-between px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            <span>{theme === "dark" ? "다크 모드" : "라이트 모드"}</span>
            {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
              M
            </div>
            <div className="text-sm">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                Master
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* 메인 컨텐츠 */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto">
        <div className="md:hidden flex justify-between items-center mb-6 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
          <h1 className="text-xl font-bold text-blue-600">Vintive.</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 text-slate-500 dark:text-slate-400"
            >
              {theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button className="text-slate-500 dark:text-slate-400">
              <Menu />
            </button>
          </div>
        </div>

        {/* 1. 대시보드 탭 */}
        {activeTab === "dashboard" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                <p className="text-sm text-slate-400 mb-1">총 주문 건수</p>
                <h3 className="text-3xl font-bold text-slate-800 dark:text-white">
                  {orders.length}건
                </h3>
              </div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                <p className="text-sm text-slate-400 mb-1">판매 중 상품</p>
                <h3 className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  {activeProducts}개
                </h3>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <ShoppingBag className="text-blue-500" size={20} /> 상품 목록
                </h2>
                <button
                  onClick={fetchProducts}
                  className="text-sm text-slate-400 hover:text-blue-600 underline"
                >
                  새로고침
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700">
                      <th className="p-4 font-medium">상품 정보</th>
                      <th className="p-4 font-medium">사이즈</th>
                      <th className="p-4 font-medium">가격 / 재고</th>
                      <th className="p-4 font-medium">상태</th>
                      <th className="p-4 font-medium text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {products.map((product) => (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition group"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  className="w-full h-full object-cover"
                                  alt=""
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                  <ImageIcon size={16} />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                                No. {product.slot_number}
                              </p>
                              <p className="text-slate-500 dark:text-slate-400 text-sm">
                                {product.name}
                              </p>
                            </div>
                          </div>
                        </td>
                        {/* 👇 사이즈 표시 */}
                        <td className="p-4 font-medium text-slate-600 dark:text-slate-300">
                          {product.size || "-"}
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-slate-700 dark:text-slate-300">
                            {product.price.toLocaleString()}원
                          </p>
                          <p className="text-xs text-slate-400">
                            재고 {product.stock_qty}개
                          </p>
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${product.status === "active" ? "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-100 dark:border-green-800" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600"}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${product.status === "active" ? "bg-green-500" : "bg-slate-400"}`}
                            ></span>
                            {product.status === "active" ? "판매중" : "품절"}
                          </span>
                          {product.reserved_at &&
                            product.status === "active" && (
                              <span className="ml-2 text-xs text-red-500 font-bold animate-pulse">
                                ⏱️ 진행중
                              </span>
                            )}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {product.status === "active" && (
                              <button
                                onClick={() => startTimeAttack(product.id)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 shadow-sm transition mr-2"
                                title="타임어택 시작 & 링크 복사"
                              >
                                <Play size={12} fill="currentColor" /> START
                              </button>
                            )}
                            <button
                              onClick={() =>
                                toggleStatus(product.id, product.status)
                              }
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition"
                            >
                              {product.status === "active" ? (
                                <XCircle size={18} />
                              ) : (
                                <CheckCircle2 size={18} />
                              )}
                            </button>
                            <button
                              onClick={() => deleteProduct(product.id)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2. 주문 관리 탭 */}
        {activeTab === "orders" && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
                주문 내역
              </h2>
              <div className="flex gap-2">
                <div className="relative">
                  <select
                    value={courierType}
                    onChange={(e) => setCourierType(e.target.value as any)}
                    className="appearance-none bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 py-2 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-medium"
                  >
                    <option value="CJ">CJ대한통운</option>
                    <option value="POST">우체국택배</option>
                    <option value="ROSEN">로젠택배</option>
                    <option value="LOTTE">롯데택배</option>
                    <option value="HANJIN">한진택배</option>
                    <option value="GENERAL">일반 (기타)</option>
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-2.5 text-slate-400 pointer-events-none"
                    size={16}
                  />
                </div>
                <button
                  onClick={downloadExcel}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium shadow-sm"
                >
                  <Download size={16} /> 엑셀 다운로드
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700">
                      <th className="p-4 font-medium">주문일시</th>
                      <th className="p-4 font-medium">상품명</th>
                      <th className="p-4 font-medium">주문자/연락처</th>
                      <th className="p-4 font-medium">배송지</th>
                      <th className="p-4 font-medium">입금자명</th>
                      <th className="p-4 font-medium text-right">금액</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {orders.map((order) => (
                      <tr
                        key={order.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <td className="p-4 text-sm text-slate-500 dark:text-slate-400">
                          {new Date(order.created_at).toLocaleString("ko-KR")}
                        </td>
                        <td className="p-4 font-bold text-slate-800 dark:text-slate-200">
                          {order.product_name}
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-slate-700 dark:text-slate-300">
                            {order.buyer_name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {order.buyer_phone}
                          </p>
                        </td>
                        <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                          <p>{order.address}</p>
                          <p className="text-xs text-slate-400">
                            {order.detail_address}
                          </p>
                        </td>
                        <td className="p-4 text-sm text-blue-600 font-medium">
                          {order.depositor_name}
                        </td>
                        <td className="p-4 text-right font-bold text-slate-800 dark:text-white">
                          {(order.total_price || 0).toLocaleString()}원
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr className="text-center">
                        <td colSpan={6} className="p-10 text-slate-400">
                          아직 접수된 주문이 없습니다.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. 상품 등록 탭 */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700 transition-colors">
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-6">
                새 상품 등록
              </h2>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-1/3">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      번호 (No.)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        className="w-full p-3 pl-10 bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none text-slate-500 dark:text-slate-400 cursor-not-allowed font-bold"
                        value={form.slot_number}
                        readOnly
                      />
                      <Hash
                        className="absolute left-3 top-3.5 text-slate-400"
                        size={18}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1 ml-1">
                      * 자동 배정됩니다.
                    </p>
                  </div>
                  <div className="w-2/3">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      상품명
                    </label>
                    <input
                      type="text"
                      className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition text-slate-900 dark:text-white"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                {/* 👇 사이즈 입력칸 추가 */}
                <div className="flex gap-4">
                  <div className="w-1/2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      사이즈
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        className="w-full p-3 pl-10 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition text-slate-900 dark:text-white"
                        placeholder="예: XL, 105, Free"
                        value={form.size}
                        onChange={(e) =>
                          setForm({ ...form, size: e.target.value })
                        }
                      />
                      <Ruler
                        className="absolute left-3 top-3.5 text-slate-400"
                        size={18}
                      />
                    </div>
                  </div>
                  <div className="w-1/2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      가격
                    </label>
                    <input
                      type="number"
                      className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition text-slate-900 dark:text-white"
                      value={form.price}
                      onChange={(e) =>
                        setForm({ ...form, price: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      재고
                    </label>
                    <input
                      type="number"
                      className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition text-slate-900 dark:text-white"
                      value={form.stock_qty}
                      onChange={(e) =>
                        setForm({ ...form, stock_qty: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    상품 이미지
                  </label>
                  <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition overflow-hidden bg-slate-50 dark:bg-slate-900">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <ImageIcon className="w-8 h-8 text-slate-400 mb-2" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          클릭하여 이미지 업로드
                        </p>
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

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    설명
                  </label>
                  <textarea
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition h-24 resize-none text-slate-900 dark:text-white"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="px-8 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition shadow-lg shadow-blue-500/30 flex items-center gap-2"
                  >
                    {uploading && (
                      <Loader2 className="animate-spin" size={18} />
                    )}
                    {uploading ? "저장 중..." : "상품 등록하기"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
