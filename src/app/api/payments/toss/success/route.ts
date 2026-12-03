import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * 토스페이먼츠 인증 완료 후 리다이렉트되어 최종 결제 승인을 처리하는 엔드포인트
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const paymentKey = searchParams.get("paymentKey");
  const orderId = searchParams.get("orderId");
  const amountStr = searchParams.get("amount");

  const origin = request.nextUrl.origin;

  // 1. 필수 파라미터 검증
  if (!paymentKey || !orderId || !amountStr) {
    const errorMsg = "결제 승인에 필요한 필수 정보(paymentKey, orderId, amount)가 누락되었습니다.";
    return NextResponse.redirect(
      `${origin}/payments/fail?message=${encodeURIComponent(errorMsg)}`
    );
  }

  const amount = Number(amountStr);
  const supabase = createAdminClient();

  try {
    // 2. Supabase에서 orderId로 pending 상태의 주문 조회
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, user_id, total_price, status")
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      const errorMsg = "해당 주문을 찾을 수 없습니다.";
      return NextResponse.redirect(
        `${origin}/payments/fail?message=${encodeURIComponent(errorMsg)}`
      );
    }

    // 이미 완료된 주문인 경우 중복 승인 방지
    if (order.status === "completed") {
      return NextResponse.redirect(`${origin}/orders?success=true`);
    }

    // pending 상태가 아닌 경우
    if (order.status !== "pending") {
      const errorMsg = `결제 대기 중인 주문이 아닙니다. (현재 상태: ${order.status})`;
      return NextResponse.redirect(
        `${origin}/payments/fail?message=${encodeURIComponent(errorMsg)}`
      );
    }

    // 3. 금액 위변조 검증
    if (Number(order.total_price) !== amount) {
      const errorMsg = `결제 금액이 위변조되었습니다. (주문금액: ${order.total_price}원, 요청금액: ${amount}원)`;
      // 주문 상태를 failed로 업데이트
      await supabase
        .from("orders")
        .update({ status: "failed" })
        .eq("id", orderId);

      return NextResponse.redirect(
        `${origin}/payments/fail?message=${encodeURIComponent(errorMsg)}`
      );
    }

    // 4. 토스페이먼츠 최종 승인 API 호출
    const secretKey = process.env.TOSS_SECRET_KEY || "test_gsk_docs_OaPz8L5KdmQXkzRz3y47BMw6";
    const basicAuth = Buffer.from(`${secretKey}:`).toString("base64");

    const tossResponse = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount,
      }),
    });

    const tossData = await tossResponse.json();

    if (!tossResponse.ok) {
      console.error("Toss Payments confirm failed:", tossData);
      const errorMsg = tossData.message || "토스페이먼츠 결제 승인에 실패했습니다.";

      // 주문 상태를 failed로 업데이트
      await supabase
        .from("orders")
        .update({ status: "failed" })
        .eq("id", orderId);

      return NextResponse.redirect(
        `${origin}/payments/fail?code=${encodeURIComponent(
          tossData.code || "PAYMENT_FAILED"
        )}&message=${encodeURIComponent(errorMsg)}`
      );
    }

    // 5. 성공 시 후속 데이터베이스 트랜잭션/업데이트
    const approvedAt = tossData.approvedAt || new Date().toISOString();
    const paymentMethod = tossData.method || "카드";

    // (1) orders 테이블 업데이트
    const { error: updateOrderError } = await supabase
      .from("orders")
      .update({
        status: "completed",
        payment_key: paymentKey,
        payment_method: paymentMethod,
        approved_at: approvedAt,
      })
      .eq("id", orderId);

    if (updateOrderError) {
      console.error("Failed to update order status to completed:", updateOrderError);
    }

    // (2) 해당 사용자의 cart_items 테이블에서 장바구니 품목 전체 삭제
    if (order.user_id) {
      const { error: deleteCartError } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", order.user_id);

      if (deleteCartError) {
        console.error("Failed to clear cart items:", deleteCartError);
      }
    }

    // (3) 성공 후 /orders?success=true 로 리다이렉트
    return NextResponse.redirect(`${origin}/orders?success=true`);
  } catch (err: any) {
    console.error("Unexpected error in payment confirm route:", err);
    const errorMsg = err.message || "결제 승인 처리 중 서버 오류가 발생했습니다.";

    // orders 상태를 failed로 시도
    await supabase
      .from("orders")
      .update({ status: "failed" })
      .eq("id", orderId);

    return NextResponse.redirect(
      `${origin}/payments/fail?message=${encodeURIComponent(errorMsg)}`
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
