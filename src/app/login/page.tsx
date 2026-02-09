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
        alert("회원가입 완료! 로그인을 진행해 주세요.");
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        // 🚀 로그인 성공 시 replace를 사용하여 뒤로가기 방지
        router.replace("/admin");
      }
    } catch (err: any) {
      alert(`오류: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#1e293b] rounded-[40px] shadow-2xl p-10 border border-slate-700 animate-in zoom-in-95 duration-500">
        <div className="text-center mb-10 text-white">
          <h1 className="text-4xl font-black text-blue-500 mb-2 tracking-tighter">
            Vintive.
          </h1>
          <p className="text-slate-400 font-bold">
            {isSignUp ? "무료 입점 신청" : "마스터 계정 로그인"}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-5">
          {isSignUp && (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 mb-1 px-1 uppercase">
                  Shop Name
                </label>
                <input
                  type="text"
                  className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl text-white font-bold outline-none focus:border-blue-500"
                  placeholder="가게 이름"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl text-white font-bold"
                  placeholder="성함"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  required
                />
                <input
                  type="tel"
                  className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl text-white font-bold"
                  placeholder="010-..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>
          )}
          <div>
            <label className="block text-[10px] font-black text-slate-500 mb-1 px-1 uppercase">
              Email
            </label>
            <input
              type="email"
              className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl text-white font-bold outline-none focus:border-blue-500"
              placeholder="admin@vintive.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-500 mb-1 px-1 uppercase">
              Password
            </label>
            {/* 🛠️ underline 속성 제거 완료 */}
            <input
              type="password"
              className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl text-white font-bold outline-none focus:border-blue-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-3xl font-black shadow-xl transition-all flex items-center justify-center gap-2 mt-4 text-lg"
          >
            {loading ? (
              <Loader2 className="animate-spin" />
            ) : isSignUp ? (
              "신청하기"
            ) : (
              "로그인"
            )}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-slate-700 pt-6">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm font-bold text-slate-400 hover:text-white transition-colors underline underline-offset-8"
          >
            {isSignUp
              ? "계정이 이미 있으신가요? 로그인"
              : "아직 계정이 없으신가요? 입점 신청"}
          </button>
        </div>
      </div>
    </div>
  );
}
