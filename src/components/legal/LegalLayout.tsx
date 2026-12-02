import Link from "next/link";

export const SERVICE_NAME = "빈티브(Vintive)";
export const OPERATOR = "이현우 (개인 개발자)";
export const EFFECTIVE_DATE = "2026-12-02";

const DEFAULT_CONTACT_EMAIL = "vintive.official@gmail.com";

/** 공개 문의 이메일. 바꾸려면 NEXT_PUBLIC_CONTACT_EMAIL 환경변수로 덮어쓴다. */
export function contactEmail() {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL || DEFAULT_CONTACT_EMAIL;
}

export function ContactLine() {
  const email = contactEmail();
  return (
    <a className="text-blue-600 underline" href={`mailto:${email}`}>
      {email}
    </a>
  );
}

export function LegalNav() {
  return (
    <nav className="flex flex-wrap gap-4 text-sm font-bold text-slate-500">
      <Link href="/privacy" className="hover:text-blue-600">
        개인정보처리방침
      </Link>
      <Link href="/terms" className="hover:text-blue-600">
        이용약관
      </Link>
      <Link href="/data-deletion" className="hover:text-blue-600">
        데이터 삭제 안내
      </Link>
    </nav>
  );
}

export default function LegalLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4">
      <article className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-10 space-y-6 text-slate-700 leading-relaxed">
        <div className="space-y-3">
          <Link href="/" className="text-2xl font-black text-blue-600">
            Vintive.
          </Link>
          <LegalNav />
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">
          운영자: {OPERATOR} · 시행일: {EFFECTIVE_DATE}
        </p>
        {children}
        <hr className="border-slate-200" />
        <p className="text-sm text-slate-500">
          문의: <ContactLine />
        </p>
      </article>
    </main>
  );
}
