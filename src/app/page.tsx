import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-white dark:bg-slate-900">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-blue-600">Vintive.</h1>
        <p className="text-slate-500 dark:text-slate-400 text-lg">
          빈티지 셀러를 위한 올인원 솔루션
        </p>
        <Link
          href="/admin"
          className="inline-block px-8 py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200 dark:shadow-none"
        >
          관리자 페이지로 이동 &rarr;
        </Link>
      </div>
    </main>
  );
}
