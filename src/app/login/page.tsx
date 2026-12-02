"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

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

  // ✅ 소셜 로그인 핸들러 (구글 + 카카오 완벽 지원)
  const handleSocialLogin = async (provider: "google" | "kakao") => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: provider,
      options: {
        // 현재 접속한 도메인으로 리다이렉트 (localhost면 localhost, Vercel이면 Vercel)
        redirectTo: `${window.location.origin}/admin`,
        // ⚠️ 중요: 이제 비즈 앱이니까 이메일을 당당하게 요구합니다! (queryParams 삭제)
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

        {/* ✅ 소셜 로그인 버튼 (구글 & 카카오) */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-px bg-slate-200 flex-1"></div>
            <span className="text-xs font-bold text-slate-400">또는</span>
            <div className="h-px bg-slate-200 flex-1"></div>
          </div>

          <button
            onClick={() => handleSocialLogin("google")}
            className="w-full py-4 border-2 border-slate-100 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-2 relative"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.04-3.71 1.04-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            구글 계정으로 시작하기
          </button>

          <button
            onClick={() => handleSocialLogin("kakao")}
            className="w-full py-4 bg-[#FEE500] rounded-2xl font-bold text-[#391B1B] hover:bg-[#FDD800] transition-all flex items-center justify-center gap-2 relative"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3C6.48 3 2 6.48 2 10.77c0 2.8 1.94 5.28 4.93 6.65-.22.83-.8 3.02-.92 3.48-.14.55.2.54.42.39.17-.11 2.67-1.81 3.75-2.54.59.09 1.21.14 1.83.14 5.52 0 10-3.48 10-7.77S17.52 3 12 3z" />
            </svg>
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

        <div className="mt-6 flex justify-center gap-4 text-xs text-slate-400">
          <a href="/privacy" className="hover:text-blue-600">
            개인정보처리방침
          </a>
          <a href="/terms" className="hover:text-blue-600">
            이용약관
          </a>
          <a href="/data-deletion" className="hover:text-blue-600">
            데이터 삭제 안내
          </a>
        </div>
      </div>
    </div>
  );
}
