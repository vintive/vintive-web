import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Supabase 연결 (환경변수 사용)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export async function GET(request: NextRequest) {
  // 1. URL에서 상품 번호(productId) 가져오기
  const searchParams = request.nextUrl.searchParams;
  const productId = searchParams.get("productId");

  // 상품 번호가 없으면 에러!
  if (!productId) {
    return NextResponse.json(
      { error: "상품 번호(productId)가 필요합니다." },
      { status: 400 },
    );
  }

  console.log(`🤖 봇이 타임어택을 요청했습니다! 상품번호: ${productId}`);

  // 2. DB에 현재 시간 기록 (타임어택 시작!)
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("product_slots")
    .update({ reserved_at: now })
    .eq("id", productId);

  if (error) {
    return NextResponse.json(
      { error: "DB 업데이트 실패: " + error.message },
      { status: 500 },
    );
  }

  // 3. 결제 링크 생성
  const link = `${request.nextUrl.origin}/pay/${productId}`;

  // 4. 봇에게 결과(링크) 알려주기
  return NextResponse.json({
    success: true,
    message: "타임어택이 시작되었습니다!",
    productId: productId,
    startTime: now,
    paymentLink: link, // 👈 봇이 이 링크를 가져가서 DM으로 쏘면 됩니다!
  });
}
