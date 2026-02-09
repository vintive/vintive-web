"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Lock, Store, Phone, User, Globe } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");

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
        alert("가입 완료! 로그인을 진행해주세요.");
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push("/admin");
      }
    } catch (error: any) {
      alert(`오류: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "kakao") => {
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/admin` },
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-200">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-600 mb-2">Vintive.</h1>
          <p className="text-slate-900 font-black">
            {isSignUp ? "입점 신청하기" : "사장님 로그인"}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div>
                <label className="block text-sm font-black text-slate-900 mb-1">
                  상호명
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full p-3 pl-10 border-2 border-slate-100 rounded-xl text-slate-900 font-bold"
                    placeholder="가게 이름"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    required
                  />
                  <Store
                    className="absolute left-3 top-3.5 text-slate-400"
                    size={18}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-black text-slate-900 mb-1">
                    대표자명
                  </label>
                  <input
                    type="text"
                    className="w-full p-3 border-2 border-slate-100 rounded-xl text-slate-900 font-bold"
                    placeholder="성함"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-black text-slate-900 mb-1">
                    연락처
                  </label>
                  <input
                    type="tel"
                    className="w-full p-3 border-2 border-slate-100 rounded-xl text-slate-900 font-bold"
                    placeholder="010-..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-black text-slate-900 mb-1">
              이메일
            </label>
            <div className="relative">
              <input
                type="email"
                className="w-full p-3 pl-10 border-2 border-slate-100 rounded-xl text-slate-900 font-bold"
                placeholder="example@vintive.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Mail
                className="absolute left-3 top-3.5 text-slate-400"
                size={18}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-black text-slate-900 mb-1">
              비밀번호
            </label>
            <div className="relative">
              <input
                type="password"
                className="w-full p-3 pl-10 border-2 border-slate-100 rounded-xl text-slate-900 font-bold"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Lock
                className="absolute left-3 top-3.5 text-slate-400"
                size={18}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-black shadow-lg hover:bg-black transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="animate-spin" />
            ) : isSignUp ? (
              "무료 입점 신청"
            ) : (
              "로그인"
            )}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200"></span>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-500 font-bold">
              간편 로그인
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => handleSocialLogin("google")}
            className="flex items-center justify-center gap-2 p-3 border-2 border-slate-100 rounded-xl hover:bg-slate-50 font-black text-slate-900"
          >
            <Globe size={18} /> Google
          </button>
          <button
            onClick={() => handleSocialLogin("kakao")}
            className="flex items-center justify-center gap-2 p-3 border-2 border-slate-100 rounded-xl hover:bg-yellow-50 font-black text-slate-900"
          >
            Kakao
          </button>
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm font-black text-slate-900 hover:text-blue-600 underline"
          >
            {isSignUp
              ? "계정이 이미 있습니다"
              : "아직 계정이 없으신가요? 입점 신청"}
          </button>
        </div>
      </div>
    </div>
  );
}
