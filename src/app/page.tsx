"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes"; // 👈 테마 기능
import { supabase } from "@/lib/supabase";
import { ProductSlot } from "@/types";
// 👇 여기 Moon, Sun 아이콘이 꼭 있어야 합니다!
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
} from "lucide-react";

export default function AdminPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [activeTab, setActiveTab] = useState<"dashboard" | "register">(
    "dashboard",
  );
  const [products, setProducts] = useState<ProductSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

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
    setMounted(true);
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
      alert("상품 등록 완료!");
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
    if (!confirm("정말 삭제하시겠습니까?")) return;
    await supabase.from("product_slots").delete().eq("id", id);
    fetchProducts();
  };

  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.status === "active").length;
  const soldOutProducts = products.filter((p) => p.status !== "active").length;

  if (!mounted) return null;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* 1. 사이드바 (PC) */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 fixed h-full z-10 transition-colors duration-300">
        <div className="p-6 border-b border-slate-100 dark:border-slate-700">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Vintive.
          </h1>
          <p className="text-xs text-slate-400 mt-1">SaaS Admin v1.1</p>

          {/* 👇 여기에 강제로 버튼을 넣어봅니다. 이게 보이면 기능은 되는 겁니다! */}
          <button
            onClick={() => alert("나 여기 있어요!")}
            className="bg-red-500 text-white p-2 mt-2"
          >
            테스트 버튼
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${
              activeTab === "dashboard"
                ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${
              activeTab === "register"
                ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <PackagePlus size={20} /> 상품 등록
          </button>
        </nav>

        {/* 👇 다크모드 버튼 (여기에 아이콘이 있습니다) */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-700 space-y-3">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-full flex items-center justify-between px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            <span>{theme === "dark" ? "다크 모드 켜짐" : "라이트 모드"}</span>
            {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <div className="flex items-center gap-3 px-4 py-2 rounded-xl">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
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

      {/* 2. 메인 컨텐츠 */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto">
        {/* 모바일 헤더 */}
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

        {/* --- 대시보드 탭 --- */}
        {activeTab === "dashboard" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
                <p className="text-sm text-slate-400 mb-1">총 등록 상품</p>
                <h3 className="text-3xl font-bold text-slate-800 dark:text-white">
                  {totalProducts}개
                </h3>
              </div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
                <p className="text-sm text-slate-400 mb-1">판매 중</p>
                <h3 className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  {activeProducts}개
                </h3>
              </div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
                <p className="text-sm text-slate-400 mb-1">품절 / 마감</p>
                <h3 className="text-3xl font-bold text-slate-400 dark:text-slate-500">
                  {soldOutProducts}개
                </h3>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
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
                    <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700">
                      <th className="p-4 font-medium">상품 정보</th>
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
                            <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-700 overflow-hidden border border-slate-200 dark:border-slate-600 shrink-0">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  className="w-full h-full object-cover"
                                  alt=""
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-500">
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
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                              product.status === "active"
                                ? "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-100 dark:border-green-800"
                                : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600"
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

        {/* --- 상품 등록 탭 --- */}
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
                    <input
                      type="number"
                      className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition text-slate-900 dark:text-white"
                      placeholder="1"
                      value={form.slot_number}
                      onChange={(e) =>
                        setForm({ ...form, slot_number: e.target.value })
                      }
                      required
                    />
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

                <div className="flex gap-4">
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
                  <div className="w-1/2">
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
