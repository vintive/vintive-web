"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { ProductSlot } from "@/types";
import {
  LayoutDashboard,
  PackagePlus,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Trash2,
  Search,
  Menu,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "register">(
    "dashboard",
  );
  const [products, setProducts] = useState<ProductSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false); // 업로드 로딩 상태

  // 입력 폼 상태
  const [form, setForm] = useState({
    slot_number: "",
    name: "",
    price: "",
    stock_qty: "1",
    description: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from("product_slots")
      .select("*")
      .order("slot_number", { ascending: true });
    if (data) setProducts(data);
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
    if (!confirm("정말 삭제하시겠습니까? 복구할 수 없습니다.")) return;
    await supabase.from("product_slots").delete().eq("id", id);
    fetchProducts();
  };

  // 통계 계산
  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.status === "active").length;
  const soldOutProducts = products.filter((p) => p.status !== "active").length;

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* 1. 사이드바 (Sidebar) - PC용 */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 fixed h-full z-10">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Vintive.
          </h1>
          <p className="text-xs text-slate-400 mt-1">SaaS Admin v1.0</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${
              activeTab === "dashboard"
                ? "bg-blue-50 text-blue-700 shadow-sm"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${
              activeTab === "register"
                ? "bg-blue-50 text-blue-700 shadow-sm"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <PackagePlus size={20} /> 상품 등록
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
              M
            </div>
            <div className="text-sm">
              <p className="font-bold text-slate-700">Master Admin</p>
              <p className="text-xs text-slate-400">admin@vintive.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* 2. 메인 컨텐츠 영역 */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto">
        {/* 모바일 헤더 */}
        <div className="md:hidden flex justify-between items-center mb-6 bg-white p-4 rounded-xl shadow-sm">
          <h1 className="text-xl font-bold text-blue-600">Vintive.</h1>
          <button className="text-slate-500">
            <Menu />
          </button>
        </div>

        {/* --- 대시보드 탭 --- */}
        {activeTab === "dashboard" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* 상단 통계 카드 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-sm text-slate-400 mb-1">총 등록 상품</p>
                <h3 className="text-3xl font-bold text-slate-800">
                  {totalProducts}개
                </h3>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-sm text-slate-400 mb-1">판매 중</p>
                <h3 className="text-3xl font-bold text-blue-600">
                  {activeProducts}개
                </h3>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-sm text-slate-400 mb-1">품절 / 마감</p>
                <h3 className="text-3xl font-bold text-slate-400">
                  {soldOutProducts}개
                </h3>
              </div>
            </div>

            {/* 상품 리스트 (테이블 형태) */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <ShoppingBag className="text-blue-500" size={20} /> 최근
                  등록된 상품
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
                    <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-100">
                      <th className="p-4 font-medium">상품 정보</th>
                      <th className="p-4 font-medium">가격 / 재고</th>
                      <th className="p-4 font-medium">상태</th>
                      <th className="p-4 font-medium text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((product) => (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50 transition group"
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
                              <p className="font-bold text-slate-800 text-sm">
                                No. {product.slot_number}
                              </p>
                              <p className="text-slate-500 text-sm">
                                {product.name}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-slate-700">
                            {product.price.toLocaleString()}원
                          </p>
                          <p className="text-xs text-slate-400">
                            재고 {product.stock_qty}개
                          </p>
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                              product.status === "active"
                                ? "bg-green-50 text-green-700 border-green-100"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${product.status === "active" ? "bg-green-500" : "bg-slate-400"}`}
                            ></span>
                            {product.status === "active" ? "판매중" : "품절"}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() =>
                                toggleStatus(product.id, product.status)
                              }
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="상태 변경"
                            >
                              {product.status === "active" ? (
                                <XCircle size={18} />
                              ) : (
                                <CheckCircle2 size={18} />
                              )}
                            </button>
                            <button
                              onClick={() => deleteProduct(product.id)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="삭제"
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
              {products.length === 0 && (
                <div className="p-10 text-center text-slate-400">
                  등록된 상품이 없습니다.
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- 상품 등록 탭 --- */}
        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-100">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">
                새 상품 등록
              </h2>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-1/3">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      번호 (No.)
                    </label>
                    <input
                      type="number"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      placeholder="1"
                      value={form.slot_number}
                      onChange={(e) =>
                        setForm({ ...form, slot_number: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="w-2/3">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      상품명
                    </label>
                    <input
                      type="text"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      placeholder="상품명을 입력하세요"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-1/2">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      가격
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        className="w-full p-3 pl-8 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        placeholder="0"
                        value={form.price}
                        onChange={(e) =>
                          setForm({ ...form, price: e.target.value })
                        }
                        required
                      />
                      <span className="absolute left-3 top-3.5 text-slate-400 text-sm">
                        ₩
                      </span>
                    </div>
                  </div>
                  <div className="w-1/2">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      재고
                    </label>
                    <input
                      type="number"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      value={form.stock_qty}
                      onChange={(e) =>
                        setForm({ ...form, stock_qty: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    상품 이미지
                  </label>
                  <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 transition overflow-hidden bg-slate-50">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <ImageIcon className="w-8 h-8 text-slate-400 mb-2" />
                        <p className="text-sm text-slate-500">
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
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    설명 (선택)
                  </label>
                  <textarea
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition h-24 resize-none"
                    placeholder="상품에 대한 간단한 설명을 적어주세요."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="px-8 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 transition shadow-lg shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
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
