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

  // 🛠️ 전화번호 자동 하이픈 로직 (강화됨)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    let formatted = raw;
    if (raw.length < 4) formatted = raw;
    else if (raw.length < 8) formatted = `${raw.slice(0, 3)}-${raw.slice(3)}`;
    else
      formatted = `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 11)}`;

    // 최대 13자리 제한 (010-1234-5678)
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
                {/* 🛠️ 하이픈 적용된 핸들러 연결 */}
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
