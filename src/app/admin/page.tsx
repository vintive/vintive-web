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
  Ruler, // 👈 자(Ruler) 아이콘 추가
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

  // 폼 상태 (size 추가됨!)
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
    if (activeTab === "register") fetchNextSlotNumber();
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
    if (!confirm("⏱️ 타임어택을 시작하시겠습니까?")) return;
    const link = `${window.location.origin}/pay/${id}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch (err) {
      console.error(err);
    }
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("product_slots")
      .update({ reserved_at: now })
      .eq("id", id);
    if (error) {
      alert("오류: " + error.message);
      return;
    }
    alert(`✅ 타임어택 시작!\n🔗 ${link}`);
    fetchProducts();
  };

  const downloadExcel = () => {
    /* 기존 엑셀 로직 유지 (생략) */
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

  const toggleStatus = async (id: number, status: string) => {
    await supabase
      .from("product_slots")
      .update({ status: status === "active" ? "sold_out" : "active" })
      .eq("id", id);
    fetchProducts();
  };
  const deleteProduct = async (id: number) => {
    if (!confirm("삭제하시겠습니까?")) return;
    await supabase.from("product_slots").delete().eq("id", id);
    fetchProducts();
  };

  if (!mounted) return null;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 font-sans text-slate-900 dark:text-slate-100">
      {/* 사이드바 생략 (기존 유지) */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 fixed h-full z-10 p-4 space-y-2">
        {/* ...사이드바 내용... */}
        <div className="p-4">
          <h1 className="text-2xl font-bold text-blue-600">Vintive.</h1>
        </div>
        <button
          onClick={() => setActiveTab("dashboard")}
          className="p-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
        >
          대시보드
        </button>
        <button
          onClick={() => setActiveTab("orders")}
          className="p-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
        >
          주문 관리
        </button>
        <button
          onClick={() => setActiveTab("register")}
          className="p-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
        >
          상품 등록
        </button>
      </aside>

      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto">
        {/* 대시보드 탭 */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            {/* ...상단 카드... */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-bold mb-4">상품 목록</h2>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-slate-500">
                    <th className="p-4">상품 정보</th>
                    <th className="p-4">사이즈</th>
                    <th className="p-4">가격</th>
                    <th className="p-4">상태</th>
                    <th className="p-4 text-right">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      <td className="p-4 flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-200 rounded-lg overflow-hidden">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-sm">
                            No.{p.slot_number}
                          </p>
                          <p className="text-sm">{p.name}</p>
                        </div>
                      </td>
                      {/* 👇 사이즈 표시 */}
                      <td className="p-4 font-medium text-slate-600 dark:text-slate-300">
                        {p.size || "-"}
                      </td>
                      <td className="p-4 font-bold">
                        {p.price.toLocaleString()}원
                      </td>
                      <td className="p-4">
                        {p.status === "active" ? (
                          <span className="text-green-500 font-bold">
                            판매중
                          </span>
                        ) : (
                          <span className="text-slate-400">품절</span>
                        )}
                        {p.reserved_at && p.status === "active" && (
                          <span className="text-red-500 text-xs ml-2 animate-pulse">
                            ⏱️진행중
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right flex justify-end gap-2">
                        {p.status === "active" && (
                          <button
                            onClick={() => startTimeAttack(p.id)}
                            className="px-2 py-1 bg-indigo-600 text-white text-xs rounded"
                          >
                            START
                          </button>
                        )}
                        <button
                          onClick={() => toggleStatus(p.id, p.status)}
                          className="p-2 bg-slate-100 rounded text-slate-500"
                        >
                          변경
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          className="p-2 bg-red-100 rounded text-red-500"
                        >
                          삭제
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
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
            <h2 className="text-2xl font-bold mb-6">새 상품 등록</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex gap-4">
                <div className="w-1/4">
                  <label className="block text-sm font-bold mb-2">No.</label>
                  <input
                    type="number"
                    className="w-full p-3 bg-slate-100 rounded-xl text-slate-500 font-bold cursor-not-allowed"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-3/4">
                  <label className="block text-sm font-bold mb-2">상품명</label>
                  <input
                    type="text"
                    className="w-full p-3 border rounded-xl"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* 👇 사이즈 입력칸 추가 */}
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="block text-sm font-bold mb-2">사이즈</label>
                  <div className="relative">
                    <input
                      type="text"
                      className="w-full p-3 pl-10 border rounded-xl"
                      placeholder="예: XL, 105"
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
                  <label className="block text-sm font-bold mb-2">가격</label>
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

              {/* 나머지 폼들 (재고, 이미지 등) - 기존 코드 유지 */}
              <div>
                <label className="block text-sm font-bold mb-2">재고</label>
                <input
                  type="number"
                  className="w-full p-3 border rounded-xl"
                  value={form.stock_qty}
                  onChange={(e) =>
                    setForm({ ...form, stock_qty: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">이미지</label>
                <input
                  type="file"
                  className="w-full"
                  onChange={handleImageChange}
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">설명</label>
                <textarea
                  className="w-full p-3 border rounded-xl h-24"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="px-6 py-3 rounded-xl bg-slate-100"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-8 py-3 rounded-xl bg-blue-600 text-white font-bold"
                >
                  {uploading ? "저장 중..." : "등록하기"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
