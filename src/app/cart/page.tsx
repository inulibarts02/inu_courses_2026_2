import { redirect } from "next/navigation";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import CourseSearchBar from "@/components/CourseSearchBar";
import LoginButton from "@/components/LoginButton";
import CartButton from "@/components/CartButton";
import OrderHistoryButton from "@/components/OrderHistoryButton";
import UniversityHeaderBanner from "@/components/UniversityHeaderBanner";
import CartPageContent from "@/components/CartPageContent";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, ShoppingCart } from "lucide-react";

export default async function CartPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  // 로그인하지 않은 상태로 접근 시 메인 페이지('/')로 redirect
  if (!session) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen bg-[#f4f5f7] text-zinc-900">
      {/* 좌측 사이드바 */}
      <Sidebar />

      {/* 우측 메인 영역 */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        {/* 상단 주문내역 / 장바구니 / 로그인 바 */}
        <div className="flex items-center justify-between mb-4">
          <UniversityHeaderBanner />
          {/* 오른쪽 상단 주문내역 & 장바구니 & 로그인/프로필 */}
          <div className="flex items-center gap-2">
            <OrderHistoryButton />
            <CartButton />
            <LoginButton />
          </div>
        </div>

        {/* 상단 검색 영역 */}
        <CourseSearchBar />

        {/* 페이지 헤더 */}
        <div className="mb-6 pb-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900 bg-white border border-zinc-200 px-2.5 py-1 rounded-lg transition-colors shadow-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>메인으로</span>
              </Link>
              <span className="text-xs text-zinc-400">/</span>
              <span className="text-xs font-semibold text-zinc-900">
                수강신청 장바구니
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-zinc-900" />
              <span>장바구니 관리</span>
            </h1>
          </div>
        </div>

        {/* 장바구니 본문 콘텐츠 (과목 목록 + 결제 요약 + 결제창 호출 버튼) */}
        <CartPageContent />
      </main>
    </div>
  );
}
