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
  const [courierType, setCourierType] = useState<
    "CJ" | "POST" | "ROSEN" | "LOTTE" | "HANJIN" | "GENERAL"
  >("CJ");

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

  const downloadExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(orders);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "주문내역");
    XLSX.writeFile(
      workbook,
      `주문내역_${new Date().toLocaleDateString()}.xlsx`,
    );
  };

  if (loading || !profile)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="w-64 bg-white border-r border-slate-200 fixed h-full p-6 flex flex-col shadow-sm">
        <h1 className="text-2xl font-black text-blue-600 mb-10 tracking-tighter">
          Vintive.
        </h1>
        <nav className="flex-1 space-y-2 font-bold text-slate-900">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "dashboard" ? "bg-blue-600 text-white" : "hover:bg-slate-100"}`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "orders" ? "bg-blue-600 text-white" : "hover:bg-slate-100"}`}
          >
            <Truck size={20} /> 주문 관리
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "register" ? "bg-blue-600 text-white" : "hover:bg-slate-100"}`}
          >
            <PackagePlus size={20} /> 상품 등록
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl ${activeTab === "settings" ? "bg-blue-600 text-white" : "hover:bg-slate-100"}`}
          >
            <Settings size={20} /> 가게 설정
          </button>
        </nav>
        <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
          <div
            className={`mb-2 py-1 px-3 rounded-full inline-block text-[10px] font-black ${profile.bot_status === "RUNNING" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
          >
            {profile.bot_status}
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
            className="w-full py-2 bg-slate-900 text-white rounded-lg font-black text-xs"
          >
            {profile.bot_status === "RUNNING" ? "봇 정지" : "봇 시작"}
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 p-10">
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
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden text-slate-900 font-bold">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr className="text-xs font-black uppercase">
                    <th className="p-5">상품</th>
                    <th className="p-5">가격</th>
                    <th className="p-5">상태</th>
                    <th className="p-5 text-right">제어</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-b hover:bg-slate-50">
                      <td className="p-5 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span>
                          No.{p.slot_number} {p.name}
                        </span>
                      </td>
                      <td className="p-5 font-black text-blue-600">
                        {p.price.toLocaleString()}원
                      </td>
                      <td className="p-5">
                        <span
                          className={`px-2 py-1 rounded-md text-[10px] font-black ${p.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="p-5 text-right">
                        <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black">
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

        {activeTab === "register" && (
          <div className="max-w-2xl mx-auto bg-white p-10 rounded-[40px] shadow-xl border border-slate-100 animate-in zoom-in-95">
            <h2 className="text-2xl font-black text-slate-900 mb-8">
              상품 등록
            </h2>
            <form
              onSubmit={handleSubmit}
              className="space-y-6 text-slate-900 font-bold"
            >
              <div className="flex gap-4">
                <div className="w-1/4">
                  <label className="block text-xs font-black mb-2">번호</label>
                  <input
                    className="w-full p-4 bg-slate-50 rounded-2xl border-none font-black text-slate-400"
                    value={form.slot_number}
                    readOnly
                  />
                </div>
                <div className="w-3/4">
                  <label className="block text-xs font-black mb-2">
                    상품명
                  </label>
                  <input
                    className="w-full p-4 border-2 border-slate-50 rounded-2xl focus:border-blue-500 outline-none"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="block text-xs font-black mb-2">
                    사이즈
                  </label>
                  <input
                    className="w-full p-4 border-2 border-slate-50 rounded-2xl"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-xs font-black mb-2">가격</label>
                  <input
                    type="number"
                    className="w-full p-4 border-2 border-slate-50 rounded-2xl font-black"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-black mb-2">이미지</label>
                <label className="flex flex-col items-center justify-center w-full h-48 border-4 border-dashed border-slate-100 rounded-[30px] cursor-pointer hover:bg-slate-50">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      className="h-full w-full object-cover rounded-[26px]"
                    />
                  ) : (
                    <ImageIcon className="text-slate-300" size={40} />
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
                className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black shadow-lg hover:bg-blue-700 transition"
              >
                {uploading ? "저장 중..." : "등록 완료"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
