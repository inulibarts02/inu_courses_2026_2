"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Trash2,
  ShoppingCart,
  AlertTriangle,
  CheckCircle,
  Loader2,
  ArrowRight,
  ReceiptText,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { requestTossPayment } from "@/lib/tosspayments";
import { toast } from "sonner";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { user } = useAuth();
  const {
    cartItems,
    cartCount,
    totalCredits,
    orderedCredits,
    totalPrice,
    removeFromCart,
    clearCart,
    conflictingCourseIds,
    checkout,
    createPendingOrder,
  } = useCart();

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ESC 키 닫기 및 스크롤 방지
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClearAll = async () => {
    if (cartCount === 0) return;
    const confirmed = window.confirm(
      "장바구니에 담긴 모든 교과목을 삭제하시겠습니까?"
    );
    if (confirmed) {
      await clearCart();
    }
  };

  // 비활성화 사유 계산 (장바구니 과목 + 신청완료 과목 기준)
  const combinedCredits = totalCredits + orderedCredits;
  const hasTimeConflict = conflictingCourseIds.size > 0;
  const isOverCredits = combinedCredits > 18;
  const isCartEmpty = cartCount === 0;
  const isPriceInvalid = totalPrice <= 0;

  let disabledReason: string | null = null;
  if (isCartEmpty) {
    disabledReason = "장바구니가 비어 있습니다.";
  } else if (isPriceInvalid) {
    disabledReason = "결제 금액은 0원보다 커야 합니다.";
  } else if (hasTimeConflict) {
    disabledReason = "시간표가 중복되는 과목이 있습니다.";
  } else if (isOverCredits) {
    disabledReason = `최대 신청 학점(18학점)을 초과했습니다. (장바구니 ${totalCredits}학점 + 신청완료 ${orderedCredits}학점 = 총 ${combinedCredits}학점)`;
  }

  const isCheckoutDisabled = isCartEmpty || isPriceInvalid || hasTimeConflict || isOverCredits || isSubmitting;

  const handleOpenConfirm = () => {
    if (isCheckoutDisabled) return;
    setIsConfirmModalOpen(true);
  };

  const handleConfirmOrder = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      // 1. 사전 검증 및 Supabase pending 주문 생성
      const res = await createPendingOrder();
      if (!res.success || !res.order) {
        toast.error(res.error || "사전 주문 생성에 실패했습니다.");
        setIsSubmitting(false);
        return;
      }

      const pendingOrder = res.order;
      const orderId = pendingOrder.order_id;
      const orderName = pendingOrder.order_name || "교과목 수강신청";
      const amount = Number(pendingOrder.total_price);

      // 모달 닫기
      setIsConfirmModalOpen(false);

      // 2. 토스페이먼츠 SDK 결제창 호출
      const customerEmail = user?.email || undefined;
      const customerName =
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        customerEmail?.split("@")[0] ||
        "학생";

      await requestTossPayment({
        orderId,
        orderName,
        amount,
        customerEmail,
        customerName,
        customerKey: user?.id,
      });
    } catch (err: any) {
      console.error("Payment request error:", err);
      toast.error(err.message || "결제창 호출 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* 배경 오버레이 (클릭 시 닫힘) */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* 오른쪽 슬라이드 Drawer 패널 */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <aside
          className="w-screen max-w-md bg-white border-l border-zinc-200 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 상단 헤더 */}
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-zinc-900 text-white flex items-center justify-center shadow-xs">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-zinc-900 tracking-tight">
                  내 장바구니{" "}
                  <span className="text-amber-500 font-mono">({cartCount}과목)</span>
                </h2>
                <p className="text-[11px] text-zinc-400">
                  신청할 교과목 목록을 검토하세요
                </p>
              </div>
            </div>

              <div className="flex items-center gap-1.5">
                <Link
                  href="/orders"
                  onClick={onClose}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 bg-white hover:bg-zinc-100 rounded-xl border border-zinc-200 transition-colors cursor-pointer shadow-2xs"
                  title="주문내역 보기"
                >
                  <ReceiptText className="w-3.5 h-3.5 text-zinc-500" />
                  <span>주문내역</span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
                  title="닫기"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
          </div>

          {/* 목록 영역 */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
            {cartCount === 0 ? (
              // 빈 장바구니 안내 (Mascot.jpg 포함)
              <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center p-6">
                <div className="relative w-32 h-32 mb-4 select-none">
                  <Image
                    src="/Mascot.jpg"
                    alt="INU 마스코트"
                    width={128}
                    height={128}
                    className="object-contain drop-shadow-sm"
                    priority
                  />
                </div>
                <h3 className="text-sm font-bold text-zinc-800 tracking-tight">
                  담은 교과목이 없습니다
                </h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-[200px]">
                  과목 카드의 &apos;장바구니 담기&apos; 버튼을 눌러 원하는 강의를 추가해 보세요.
                </p>
              </div>
            ) : (
              // 장바구니 담긴 과목 카드 리스트
              cartItems.map((item) => {
                const c = item.course;
                if (!c) return null;
                const schedule =
                  c["시간표(교시)"] || c["시간표(시간)"] || "시간표 미정";
                const price =
                  c.수강가격 != null
                    ? `${c.수강가격.toLocaleString()}원`
                    : "0원";

                const isConflicted = conflictingCourseIds.has(Number(c.순번));

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl bg-white border transition-all flex flex-col justify-between group ${
                      isConflicted
                        ? "border-red-400 bg-red-50/20 shadow-[0_1px_6px_rgba(239,68,68,0.15)] ring-1 ring-red-300"
                        : "border-zinc-200/90 shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:border-zinc-300"
                    }`}
                  >
                    <div>
                      {/* 이수영역 & 충돌 뱃지 & 삭제 버튼 */}
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[11px] font-semibold text-zinc-500 truncate">
                            {c.이수영역 || c.이수구분}
                          </span>
                          {isConflicted && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-red-100 text-red-700 text-[10px] font-bold shrink-0 animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-red-600" />
                              <span>시간 중복</span>
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(c.순번, c.교과목명)}
                          className="flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-red-600 px-1.5 py-0.5 rounded-md hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          title="장바구니에서 삭제"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>삭제</span>
                        </button>
                      </div>

                      {/* 교과목명 */}
                      <h4
                        className="text-sm font-bold text-zinc-900 tracking-tight leading-snug line-clamp-1 mb-2"
                        title={c.교과목명}
                      >
                        {c.교과목명}
                      </h4>

                      {/* 교수 / 수강가격 정보 */}
                      <div className="flex items-center justify-between text-xs mb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-zinc-600 font-medium text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                          <span>{c.담당교수 || "담당교수 미정"} 교수</span>
                        </span>
                        <span className="font-bold text-zinc-900 font-mono text-xs">
                          {price}
                        </span>
                      </div>

                      {/* 학점 & 시간표 메타 박스 (충돌 시 붉은 강조) */}
                      <div
                        className={`rounded-xl p-2.5 border flex items-center justify-between text-[11px] transition-colors ${
                          isConflicted
                            ? "bg-red-50/80 border-red-200 text-red-800"
                            : "bg-zinc-50 border-zinc-100 text-zinc-500"
                        }`}
                      >
                        <span className="font-semibold text-zinc-700">
                          {c.학점}학점
                        </span>
                        <span
                          className={`truncate max-w-[170px] font-medium ${
                            isConflicted ? "text-red-700 font-bold" : "text-zinc-500"
                          }`}
                          title={schedule}
                        >
                          {schedule}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 하단 요약 및 전체 비우기 영역 */}
          {cartCount > 0 && (
            <div className="p-5 border-t border-zinc-200 bg-zinc-50/90 space-y-3.5">
              {/* 요약 메트릭 박스 */}
              <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">총 과목 수</span>
                  <span className="font-bold text-zinc-800 font-mono">
                    {cartCount}과목
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">총 신청 학점</span>
                  <span
                    className={`font-bold font-mono ${
                      totalCredits + orderedCredits > 18 ? "text-red-600" : "text-zinc-800"
                    }`}
                  >
                    장바구니 {totalCredits}학점 + 신청완료 {orderedCredits}학점 / 최대 18학점
                  </span>
                </div>
                <div className="pt-2 border-t border-zinc-100 flex justify-between items-center">
                  <span className="text-xs font-bold text-zinc-900">
                    총 수강가격
                  </span>
                  <span className="text-base font-bold text-zinc-900 font-mono tracking-tight">
                    {totalPrice.toLocaleString()}원
                  </span>
                </div>
              </div>

              {/* 수강신청(주문)하기 버튼 & 비활성화 이유 안내 */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleOpenConfirm}
                  disabled={isCheckoutDisabled}
                  className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold tracking-tight transition-all shadow-sm ${
                    isCheckoutDisabled
                      ? "bg-zinc-200 text-zinc-400 cursor-not-allowed border border-zinc-200"
                      : "bg-zinc-950 hover:bg-zinc-900 text-white cursor-pointer active:scale-[0.99] group border border-zinc-900"
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                      <span>결제창 연결 중...</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-500 group-hover:scale-125 transition-transform" />
                      <span>결제하기 / 수강신청</span>
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                    </>
                  )}
                </button>

                {disabledReason && (
                  <p className="text-[11px] text-red-500 font-medium text-center flex items-center justify-center gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>{disabledReason}</span>
                  </p>
                )}
              </div>

              {/* 전체 비우기 버튼 */}
              <button
                type="button"
                onClick={handleClearAll}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white hover:bg-red-50 text-zinc-600 hover:text-red-600 border border-zinc-200 hover:border-red-200 text-xs font-semibold tracking-tight transition-colors shadow-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>장바구니 전체 비우기</span>
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* 주문 확인 모달 다이얼로그 */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-zinc-100 flex flex-col space-y-5 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 상단 안내 */}
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center mb-2 shadow-xs">
                <CheckCircle className="w-6 h-6 text-amber-500" />
              </div>
              <h3 className="text-base font-bold text-zinc-900 tracking-tight">
                수강신청 결제를 진행하시겠습니까?
              </h3>
              <p className="text-xs text-zinc-500">
                토스페이먼츠 안전 결제창으로 이동하여 결제를 진행합니다.
              </p>
            </div>

            {/* 주문 내역 요약 박스 */}
            <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">신청 과목 수</span>
                <span className="font-bold text-zinc-900 font-mono">
                  {cartCount}과목
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">총 신청 학점</span>
                <span className="font-bold text-zinc-900 font-mono">
                  {totalCredits}학점
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-200/60 flex justify-between items-center">
                <span className="font-bold text-zinc-900">총 수강가격</span>
                <span className="text-sm font-bold text-amber-600 font-mono">
                  {totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>

            {/* 버튼 액션 */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                disabled={isSubmitting}
                className="py-2.5 px-4 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 font-semibold text-xs tracking-tight transition-colors cursor-pointer disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={isSubmitting}
                className="py-2.5 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-white font-bold text-xs tracking-tight transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed border border-zinc-900"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                    <span>결제창 연결 중...</span>
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>결제창 열기</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
