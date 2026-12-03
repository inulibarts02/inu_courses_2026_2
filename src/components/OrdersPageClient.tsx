"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import CourseSearchBar from "@/components/CourseSearchBar";
import LoginButton from "@/components/LoginButton";
import CartButton from "@/components/CartButton";
import OrderHistoryButton from "@/components/OrderHistoryButton";
import AdminHeaderButton from "@/components/AdminHeaderButton";
import UniversityHeaderBanner from "@/components/UniversityHeaderBanner";
import OrderDetailModal, { OrderWithItems } from "@/components/OrderDetailModal";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";
import {
  ArrowLeft,
  ReceiptText,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Eye,
} from "lucide-react";

interface OrdersPageClientProps {
  initialOrders: OrderWithItems[];
}

export default function OrdersPageClient({ initialOrders }: OrdersPageClientProps) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [filterStatus, setFilterStatus] = useState<"all" | "completed" | "cancelled" | "failed">("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);

  const pageSize = 10;
  const supabase = createClient();
  const { refreshOrders, refreshCart } = useCart();
  const searchParams = useSearchParams();
  const router = useRouter();

  // /orders?success=true 로 접근했을 때 완료 토스트 알림 및 장바구니/주문상태 동기화
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast.success("수강신청 결제가 정상 완료되었습니다!", {
        description: "신청 완료된 교과목 목록을 확인하세요.",
        duration: 5000,
      });
      refreshOrders();
      refreshCart();

      // 쿼리 파라미터 정리
      router.replace("/orders");
    }
  }, [searchParams, router, refreshOrders, refreshCart]);

  // 주문 취소 처리 함수
  const handleCancelOrder = async (orderId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.rpc("cancel_order", {
        p_order_id: orderId,
      });

      if (error) {
        toast.error(`주문 취소 실패: ${error.message}`);
        return false;
      }

      // 상태 업데이트: orders 목록 및 selectedOrder 실시간 갱신
      const nowIso = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: "cancelled", cancelled_at: nowIso }
            : o
        )
      );

      setSelectedOrder((prev) =>
        prev && prev.id === orderId
          ? { ...prev, status: "cancelled", cancelled_at: nowIso }
          : prev
      );

      // CartContext의 신청 완료 과목 목록 즉시 갱신
      await refreshOrders();

      toast.success("주문이 취소되었습니다.");
      return true;
    } catch (err: any) {
      toast.error(`주문 취소 중 오류 발생: ${err.message || "오류"}`);
      return false;
    }
  };

  // 요약 메트릭 계산 (completed 또는 paid 집계)
  const summary = useMemo(() => {
    let totalPaidCredits = 0;
    let totalPaidPrice = 0;

    orders.forEach((o) => {
      if (o.status === "paid" || o.status === "completed") {
        totalPaidCredits += o.total_credits || 0;
        totalPaidPrice += Number(o.total_price) || 0;
      }
    });

    return {
      totalOrdersCount: orders.length,
      totalPaidCredits,
      totalPaidPrice,
    };
  }, [orders]);

  // 필터링 적용
  const filteredOrders = useMemo(() => {
    if (filterStatus === "all") return orders;
    if (filterStatus === "completed") {
      return orders.filter((o) => o.status === "completed" || o.status === "paid");
    }
    return orders.filter((o) => o.status === filterStatus);
  }, [orders, filterStatus]);

  // 페이지네이션 슬라이스
  const totalCount = filteredOrders.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // 필터 변경 시 페이지 1로 리셋
  const handleFilterChange = (status: "all" | "completed" | "cancelled" | "failed") => {
    setFilterStatus(status);
    setCurrentPage(1);
  };

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  // 상세 모달 열기
  const handleOpenDetail = (order: OrderWithItems) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  // 페이지 번호 리스트 계산
  const getPageNumbers = () => {
    const delta = 2;
    const range: number[] = [];
    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }
    if (currentPage - delta > 2) range.unshift(-1);
    if (currentPage + delta < totalPages - 1) range.push(-2);
    range.unshift(1);
    if (totalPages > 1) range.push(totalPages);
    return range;
  };

  // 날짜 포맷 함수
  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const hour = String(d.getHours()).padStart(2, "0");
      const minute = String(d.getMinutes()).padStart(2, "0");
      return `${year}.${month}.${day} ${hour}:${minute}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f4f5f7] text-zinc-900">
      {/* 좌측 사이드바 */}
      <Sidebar />

      {/* 우측 메인 영역 */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        {/* 상단 주문내역 / 장바구니 / 로그인 바 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <UniversityHeaderBanner />
          <div className="flex items-center justify-end gap-2">
            <AdminHeaderButton />
            <OrderHistoryButton />
            <CartButton />
            <LoginButton />
          </div>
        </div>

        {/* 상단 검색 영역 */}
        <CourseSearchBar />

        {/* 상단 페이지 헤더 */}
        <div className="mb-6 pb-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900 bg-white border border-zinc-200 px-2.5 py-1 rounded-lg transition-colors shadow-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>← 메인으로</span>
              </Link>
              <span className="text-xs text-zinc-400">/</span>
              <span className="text-xs font-semibold text-zinc-900">
                수강신청 주문내역
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
                <ReceiptText className="w-6 h-6 text-zinc-900" />
                <span>주문내역</span>
              </h1>
              {/* 총 N건 검정 pill 배지 */}
              <span className="px-2.5 py-1 rounded-full bg-zinc-900 text-white text-xs font-bold font-mono shadow-xs">
                총 {orders.length}건
              </span>
            </div>
          </div>

          {/* 필터 탭 (전체 / 결제완료 / 취소 / 실패) */}
          <div className="inline-flex p-1 bg-zinc-200/80 rounded-xl border border-zinc-200 shadow-2xs self-start sm:self-center">
            <button
              type="button"
              onClick={() => handleFilterChange("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "all"
                  ? "bg-white text-zinc-900 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              전체
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("completed")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "completed"
                  ? "bg-white text-amber-600 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              결제완료
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("cancelled")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "cancelled"
                  ? "bg-white text-zinc-900 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("failed")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "failed"
                  ? "bg-white text-red-600 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              실패
            </button>
          </div>
        </div>

        {/* 요약 카드 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-500 font-medium block mb-1">
                누적 주문 건수
              </span>
              <span className="text-2xl font-bold font-mono text-zinc-900 tracking-tight">
                {summary.totalOrdersCount}
                <span className="text-sm font-normal text-zinc-500 ml-1">건</span>
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-700">
              <ReceiptText className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-500 font-medium block mb-1">
                수강신청 완료 학점
              </span>
              <span className="text-2xl font-bold font-mono text-zinc-900 tracking-tight">
                {summary.totalPaidCredits}
                <span className="text-sm font-normal text-zinc-500 ml-1">학점</span>
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-500 font-medium block mb-1">
                누적 결제금액
              </span>
              <span className="text-2xl font-bold font-mono text-zinc-900 tracking-tight">
                {summary.totalPaidPrice.toLocaleString()}
                <span className="text-sm font-normal text-zinc-500 ml-1">원</span>
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-amber-400">
              <span className="font-bold text-sm">₩</span>
            </div>
          </div>
        </div>

        {/* 주문 목록 영역 */}
        {orders.length === 0 ? (
          // 주문이 전혀 없는 경우 (Mascot.jpg + 안내)
          <div className="bg-white rounded-3xl border border-zinc-200 p-12 text-center max-w-lg mx-auto shadow-xs my-8">
            <div className="relative w-36 h-36 mx-auto mb-4 select-none">
              <Image
                src="/Mascot.jpg"
                alt="INU 마스코트"
                width={144}
                height={144}
                className="object-contain drop-shadow-xs mx-auto"
                priority
              />
            </div>
            <h3 className="text-lg font-bold text-zinc-800 tracking-tight mb-1.5">
              아직 주문내역이 없습니다
            </h3>
            <p className="text-xs text-zinc-400 mb-6 max-w-xs mx-auto">
              원하는 과목을 장바구니에 담고 수강신청을 완료하시면 주문내역에서 확인하실 수 있습니다.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold transition-all shadow-sm"
            >
              교과목 둘러보기
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          // 필터에 맞는 주문이 없는 경우
          <div className="bg-white rounded-2xl border border-zinc-200 p-10 text-center my-6">
            <p className="text-sm text-zinc-500">
              해당 상태의 주문 내역이 없습니다.
            </p>
          </div>
        ) : (
          // 주문 카드 리스트
          <div className="space-y-4">
            {paginatedOrders.map((order) => {
              const isCompleted =
                order.status === "completed" || order.status === "paid";
              const isCancelled = order.status === "cancelled";
              const isFailed = order.status === "failed";
              const isPending = order.status === "pending";

              const items = order.order_items || [];
              const firstItemTitle = items[0]?.교과목명 || "교과목";
              const otherCount = items.length - 1;
              const displayCourseTitle =
                order.order_name ||
                (otherCount > 0
                  ? `${firstItemTitle} 외 ${otherCount}과목`
                  : firstItemTitle);

              return (
                <div
                  key={order.id}
                  className="p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-xs hover:border-zinc-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* 카드 좌측 정보 */}
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md">
                        {order.order_no}
                      </span>
                      <span className="text-xs text-zinc-400 font-mono">
                        {formatDateTime(order.approved_at || order.created_at)}
                      </span>
                      {/* 상태 배지: 결제완료=오렌지, 취소=회색, 실패=빨강, 대기=파랑 */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          isCompleted
                            ? "bg-amber-100 text-amber-800 border border-amber-200/60"
                            : isFailed
                            ? "bg-red-100 text-red-700 border border-red-200"
                            : isPending
                            ? "bg-blue-100 text-blue-700 border border-blue-200"
                            : "bg-zinc-200 text-zinc-600 border border-zinc-300"
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-amber-600" />
                            <span>결제완료</span>
                          </>
                        ) : isFailed ? (
                          <>
                            <XCircle className="w-3 h-3 text-red-500" />
                            <span>결제실패</span>
                          </>
                        ) : isPending ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                            <span>결제대기</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 text-zinc-500" />
                            <span>취소됨</span>
                          </>
                        )}
                      </span>
                      {order.payment_method && (
                        <span className="text-[11px] font-semibold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                          {order.payment_method}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-zinc-900 tracking-tight line-clamp-1">
                      {displayCourseTitle}
                    </h3>

                    <div className="flex items-center gap-3 text-xs text-zinc-500">
                      <span>총 {order.total_count}과목</span>
                      <span className="text-zinc-300">·</span>
                      <span className="font-semibold text-zinc-700">
                        {order.total_credits}학점
                      </span>
                      <span className="text-zinc-300">·</span>
                      <span className="font-mono font-bold text-zinc-900">
                        {order.total_price.toLocaleString()}원
                      </span>
                    </div>
                  </div>

                  {/* 카드 우측 액션 */}
                  <div className="flex items-center justify-end border-t md:border-t-0 pt-3 md:pt-0 border-zinc-100 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-bold border border-zinc-200 shadow-2xs hover:border-zinc-300 transition-all cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-zinc-500" />
                      <span>상세보기</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {/* 페이지네이션 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-1 pt-6 pb-4">
                {/* 이전 페이지 버튼 */}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1 transition-all ${
                    currentPage === 1
                      ? "pointer-events-none opacity-40 bg-zinc-100 border-zinc-200 text-zinc-400"
                      : "bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-700 shadow-xs cursor-pointer"
                  }`}
                  aria-disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">이전</span>
                </button>

                {/* 페이지 번호 목록 */}
                <div className="flex items-center gap-1 mx-2">
                  {getPageNumbers().map((num, idx) => {
                    if (num < 0) {
                      return (
                        <span
                          key={`dots-${idx}`}
                          className="px-2 text-zinc-400 text-xs select-none"
                        >
                          ...
                        </span>
                      );
                    }

                    const isActive = num === currentPage;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setCurrentPage(num)}
                        className={`min-w-[36px] h-9 flex items-center justify-center rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? "bg-zinc-900 text-white shadow-sm"
                            : "bg-white text-zinc-700 hover:bg-zinc-100 border border-zinc-200 shadow-xs"
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>

                {/* 다음 페이지 버튼 */}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1 transition-all ${
                    currentPage === totalPages
                      ? "pointer-events-none opacity-40 bg-zinc-100 border-zinc-200 text-zinc-400"
                      : "bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-700 shadow-xs cursor-pointer"
                  }`}
                  aria-disabled={currentPage === totalPages}
                >
                  <span className="hidden sm:inline">다음</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 주문 상세 모달 */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onCancelOrder={handleCancelOrder}
      />
    </div>
  );
}
