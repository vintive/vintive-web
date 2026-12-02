"use client";

import { useState, useEffect, useRef } from "react";
import LiveWatchSection from "./LiveWatchSection";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PackagePlus,
  Truck,
  Settings,
  LogOut,
  Download,
  ChevronDown,
  Image as ImageIcon,
  Loader2,
  Menu,
  X,
  CheckSquare,
  Square,
  Send,
  Trash2,
  Upload,
  FileSpreadsheet,
  Power, // 봇 전원 아이콘 추가
  Link2,
  CheckCircle,
  Copy,
} from "lucide-react";
import * as XLSX from "xlsx";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  // 메인 메뉴 탭
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "register" | "orders" | "settings"
  >("dashboard");

  // 🟢 대시보드 내부 탭
  const [dashboardTab, setDashboardTab] = useState<
    "all" | "active" | "paid" | "shipped"
  >("all");

  const [courierType, setCourierType] = useState<
    "CJ" | "POST" | "ROSEN" | "LOTTE" | "HANJIN" | "GENERAL"
  >("CJ");

  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ✅ 체크박스 상태
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);

  // 엑셀 업로드용 Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 🔥 [NEW] 봇 토글 로딩 상태
  const [isTogglingBot, setIsTogglingBot] = useState(false);

  // 인스타그램 연동
  const [linkTokenLoading, setLinkTokenLoading] = useState(false);
  const [linkCommand, setLinkCommand] = useState<string | null>(null);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [linkApiUrl, setLinkApiUrl] = useState<string | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);

  // 상품 등록 폼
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

  // OAuth 콜백 결과 (?ig_oauth=ok|error)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const status = params.get("ig_oauth");
    if (!status) return;
    if (status === "ok") {
      alert("인스타그램 공식 API 연동이 완료되었습니다.");
      setActiveTab("settings");
      checkUser();
    } else {
      const msg = params.get("msg") || "연동 실패";
      alert(`인스타그램 연동 실패: ${decodeURIComponent(msg)}`);
      setActiveTab("settings");
    }
    window.history.replaceState({}, "", "/admin");
  }, []);

  // 연동 진행 중일 때 profile 폴링 (확장 프로그램 성공 시 자동 갱신)
  useEffect(() => {
    if (!linkToken || !user?.id) return;
    const refetchProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (data?.instagram_session?.cookies?.length) {
        setProfile(data);
        setLinkToken(null);
        setLinkCommand(null);
        setLinkApiUrl(null);
      }
    };
    const id = setInterval(refetchProfile, 4000);
    return () => clearInterval(id);
  }, [linkToken, user?.id]);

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

  // 🔥 [NEW] 봇 켜기/끄기 함수 (안전하게 분리함)
  // 인스타그램 연동 토큰 발급
  const handleRequestInstagramLink = async () => {
    if (!user || linkTokenLoading) return;
    setLinkTokenLoading(true);
    setLinkCommand(null);
    setLinkToken(null);
    setLinkApiUrl(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        alert("로그인 세션이 없습니다. 다시 로그인해주세요.");
        return;
      }
      const res = await fetch("/api/instagram/link-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: session.access_token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "토큰 발급 실패");
      setLinkCommand(data.command);
      setLinkToken(data.token);
      setLinkApiUrl(data.apiUrl);
    } catch (e: any) {
      alert(e.message || "연동 준비 실패");
    } finally {
      setLinkTokenLoading(false);
    }
  };

  const handleInstagramOAuthLink = async () => {
    if (!user || oauthLoading) return;
    setOauthLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        alert("로그인 세션이 없습니다. 다시 로그인해주세요.");
        return;
      }
      const res = await fetch("/api/instagram/oauth/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: session.access_token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "OAuth 시작 실패");
      window.location.href = data.authorizeUrl;
    } catch (e: any) {
      alert(e.message || "공식 API 연동 시작 실패");
      setOauthLoading(false);
    }
  };

  const copyLinkCommand = async () => {
    if (!linkCommand) return;
    try {
      await navigator.clipboard.writeText(linkCommand);
      alert("명령어가 복사되었습니다!");
    } catch {
      alert("복사 실패");
    }
  };

  const handleToggleBot = async () => {
    if (!profile || isTogglingBot) return;

    // 현재 상태의 반대로 설정 (RUNNING <-> STOPPED)
    const nextStatus = profile.bot_status === "RUNNING" ? "STOPPED" : "RUNNING";
    setIsTogglingBot(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ bot_status: nextStatus })
        .eq("id", user.id);

      if (error) throw error;

      // 화면 즉시 업데이트
      setProfile({ ...profile, bot_status: nextStatus });
    } catch (e: any) {
      console.error(e);
      alert("봇 상태 변경 실패: " + e.message);
    } finally {
      setIsTogglingBot(false);
    }
  };

  // 스마트 엑셀 업로드 기능
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        if (data.length < 2) return alert("데이터가 없는 엑셀 파일입니다.");

        const headers = data[0].map((h: any) => String(h).trim());

        const trackingIndex = headers.findIndex((h) =>
          [
            "운송장번호",
            "송장번호",
            "등기번호",
            "Tracking No",
            "운송장",
          ].includes(h),
        );
        const nameIndex = headers.findIndex((h) =>
          ["받는분", "수령인", "수취인", "고객명"].includes(h),
        );
        const phoneIndex = headers.findIndex((h) =>
          ["전화번호", "연락처", "수령인전화번호"].includes(h),
        );
        const productIndex = headers.findIndex((h) =>
          ["품목", "상품명", "물품명"].includes(h),
        );

        if (trackingIndex === -1) {
          return alert(
            "엑셀 파일에 '운송장번호' 열을 찾을 수 없습니다.\n(헤더에 '운송장번호' 또는 '송장번호'가 포함되어야 합니다)",
          );
        }

        let successCount = 0;
        setLoading(true);

        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          const trackingNo = row[trackingIndex];
          const buyerName = nameIndex !== -1 ? row[nameIndex] : null;
          const buyerPhone = phoneIndex !== -1 ? row[phoneIndex] : null;
          const productName = productIndex !== -1 ? row[productIndex] : null;

          if (!trackingNo) continue;

          let matchedOrder = null;

          if (buyerName && buyerPhone) {
            matchedOrder = orders.find(
              (o) =>
                o.buyer_name === buyerName &&
                o.buyer_phone
                  .replace(/-/g, "")
                  .includes(String(buyerPhone).replace(/-/g, "").slice(-4)),
            );
          } else if (productName) {
            matchedOrder = orders.find((o) => o.product_name === productName);
          }

          if (matchedOrder) {
            const { error } = await supabase
              .from("orders")
              .update({
                status: "shipped",
                tracking_number: String(trackingNo),
                carrier: courierType === "GENERAL" ? "택배" : courierType,
              })
              .eq("id", matchedOrder.id);

            if (!error) successCount++;
          }
        }

        alert(`✅ 총 ${successCount}건의 주문을 '발송 완료' 처리했습니다!`);
        fetchData(user.id);
      } catch (error: any) {
        console.error(error);
        alert("엑셀 처리 중 오류가 발생했습니다: " + error.message);
      } finally {
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDeleteProducts = async () => {
    if (selectedProductIds.length === 0)
      return alert("삭제할 상품을 선택해주세요.");

    if (
      !confirm(
        `⚠️ 정말 삭제하시겠습니까?\n\n선택한 상품과 관련된 [주문 내역], [낙찰 기록], [후보 내역]이 모두 영구적으로 삭제됩니다.\n(되돌릴 수 없습니다!)`,
      )
    )
      return;

    setLoading(true);
    try {
      const { error: err1 } = await supabase
        .from("candidates")
        .delete()
        .in("slot_id", selectedProductIds);
      if (err1) throw err1;

      const { error: err2 } = await supabase
        .from("winning_bids")
        .delete()
        .in("slot_id", selectedProductIds);
      if (err2) throw err2;

      const { error: err3 } = await supabase
        .from("orders")
        .delete()
        .in("product_id", selectedProductIds);
      if (err3) throw err3;

      const { error: err4 } = await supabase
        .from("product_slots")
        .delete()
        .in("id", selectedProductIds);
      if (err4) throw err4;

      alert("✅ 깔끔하게 삭제되었습니다.");
      setSelectedProductIds([]);
      fetchData(user.id);
    } catch (e: any) {
      alert("삭제 실패: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleShipment = async () => {
    if (selectedOrderIds.length === 0)
      return alert("발송 처리할 주문을 선택해주세요.");
    if (
      !confirm(
        `선택한 ${selectedOrderIds.length}건을 '발송 완료' 처리하시겠습니까?`,
      )
    )
      return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status: "shipped" })
        .in("id", selectedOrderIds);
      if (error) throw error;
      alert("✅ 발송 처리 완료!");
      setSelectedOrderIds([]);
      fetchData(user.id);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async (product: any) => {
    if (product.status === "sold_out")
      return alert("이미 판매가 완료된 상품입니다.");
    if (!confirm(`'${product.name}'의 결제 링크를 복사하시겠습니까?`)) return;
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
    setIsMobileMenuOpen(false);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
      if (Number(sizeInMB) > 10)
        return alert(
          `❌ 파일이 너무 큽니다 (${sizeInMB}MB).\n10MB 이하만 가능합니다.`,
        );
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
      const payload = {
        name: form.name,
        size: form.size,
        price: Number(form.price),
        stock_qty: Number(form.stock_qty),
        description: form.description,
        image_url: imageUrl,
      };
      if (isEditing) {
        const { error } = await supabase
          .from("product_slots")
          .update(payload)
          .eq("id", form.id);
        if (error) throw error;
        alert("상품 수정 완료!");
        setIsEditing(false);
      } else {
        const { error } = await supabase.from("product_slots").insert({
          owner_id: user.id,
          slot_number: Number(form.slot_number),
          status: "active",
          ...payload,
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
      alert(e.message);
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
    const targets = orders.filter((o) => selectedOrderIds.includes(o.id));
    if (targets.length === 0)
      return alert("다운로드할 주문을 1개 이상 체크해주세요!");
    let data = [];
    if (courierType === "CJ") {
      data = targets.map((o) => ({
        받는분: o.buyer_name,
        전화번호: o.buyer_phone,
        주소: `${o.address} ${o.detail_address}`,
        운송장번호: "",
        품목: o.product_name,
        수량: 1,
      }));
    } else {
      data = targets.map((o) => ({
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
    const date = new Date();
    const fileName = `주문내역_${String(date.getFullYear()).slice(2)}${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  const toggleAllOrders = () => {
    if (selectedOrderIds.length === orders.length) setSelectedOrderIds([]);
    else setSelectedOrderIds(orders.map((o) => o.id));
  };
  const toggleOrder = (id: number) => {
    if (selectedOrderIds.includes(id))
      setSelectedOrderIds((prev) => prev.filter((i) => i !== id));
    else setSelectedOrderIds((prev) => [...prev, id]);
  };

  const filteredProducts = products.filter((p) => {
    const order = orders.find((o) => o.product_id === p.id);
    const orderStatus = order?.status || "paid";
    if (dashboardTab === "all") return true;
    if (dashboardTab === "active") return p.status === "active";
    if (dashboardTab === "paid")
      return p.status === "sold_out" && orderStatus !== "shipped";
    if (dashboardTab === "shipped")
      return p.status === "sold_out" && orderStatus === "shipped";
    return true;
  });

  const toggleAllProducts = () => {
    if (selectedProductIds.length === filteredProducts.length)
      setSelectedProductIds([]);
    else setSelectedProductIds(filteredProducts.map((p) => p.id));
  };
  const toggleProduct = (id: number) => {
    if (selectedProductIds.includes(id))
      setSelectedProductIds((prev) => prev.filter((i) => i !== id));
    else setSelectedProductIds((prev) => [...prev, id]);
  };

  const counts = {
    all: products.length,
    active: products.filter((p) => p.status === "active").length,
    paid: products.filter((p) => {
      const o = orders.find((od) => od.product_id === p.id);
      return p.status === "sold_out" && o?.status !== "shipped";
    }).length,
    shipped: products.filter((p) => {
      const o = orders.find((od) => od.product_id === p.id);
      return p.status === "sold_out" && o?.status === "shipped";
    }).length,
  };

  if (loading || !profile)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin text-blue-600" />
      </div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* 모바일 헤더 */}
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
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* 사이드바 */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white border-r border-slate-200 flex flex-col shadow-sm z-50 transition-transform duration-300 w-64 p-6 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static md:flex`}
      >
        <div className="mb-10 hidden md:block">
          <h1 className="text-2xl font-black text-blue-600 tracking-tighter">
            Vintive.
          </h1>
        </div>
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
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all active:scale-95 ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white shadow-md"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <tab.icon size={20} /> {tab.label}
            </button>
          ))}
        </nav>

        {/* 🔥 [수정됨] 봇 상태 및 컨트롤 영역 */}
        <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              Bot Status
            </span>
            <span
              className={`w-2 h-2 rounded-full transition-colors ${
                profile.bot_status === "RUNNING"
                  ? "bg-green-500 animate-pulse"
                  : "bg-slate-300"
              }`}
            ></span>
          </div>

          <button
            onClick={handleToggleBot}
            disabled={isTogglingBot}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black shadow-sm transition-all active:scale-95 ${
              profile.bot_status === "RUNNING"
                ? "bg-white text-red-500 border border-red-100 hover:bg-red-50"
                : "bg-slate-900 text-white hover:bg-black"
            }`}
          >
            {isTogglingBot ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Power size={14} />
            )}
            {isTogglingBot
              ? "처리중..."
              : profile.bot_status === "RUNNING"
                ? "봇 끄기"
                : "봇 켜기"}
          </button>

          <button
            onClick={() => {
              if (confirm("로그아웃 하시겠습니까?")) {
                supabase.auth.signOut();
                router.replace("/login");
              }
            }}
            className="flex items-center justify-center gap-2 w-full text-[11px] font-bold text-slate-400 hover:text-slate-600 py-2 mt-1"
          >
            <LogOut size={14} /> 로그아웃
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-10 overflow-y-auto mt-16 md:mt-0 w-full">
        {/* 대시보드 */}
        {activeTab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-6">
              <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                {profile.shop_name}
              </h2>
              <p className="text-slate-500 font-bold">
                @{profile.instagram_id}
              </p>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide w-full md:w-auto">
                {[
                  { id: "all", label: "전체 보기", count: counts.all },
                  { id: "active", label: "판매 중", count: counts.active },
                  { id: "paid", label: "배송 준비", count: counts.paid },
                  { id: "shipped", label: "발송 완료", count: counts.shipped },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setDashboardTab(tab.id as any);
                      setSelectedProductIds([]);
                    }}
                    className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${
                      dashboardTab === tab.id
                        ? "bg-slate-900 text-white shadow-md"
                        : "bg-white border border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}{" "}
                    <span className="ml-1 opacity-80">{tab.count}</span>
                  </button>
                ))}
              </div>

              {selectedProductIds.length > 0 && (
                <button
                  onClick={handleDeleteProducts}
                  className="flex items-center gap-2 px-5 py-2.5 bg-red-100 text-red-600 rounded-full font-bold text-sm hover:bg-red-200 transition-all animate-in fade-in slide-in-from-right-4"
                >
                  <Trash2 size={16} /> 선택 삭제 ({selectedProductIds.length})
                </button>
              )}
            </div>

            {/* 테이블 렌더링 */}
            <div className="hidden md:block bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-6 w-12 text-center">
                      <div
                        onClick={toggleAllProducts}
                        className="cursor-pointer flex justify-center"
                      >
                        {filteredProducts.length > 0 &&
                        selectedProductIds.length ===
                          filteredProducts.length ? (
                          <CheckSquare size={20} className="text-blue-600" />
                        ) : (
                          <Square size={20} className="text-slate-300" />
                        )}
                      </div>
                    </th>
                    <th className="p-6 w-20 text-center">번호</th>
                    <th className="p-6">상품</th>
                    <th className="p-6">사이즈</th>
                    <th className="p-6">가격</th>
                    <th className="p-6">상태</th>
                    <th className="p-6 text-right">제어</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => (
                    <tr
                      key={p.id}
                      className={`transition-colors ${
                        selectedProductIds.includes(p.id)
                          ? "bg-blue-50/50"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="p-6 text-center">
                        <div
                          onClick={() => toggleProduct(p.id)}
                          className="cursor-pointer flex justify-center"
                        >
                          {selectedProductIds.includes(p.id) ? (
                            <CheckSquare size={20} className="text-blue-600" />
                          ) : (
                            <Square size={20} className="text-slate-300" />
                          )}
                        </div>
                      </td>
                      <td className="p-6 text-center font-black text-slate-400 text-lg">
                        {p.slot_number}
                      </td>
                      <td className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-full h-full p-3 text-slate-300" />
                          )}
                        </div>
                        <span className="font-bold text-slate-900">
                          {p.name}
                        </span>
                      </td>
                      <td className="p-6 text-slate-500 font-medium">
                        {p.size || "-"}
                      </td>
                      <td className="p-6 text-blue-600 font-black">
                        {p.price.toLocaleString()}원
                      </td>
                      <td className="p-6">
                        {p.status === "active" && (
                          <span className="px-2 py-1 rounded text-[10px] font-bold bg-green-100 text-green-700">
                            판매중
                          </span>
                        )}
                        {p.status === "sold_out" &&
                          (() => {
                            const order = orders.find(
                              (o) => o.product_id === p.id,
                            );
                            const isShipped = order?.status === "shipped";
                            return isShipped ? (
                              <span className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 text-slate-500">
                                발송완료
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700">
                                배송준비
                              </span>
                            );
                          })()}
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
                          className={`px-4 py-2 rounded-xl text-xs font-bold active:scale-95 transition-all ${
                            p.status === "sold_out"
                              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                              : "bg-slate-900 text-white hover:bg-black"
                          }`}
                        >
                          {p.status === "sold_out" ? "판매완료" : "결제링크"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-4 md:hidden">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => toggleProduct(p.id)}
                  className={`p-4 rounded-2xl border shadow-sm flex items-start gap-4 cursor-pointer transition-colors ${
                    selectedProductIds.includes(p.id)
                      ? "bg-blue-50 border-blue-200"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div className="pt-2">
                    {selectedProductIds.includes(p.id) ? (
                      <CheckSquare size={24} className="text-blue-600" />
                    ) : (
                      <Square size={24} className="text-slate-300" />
                    )}
                  </div>

                  <div className="flex flex-col items-center justify-center pt-2">
                    <span className="text-xl font-black text-slate-300">
                      {p.slot_number}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex gap-4 mb-3">
                      <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-full h-full p-3 text-slate-300" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-lg">
                          {p.name}
                        </h3>
                        <p className="text-blue-600 font-black">
                          {p.price.toLocaleString()}원
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      {p.status === "active" && (
                        <span className="px-2 py-1 rounded text-[10px] font-bold bg-green-100 text-green-700">
                          판매중
                        </span>
                      )}
                      {p.status === "sold_out" &&
                        (() => {
                          const order = orders.find(
                            (o) => o.product_id === p.id,
                          );
                          const isShipped = order?.status === "shipped";
                          return isShipped ? (
                            <span className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 text-slate-500">
                              발송완료
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700">
                              배송준비
                            </span>
                          );
                        })()}
                      <div
                        className="flex gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleEditProduct(p)}
                          className="px-3 py-2 bg-slate-100 rounded-lg text-xs font-bold text-slate-600"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => copyLink(p)}
                          disabled={p.status === "sold_out"}
                          className={`px-3 py-2 rounded-lg text-xs font-bold text-white ${
                            p.status === "sold_out"
                              ? "bg-slate-300"
                              : "bg-slate-900"
                          }`}
                        >
                          {p.status === "sold_out" ? "완료" : "링크"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 상품 등록 폼 */}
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

        {/* 주문 관리 */}
        {activeTab === "orders" && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
              <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                주문 관리
              </h2>
              <div className="flex gap-2 w-full md:w-auto items-center">
                {/* 🔽 택배사 선택 */}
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

                {/* 엑셀 업로드 버튼 */}
                <label className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md cursor-pointer transition-colors">
                  <Upload size={18} />
                  <span className="hidden md:inline">송장 업로드</span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleExcelUpload}
                    accept=".xlsx, .xls"
                    className="hidden"
                  />
                </label>

                {/* 엑셀 다운로드 */}
                <button
                  onClick={downloadExcel}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold shadow-md"
                >
                  <FileSpreadsheet size={18} />
                  <span className="hidden md:inline">다운로드</span>
                </button>
              </div>
            </div>

            {/* 주문 목록 테이블 */}
            <div className="hidden md:block bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-6 w-12 text-center">
                      <div
                        onClick={toggleAllOrders}
                        className="cursor-pointer flex justify-center"
                      >
                        {orders.length > 0 &&
                        selectedOrderIds.length === orders.length ? (
                          <CheckSquare size={20} className="text-blue-600" />
                        ) : (
                          <Square size={20} className="text-slate-300" />
                        )}
                      </div>
                    </th>
                    <th className="p-6">상태</th>
                    <th className="p-6">일시</th>
                    <th className="p-6">상품</th>
                    <th className="p-6">구매자</th>
                    <th className="p-6">금액</th>
                    <th className="p-6">운송장</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr
                      key={o.id}
                      className={
                        selectedOrderIds.includes(o.id) ? "bg-blue-50/50" : ""
                      }
                    >
                      <td className="p-6 text-center">
                        <div
                          onClick={() => toggleOrder(o.id)}
                          className="cursor-pointer flex justify-center"
                        >
                          {selectedOrderIds.includes(o.id) ? (
                            <CheckSquare size={20} className="text-blue-600" />
                          ) : (
                            <Square size={20} className="text-slate-300" />
                          )}
                        </div>
                      </td>
                      <td className="p-6">
                        {o.status === "shipped" ? (
                          <span className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 text-slate-500">
                            발송완료
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700">
                            배송준비
                          </span>
                        )}
                      </td>
                      <td className="p-6 text-xs text-slate-400">
                        {new Date(o.created_at).toLocaleDateString()}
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
                      <td className="p-6 text-xs font-bold text-slate-500">
                        {o.tracking_number || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-4 md:hidden">
              {orders.map((o) => (
                <div
                  key={o.id}
                  onClick={() => toggleOrder(o.id)}
                  className={`p-5 rounded-2xl border shadow-sm transition-colors cursor-pointer flex items-start gap-4 ${
                    selectedOrderIds.includes(o.id)
                      ? "bg-blue-50 border-blue-200"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div className="mt-1">
                    {selectedOrderIds.includes(o.id) ? (
                      <CheckSquare size={24} className="text-blue-600" />
                    ) : (
                      <Square size={24} className="text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between mb-2">
                      <span className="text-xs text-slate-400">
                        {new Date(o.created_at).toLocaleDateString()}
                      </span>
                      {o.status === "shipped" ? (
                        <span className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 text-slate-500">
                          발송완료
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700">
                          배송준비
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-lg mb-1">
                      {o.product_name}
                    </div>
                    <div className="text-sm text-slate-600">
                      {o.buyer_name} ({o.buyer_phone})
                    </div>
                    {o.tracking_number && (
                      <div className="mt-1 text-xs text-blue-600 font-bold">
                        🚛 {o.tracking_number}
                      </div>
                    )}
                    <div className="font-black text-slate-900 mt-2 text-right">
                      {(o.total_price || 0).toLocaleString()}원
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 가게 설정 */}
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
                  placeholder="연동 시 자동 입력됩니다"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  * 연동 시 자동으로 채워집니다. 수동 입력도 가능합니다.
                </p>
              </div>

              {/* 인스타그램 연동 섹션 */}
              <div className="p-5 rounded-2xl border-2 border-slate-200 bg-slate-50/50 space-y-4">
                <div className="flex items-center gap-2">
                  <Link2 className="text-pink-500" size={20} />
                  <h3 className="font-black text-slate-900">인스타그램 연동</h3>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border-2 border-amber-200">
                  <p className="text-sm font-bold text-amber-800">
                    ⚠️ 인스타그램에 먼저 로그인해 주세요!
                  </p>
                  <p className="text-xs text-amber-700 mt-1">
                    instagram.com에서 로그인한 뒤, 아래 버튼을 눌러 연동하세요.
                  </p>
                  <p className="text-xs text-amber-600 mt-2">
                    다른 계정으로 연동 시: 해당 계정으로 로그인한 뒤,{" "}
                    <strong>인스타그램 탭을 열어두고</strong> 연동하세요. (또는 연동 후 인스타그램 ID 수동 입력)
                  </p>
                </div>

                <p className="text-sm text-slate-600">
                  봇이 본인 인스타그램 계정으로 채팅을 수집하고 DM을 보냅니다.
                </p>
                {profile.instagram_access_token ||
                profile.instagram_session?.cookies?.length > 0 ? (
                  <div className="flex flex-col gap-1 text-green-600 font-bold">
                    <div className="flex items-center gap-2">
                      <CheckCircle size={18} />
                      연동됨
                      {profile.instagram_id && (
                        <span className="text-slate-500 font-medium">
                          (@{profile.instagram_id})
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      {profile.instagram_link_method === "oauth" ||
                      profile.instagram_access_token
                        ? "방식: 공식 API (OAuth)"
                        : "방식: 쿠키(확장 프로그램)"}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600 font-bold">
                    미연동
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={handleInstagramOAuthLink}
                    disabled={oauthLoading}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-pink-500 to-purple-600 rounded-xl text-white font-bold hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    {oauthLoading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Link2 size={18} />
                    )}
                    {oauthLoading ? "이동 중..." : "공식 API로 연동"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestInstagramLink}
                    disabled={linkTokenLoading}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-white border-2 border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 transition-all disabled:opacity-50"
                  >
                    {linkTokenLoading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Link2 size={18} />
                    )}
                    {linkTokenLoading ? "준비 중..." : "확장으로 연동 (폴백)"}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  권장: Professional(비즈니스/크리에이터) 계정으로 「공식 API로
                  연동」. Meta 앱 설정 전에는 확장 폴백을 사용하세요.
                </p>
                {linkToken && linkApiUrl && (
                  <div
                    id="vintive-ig-token"
                    data-token={linkToken}
                    data-api-url={linkApiUrl}
                    aria-hidden="true"
                    className="hidden"
                  />
                )}
                {linkCommand && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-bottom-2">
                    <p className="text-sm font-bold text-green-600">
                      👆 위 툴바의 <strong>Vintive 아이콘</strong>을 클릭하세요!
                    </p>
                    <details className="text-xs text-slate-500">
                      <summary className="cursor-pointer hover:text-slate-700">
                        터미널 사용 (고급)
                      </summary>
                      <div className="mt-2 space-y-1">
                        <div className="flex gap-2">
                          <code className="flex-1 p-3 bg-slate-900 text-green-400 rounded-lg text-[10px] overflow-x-auto font-mono">
                            {linkCommand}
                          </code>
                          <button
                            type="button"
                            onClick={copyLinkCommand}
                            className="p-2 bg-slate-200 hover:bg-slate-300 rounded-lg shrink-0"
                          >
                            <Copy size={14} />
                          </button>
                        </div>
                      </div>
                    </details>
                  </div>
                )}
              </div>

              <LiveWatchSection
                profile={profile}
                setProfile={setProfile}
                userId={user.id}
              />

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
