"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  Package,
  ShoppingBag,
  Trash2,
  Plus,
  RefreshCw,
  LogOut,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"products" | "orders">("products");
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [user, setUser] = useState<any>(null); // 현재 로그인한 사장님 정보

  // 🔥 [핵심] 1. 페이지 켜지자마자 "너 누구야?" 검사
  useEffect(() => {
    const checkSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          // 🚨 로그인 안 한 놈이다! -> 로그인 페이지로 쫓아냄
          // alert("로그인이 필요합니다."); // (원하면 주석 해제)
          router.replace("/login");
          return;
        }

        // ✅ 사장님 맞네! -> 데이터 불러오기 시작
        setUser(session.user);
        fetchData(session.user.id);
      } catch (e) {
        // 에러 나면 안전하게 로그인 페이지로
        router.replace("/login");
      }
    };
    checkSession();
  }, [router]);

  // 데이터 불러오기
  const fetchData = async (userId: string) => {
    setLoading(true);
    try {
      // 1. 상품 목록 불러오기 (owner_id가 내 것인 것만)
      // (만약 모든 상품을 보고 싶으면 .eq('owner_id', userId) 제거 가능)
      const { data: productsData, error: productsError } = await supabase
        .from("product_slots")
        .select("*")
        .order("slot_number", { ascending: true });

      if (productsError) throw productsError;
      setProducts(productsData || []);

      // 2. 주문 목록 불러오기
      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select(
          `
          *,
          product_slots (
            name,
            price,
            image_url
          )
        `,
        )
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;
      setOrders(ordersData || []);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      // alert("데이터를 불러오는 중 오류가 발생했습니다.");
    } finally {
      // 🔥 [중요] 성공하든 실패하든 로딩은 무조건 끈다! (무한 로딩 방지)
      setLoading(false);
    }
  };

  // 체크박스 선택 로직
  const toggleSelectProduct = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedProductIds.length === products.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(products.map((p) => p.id));
    }
  };

  // 상품 삭제 로직
  const handleDeleteProducts = async () => {
    if (selectedProductIds.length === 0)
      return alert("삭제할 상품을 선택해주세요.");

    if (
      !confirm(
        `⚠️ 정말 삭제하시겠습니까?\n\n선택한 상품(${selectedProductIds.length}개)과 관련된 모든 데이터(주문, 낙찰 등)가 영구 삭제됩니다.`,
      )
    )
      return;

    setLoading(true);
    try {
      // 연관 데이터 싹 지우기
      await supabase
        .from("candidates")
        .delete()
        .in("slot_id", selectedProductIds);
      await supabase
        .from("winning_bids")
        .delete()
        .in("slot_id", selectedProductIds);
      await supabase
        .from("orders")
        .delete()
        .in("product_id", selectedProductIds);
      await supabase
        .from("product_slots")
        .delete()
        .in("id", selectedProductIds);

      alert("✅ 삭제되었습니다.");
      setSelectedProductIds([]);
      // user가 있을 때만 재조회
      if (user) fetchData(user.id);
    } catch (e: any) {
      alert("삭제 실패: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // 로그아웃
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  // 로딩 화면
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
          <p className="text-slate-500 font-bold text-sm">
            데이터 불러오는 중...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* 사이드바 (데스크탑) */}
      <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col fixed h-full z-10">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            VINTIVE<span className="text-blue-600">.</span>
          </h1>
          <p className="text-xs text-slate-400 font-bold mt-1">
            Admin Dashboard
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab("products")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === "products" ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <Package size={20} /> 상품 관리
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === "orders" ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <ShoppingBag size={20} /> 주문 내역
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-3 text-red-500 font-bold hover:bg-red-50 rounded-xl transition-colors"
          >
            <LogOut size={20} /> 로그아웃
          </button>
        </div>
      </aside>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 md:ml-64 p-4 md:p-8">
        <header className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900">
            {activeTab === "products"
              ? "📦 상품 재고 관리"
              : "🚚 주문 및 배송 관리"}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => user && fetchData(user.id)}
              className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors"
            >
              <RefreshCw size={20} />
            </button>
            <button
              onClick={() => router.push("/admin/create")}
              className="md:hidden p-2 bg-slate-900 text-white rounded-lg"
            >
              <Plus size={20} />
            </button>
          </div>
        </header>

        {/* 1. 상품 관리 탭 */}
        {activeTab === "products" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={
                    selectedProductIds.length === products.length &&
                    products.length > 0
                  }
                  onChange={toggleSelectAll}
                  className="w-5 h-5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span className="font-bold text-slate-600">
                  {selectedProductIds.length}개 선택됨
                </span>
              </div>
              <div className="flex gap-2">
                {selectedProductIds.length > 0 && (
                  <button
                    onClick={handleDeleteProducts}
                    className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-colors"
                  >
                    <Trash2 size={18} /> 삭제
                  </button>
                )}
                <button
                  onClick={() => router.push("/admin/create")}
                  className="hidden md:flex items-center gap-2 px-6 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-black transition-all shadow-lg hover:shadow-xl"
                >
                  <Plus size={18} /> 상품 등록
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  className={`group bg-white rounded-2xl border transition-all hover:shadow-md cursor-pointer ${selectedProductIds.includes(product.id) ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200"}`}
                  onClick={() => toggleSelectProduct(product.id)}
                >
                  <div className="aspect-square bg-slate-100 relative overflow-hidden rounded-t-2xl">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        No Image
                      </div>
                    )}
                    <div className="absolute top-3 left-3">
                      <input
                        type="checkbox"
                        checked={selectedProductIds.includes(product.id)}
                        onChange={() => toggleSelectProduct(product.id)}
                        className="w-5 h-5 rounded border-white shadow-sm text-slate-900 focus:ring-offset-0 focus:ring-0 cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/60 to-transparent p-4">
                      <span className="text-white font-black text-xl">
                        {product.slot_number}번
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-slate-900 truncate pr-2">
                        {product.name}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-md text-xs font-bold ${product.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}
                      >
                        {product.status === "active" ? "판매중" : "품절"}
                      </span>
                    </div>
                    <p className="text-slate-500 text-sm font-medium mb-4">
                      {product.price.toLocaleString()}원
                    </p>
                    <div className="text-xs text-slate-400 font-medium">
                      재고: {product.stock_qty}개
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {products.length === 0 && (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                <p className="text-slate-400 font-bold">
                  등록된 상품이 없습니다.
                </p>
              </div>
            )}
          </div>
        )}

        {/* 2. 주문 내역 탭 */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">
                      주문 번호
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">
                      구매자
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">
                      상품
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">
                      금액
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase">
                      상태
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-slate-900">
                          {order.order_id}
                        </div>
                        <div className="text-xs text-slate-400">
                          {new Date(order.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-slate-900">
                          {order.buyer_name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {order.buyer_phone}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {order.product_slots?.image_url && (
                            <img
                              src={order.product_slots.image_url}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                            />
                          )}
                          <div className="text-sm font-bold text-slate-900">
                            {order.product_slots?.name || "삭제된 상품"}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-black text-blue-600">
                          {order.total_price.toLocaleString()}원
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            order.status === "paid"
                              ? "bg-green-100 text-green-700"
                              : order.status === "pending"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {order.status === "paid" ? "결제완료" : "대기중"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
