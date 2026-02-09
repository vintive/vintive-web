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
        alert("회원가입 신청이 완료되었습니다!");
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push("/admin");
      }
    } catch (err: any) {
      alert(`오류: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[32px] shadow-2xl p-10 border border-slate-200">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black text-blue-600 mb-2 tracking-tighter">
            Vintive.
          </h1>
          <p className="text-slate-900 font-bold">
            {isSignUp ? "SaaS 입점 신청" : "마스터 계정 로그인"}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-5">
          {isSignUp && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div>
                <label className="block text-xs font-black text-slate-900 mb-1">
                  상호명
                </label>
                <input
                  type="text"
                  className="w-full p-4 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold focus:border-blue-500 outline-none transition"
                  placeholder="빈티브 빈티지"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-900 mb-1">
                    대표자명
                  </label>
                  <input
                    type="text"
                    className="w-full p-4 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold focus:border-blue-500 outline-none"
                    placeholder="홍길동"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-900 mb-1">
                    연락처
                  </label>
                  <input
                    type="tel"
                    className="w-full p-4 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold focus:border-blue-500 outline-none"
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
            <label className="block text-xs font-black text-slate-900 mb-1">
              이메일
            </label>
            <input
              type="email"
              className="w-full p-4 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold focus:border-blue-500 outline-none"
              placeholder="admin@vintive.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-black text-slate-900 mb-1">
              비밀번호
            </label>
            <input
              type="password"
              className="w-full p-4 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold focus:border-blue-500 outline-none"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black shadow-xl hover:bg-black transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="animate-spin" />
            ) : isSignUp ? (
              "지금 입점 신청하기"
            ) : (
              "로그인"
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm font-bold text-slate-900 hover:text-blue-600 underline underline-offset-4"
          >
            {isSignUp
              ? "이미 계정이 있으신가요? 로그인"
              : "아직 계정이 없으신가요? 회원가입"}
          </button>
        </div>
      </div>
    </div>
  );
}
