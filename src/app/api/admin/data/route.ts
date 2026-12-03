import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const supabase = createAdminClient();

    // 1. 모든 orders 및 order_items 조회
    const { data: rawOrders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        *
      `)
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Admin orders fetch error:", ordersError);
      return NextResponse.json({ error: ordersError.message }, { status: 500 });
    }

    // order_items 별도 조회 (PostgREST 컬럼명 한글 파서 에러 방지)
    const { data: rawOrderItems, error: itemsError } = await supabase
      .from("order_items")
      .select("*");

    if (itemsError) {
      console.error("Admin order_items fetch error:", itemsError);
    }

    const itemsByOrderId: Record<string, any[]> = {};
    (rawOrderItems || []).forEach((item: any) => {
      if (!itemsByOrderId[item.order_id]) {
        itemsByOrderId[item.order_id] = [];
      }
      itemsByOrderId[item.order_id].push(item);
    });

    const orders = (rawOrders || []).map((o: any) => ({
      ...o,
      order_items: itemsByOrderId[o.id] || [],
    }));

    // 2. 전체 courses 테이블 조회 (정원 및 교과목 기본 정보)
    const { data: allCourses, error: coursesError } = await supabase
      .from("courses")
      .select("순번, 교과목명, 담당교수, 이수구분, 이수영역, 학점, 수강가격, 단가, 정원, 강의실, 시간표(시간)");

    if (coursesError) {
      console.error("Admin courses fetch error:", coursesError);
    }

    const courseInfoById: Record<number, any> = {};
    (allCourses || []).forEach((c: any) => {
      courseInfoById[Number(c.순번)] = c;
    });

    // 3. 가입 유저 목록 (auth.users) 이메일/이름 매핑 조회
    const { data: usersData, error: usersError } = await supabase.auth.admin.listUsers();
    const userMap: Record<string, { email?: string; name?: string }> = {};

    if (!usersError && usersData?.users) {
      usersData.users.forEach((u) => {
        userMap[u.id] = {
          email: u.email,
          name:
            u.user_metadata?.full_name ||
            u.user_metadata?.name ||
            u.email?.split("@")[0] ||
            "학생",
        };
      });
    }

    // orders에 유저 정보 첨부
    const enrichedOrders = (orders || []).map((order) => {
      const u = userMap[order.user_id];
      return {
        ...order,
        user_email: u?.email || "알 수 없음",
        user_name: u?.name || "학생",
      };
    });

    // 4. KPI 계산
    const totalOrdersCount = enrichedOrders.length;

    // 결제완료(completed 또는 paid) 기준
    const completedOrders = enrichedOrders.filter(
      (o) => o.status === "completed" || o.status === "paid"
    );

    const totalRevenue = completedOrders.reduce(
      (sum, o) => sum + (Number(o.total_price) || 0),
      0
    );

    const totalCredits = completedOrders.reduce(
      (sum, o) => sum + (Number(o.total_credits) || 0),
      0
    );

    const uniqueStudents = new Set(
      enrichedOrders.map((o) => o.user_id).filter(Boolean)
    ).size;

    // 5. 교과목별 신청 현황 집계 (결제완료된 order_items를 course_id 기준으로 그룹화)
    // - 신청 인원 수(completedCount), 총 결제 금액(revenue), 정원 대비 신청률(rate)
    const courseStatsMap: Record<
      string,
      {
        courseId: number;
        courseName: string;
        professor: string;
        category: string;
        area: string;
        credits: number;
        price: number;
        capacity: number;
        completedCount: number;
        totalCount: number;
        revenue: number;
        rate: number;
      }
    > = {};

    // 5-1. 결제 완료된 주문의 order_items 집계
    enrichedOrders.forEach((o) => {
      const isCompleted = o.status === "completed" || o.status === "paid";
      (o.order_items || []).forEach((item: any) => {
        const cId = Number(item.course_id);
        const originalCourse = courseInfoById[cId];

        const key = cId > 0 ? String(cId) : `${item.교과목명}_${item.담당교수 || "담당교수미정"}`;

        if (!courseStatsMap[key]) {
          const capacity = Number(originalCourse?.정원) || 40; // 기본 정원 40명
          courseStatsMap[key] = {
            courseId: cId,
            courseName: originalCourse?.교과목명 || item.교과목명 || "교과목",
            professor: originalCourse?.담당교수 || item.담당교수 || "-",
            category: originalCourse?.이수구분 || item.이수구분 || "-",
            area: originalCourse?.이수영역 || item.이수영역 || "-",
            credits: Number(originalCourse?.학점 || item.학점) || 0,
            price: Number(originalCourse?.수강가격 || item.수강가격) || 0,
            capacity: capacity > 0 ? capacity : 40,
            completedCount: 0,
            totalCount: 0,
            revenue: 0,
            rate: 0,
          };
        }

        courseStatsMap[key].totalCount += 1;
        if (isCompleted) {
          courseStatsMap[key].completedCount += 1;
          courseStatsMap[key].revenue += Number(item.수강가격 || courseStatsMap[key].price) || 0;
        }
      });
    });

    // 5-2. 신청률 계산
    Object.values(courseStatsMap).forEach((stat) => {
      stat.rate = stat.capacity > 0 ? Math.round((stat.completedCount / stat.capacity) * 100) : 0;
    });

    const courseStats = Object.values(courseStatsMap);

    return NextResponse.json({
      orders: enrichedOrders,
      kpi: {
        totalOrdersCount,
        totalRevenue,
        totalCredits,
        uniqueStudents,
      },
      courseStats,
    });
  } catch (error: any) {
    console.error("Admin API error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
