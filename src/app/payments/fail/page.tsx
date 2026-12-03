import Link from "next/link";
import { AlertCircle, RotateCcw, ArrowLeft, ShieldAlert } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import UniversityHeaderBanner from "@/components/UniversityHeaderBanner";
import OrderHistoryButton from "@/components/OrderHistoryButton";
import CartButton from "@/components/CartButton";
import LoginButton from "@/components/LoginButton";

interface PageProps {
  searchParams: Promise<{
    code?: string;
    message?: string;
  }>;
}

export default async function PaymentFailPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const code = params.code || "PAYMENT_FAILED";
  const message = params.message || "결제 승인 중 오류가 발생하여 수강신청이 완료되지 않았습니다.";

  return (
    <div className="flex min-h-screen bg-[#f4f5f7] text-zinc-900">
      <Sidebar />

      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between mb-8">
          <UniversityHeaderBanner />
          <div className="flex items-center gap-2">
            <OrderHistoryButton />
            <CartButton />
            <LoginButton />
          </div>
        </div>

        {/* 결제 실패 안내 카드 (블랙/화이트 기반 모던 스타일) */}
        <div className="max-w-md mx-auto my-12 bg-white rounded-3xl p-8 border border-zinc-200/90 shadow-sm text-center space-y-6 animate-in zoom-in-95 duration-200">
          {/* 아이콘 */}
          <div className="w-16 h-16 rounded-2xl bg-zinc-900 text-amber-500 mx-auto flex items-center justify-center shadow-xs">
            <AlertCircle className="w-8 h-8 text-amber-400" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200/60 text-[11px] font-bold">
              <ShieldAlert className="w-3 h-3" />
              <span>결제 승인 실패</span>
            </div>
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight">
              결제를 완료하지 못했습니다
            </h2>
            <p className="text-xs text-zinc-500 leading-relaxed break-keep max-w-sm mx-auto">
              {message}
            </p>
          </div>

          {/* 에러 코드 정보 박스 */}
          <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 text-left space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-zinc-500 font-medium">에러 코드</span>
              <span className="font-mono font-bold text-zinc-800 bg-zinc-200/70 px-2 py-0.5 rounded-md text-[11px]">
                {code}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-200/60">
              * 장바구니에 담긴 교과목은 유지되며, 다시 결제를 시도하실 수 있습니다.
            </p>
          </div>

          {/* 하단 액션 버튼 */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5 justify-center">
            <Link
              href="/cart"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-white text-xs font-bold transition-all shadow-sm active:scale-[0.99] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>다시 시도하기</span>
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold border border-zinc-200 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-zinc-400" />
              <span>메인으로 돌아가기</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
