import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrdersPageClient from "@/components/OrdersPageClient";
import { OrderWithItems } from "@/components/OrderDetailModal";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const supabase = await createClient();

  // 세션 확인
  const {
    data: { session },
  } = await supabase.auth.getSession();

  // 비로그인 사용자는 메인 페이지('/')로 redirect
  if (!session) {
    redirect("/");
  }

  // orders와 order_items를 한 번에 조인해서 최신순으로 가져오기 (결제 관련 필드 포함)
  const { data, error } = await supabase
    .from("orders")
    .select(`
      id,
      order_no,
      order_name,
      user_id,
      total_count,
      total_credits,
      total_price,
      status,
      payment_key,
      payment_method,
      approved_at,
      created_at,
      cancelled_at,
      order_items (
        id,
        order_id,
        course_id,
        이수구분,
        이수영역,
        교과목명,
        담당교수,
        학점,
        시간표,
        수강가격
      )
    `)
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch orders:", error);
  }

  const orders: OrderWithItems[] = (data || []).map((order: any) => ({
    ...order,
    order_items: order.order_items || [],
  }));

  return <OrdersPageClient initialOrders={orders} />;
}
