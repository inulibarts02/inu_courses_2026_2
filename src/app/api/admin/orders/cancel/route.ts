import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "주문 ID(orderId)가 필요합니다." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 주문 조회
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("id, status, payment_key")
      .eq("id", orderId)
      .single();

    if (fetchError || !order) {
      return NextResponse.json(
        { success: false, error: "해당 주문을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 상태를 cancelled로 업데이트
    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "cancelled",
        cancelled_at: now,
      })
      .eq("id", orderId);

    if (updateError) {
      console.error("Order cancel update error:", updateError);
      return NextResponse.json(
        { success: false, error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "수강신청이 성공적으로 취소(환불 처리)되었습니다.",
    });
  } catch (error: any) {
    console.error("Admin order cancel error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
