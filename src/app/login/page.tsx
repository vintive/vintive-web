"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Lock, Store, User, Phone } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    let formatted = raw;
    if (raw.length < 4) formatted = raw;
    else if (raw.length < 8) formatted = `${raw.slice(0, 3)}-${raw.slice(3)}`;
    else
      formatted = `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`;
    if (formatted.length <= 13) setPhone(formatted);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { shop_name: shopName, owner_name: ownerName, phone: phone },
          },
        });
        if (error) throw error;
        alert("가입 신청 완료! 로그인해 주세요.");
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.replace("/admin");
      }
    } catch (err: any) {
      alert(`오류: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // ✅ 소셜 로그인 핸들러 (타입 오류 수정 완료)
  const handleSocialLogin = async (provider: "google" | "kakao") => {
    // 1. 카카오일 때만 scope를 설정하고, 아닐 땐 undefined(없음)으로 설정
    const queryParams =
      provider === "kakao"
        ? { scope: "profile_nickname,profile_image" }
        : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: provider,
      options: {
        redirectTo: "https://vintive-adminweb.vercel.app/admin",
        queryParams: queryParams,
      },
    });

    if (error) alert("소셜 로그인 오류: " + error.message);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[40px] shadow-xl p-10 border border-slate-200">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black text-blue-600 mb-2 tracking-tighter">
            Vintive.
          </h1>
          <p className="text-slate-900 font-bold">
            {isSignUp ? "입점 신청" : "마스터 로그인"}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <div className="space-y-4 animate-in fade-in">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  상호명
                </label>
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900"
                  placeholder="성함"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  required
                />
                <input
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900"
                  placeholder="연락처"
                  value={phone}
                  onChange={handlePhoneChange}
                  required
                />
              </div>
            </div>
          )}
          <div>
            <label className="text-xs font-bold text-slate-500 block mb-1">
              이메일
            </label>
            <input
              type="email"
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 block mb-1">
              비밀번호
            </label>
            <input
              type="password"
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black shadow-lg hover:bg-black transition-all mt-4"
          >
            {loading ? (
              <Loader2 className="animate-spin mx-auto" />
            ) : isSignUp ? (
              "신청하기"
            ) : (
              "로그인"
            )}
          </button>
        </form>

        {/* ✅ 소셜 로그인 버튼 추가 */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-px bg-slate-200 flex-1"></div>
            <span className="text-xs font-bold text-slate-400">또는</span>
            <div className="h-px bg-slate-200 flex-1"></div>
          </div>
          <button
            onClick={() => handleSocialLogin("google")}
            className="w-full py-4 border-2 border-slate-100 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
          >
            구글 계정으로 계속하기
          </button>
          <button
            onClick={() => handleSocialLogin("kakao")}
            className="w-full py-4 bg-[#FEE500] rounded-2xl font-bold text-[#391B1B] hover:bg-[#FDD800] transition-all flex items-center justify-center gap-2"
          >
            카카오톡으로 시작하기
          </button>
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm font-bold text-slate-500 hover:text-blue-600 underline"
          >
            {isSignUp ? "로그인하기" : "회원가입"}
          </button>
        </div>
      </div>
    </div>
  );
}
