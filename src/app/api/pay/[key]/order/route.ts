import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const str = (v: unknown, max: number) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max
    ? v.trim()
    : null;

/**
 * POST /api/pay/<payment_key>/order
 * 구매자 배송 정보로 주문 생성. 가격·상품명은 서버가 슬롯에서 읽어 넣는다(클라이언트 값 신뢰 안 함).
 * 슬롯을 먼저 sold_out으로 선점(조건부 update)해 동시 주문이 중복 생성되지 않게 한다.
 */
export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ key: string }> },
) {
  const { key } = await ctx.params;
  if (!UUID_RE.test(key)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const buyerName = str(body?.buyerName, 50);
  const buyerPhone = str(body?.buyerPhone, 20);
  const address = str(body?.address, 200);
  const detailAddress = str(body?.detailAddress, 200);
  if (!buyerName || !buyerPhone || !address || !detailAddress) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data: product } = await supabase
    .from("product_slots")
    .select("id, name, price, owner_id, status")
    .eq("payment_key", key)
    .maybeSingle();
  if (!product) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { data: claimed } = await supabase
    .from("product_slots")
    .update({ status: "sold_out" })
    .eq("id", product.id)
    .neq("status", "sold_out")
    .select("id");
  if (!claimed?.length) {
    return NextResponse.json({ error: "sold_out" }, { status: 409 });
  }

  const { error } = await supabase.from("orders").insert({
    product_id: product.id,
    owner_id: product.owner_id,
    buyer_name: buyerName,
    buyer_phone: buyerPhone,
    address,
    detail_address: detailAddress,
    total_price: product.price,
    product_name: product.name,
  });
  if (error) {
    // 주문 저장 실패 시 선점한 슬롯을 원래 상태로 되돌린다.
    await supabase
      .from("product_slots")
      .update({ status: product.status })
      .eq("id", product.id);
    console.error("[pay/order] insert 실패", error.message);
    return NextResponse.json({ error: "order_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
