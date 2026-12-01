import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/pay/<payment_key>
 * 결제 페이지용 상품·입금 계좌 정보. 비로그인 구매자가 쓰므로 필요한 컬럼만 돌려준다.
 */
export async function GET(
  _request: NextRequest,
  ctx: { params: Promise<{ key: string }> },
) {
  const { key } = await ctx.params;
  if (!UUID_RE.test(key)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const supabase = createAdminClient();
  const { data: product } = await supabase
    .from("product_slots")
    .select("id, name, price, size, image_url, status, owner_id")
    .eq("payment_key", key)
    .maybeSingle();
  if (!product) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("bank_name, bank_account, account_holder")
    .eq("id", product.owner_id)
    .maybeSingle();

  return NextResponse.json({ product, profile });
}
