"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingCart,
  Trash2,
  AlertTriangle,
  ArrowRight,
  Loader2,
  CheckCircle,
  CreditCard,
  Clock,
  BookOpen,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { requestTossPayment } from "@/lib/tosspayments";
import { toast } from "sonner";

export default function CartPageContent() {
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
    createPendingOrder,
  } = useCart();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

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

  const isCheckoutDisabled =
    isCartEmpty || isPriceInvalid || hasTimeConflict || isOverCredits || isSubmitting;

  const handleClearAll = async () => {
    if (cartCount === 0) return;
    const confirmed = window.confirm(
      "장바구니에 담긴 모든 교과목을 삭제하시겠습니까?"
    );
    if (confirmed) {
      await clearCart();
    }
  };

  const handleOpenConfirm = () => {
    if (isCheckoutDisabled) return;
    setIsConfirmModalOpen(true);
  };

  const handleConfirmPayment = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      // 1. 사전 검증 및 pending 상태 주문 생성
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
    <div className="space-y-6">
      {cartCount === 0 ? (
        // 장바구니가 빈 경우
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
            장바구니에 담긴 교과목이 없습니다
          </h3>
          <p className="text-xs text-zinc-400 mb-6 max-w-xs mx-auto">
            원하는 강의를 찾아 장바구니에 담은 후 수강신청 결제를 진행해 보세요.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold transition-all shadow-sm"
          >
            교과목 둘러보기
          </Link>
        </div>
      ) : (
        // 장바구니 품목 목록 및 우측 결제 요약 카드 레이아웃
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 좌측 과목 리스트 (2열) */}
          <div className="lg:col-span-2 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-zinc-600">
                담긴 교과목 ({cartCount}개)
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-medium text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
              >
                전체 비우기
              </button>
            </div>

            {cartItems.map((item) => {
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
                  className={`p-5 rounded-2xl bg-white border transition-all flex flex-col justify-between group ${
                    isConflicted
                      ? "border-red-400 bg-red-50/20 shadow-[0_1px_6px_rgba(239,68,68,0.15)] ring-1 ring-red-300"
                      : "border-zinc-200/90 shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:border-zinc-300"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-semibold text-zinc-500 truncate">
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
                        className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-red-600 px-2 py-1 rounded-md hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        title="장바구니에서 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>삭제</span>
                      </button>
                    </div>

                    <h4 className="text-base font-bold text-zinc-900 tracking-tight leading-snug mb-2">
                      {c.교과목명}
                    </h4>

                    <div className="flex flex-wrap items-center justify-between text-xs text-zinc-600 mb-3 gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                        <span>{c.담당교수 || "담당교수 미정"} 교수</span>
                      </span>
                      <span className="font-bold font-mono text-zinc-900">
                        {price}
                      </span>
                    </div>

                    <div
                      className={`rounded-xl p-3 border flex items-center justify-between text-xs transition-colors ${
                        isConflicted
                          ? "bg-red-50/80 border-red-200 text-red-800"
                          : "bg-zinc-50 border-zinc-100 text-zinc-500"
                      }`}
                    >
                      <span className="font-semibold text-zinc-700">
                        {c.학점}학점
                      </span>
                      <span
                        className={`truncate max-w-[200px] font-medium ${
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
            })}
          </div>

          {/* 우측 결제 요약 카드 (1열 고정) */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-6 border border-zinc-200 shadow-xs space-y-4 sticky top-6">
              <h3 className="text-base font-bold text-zinc-900 tracking-tight flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-500" />
                <span>결제 요약</span>
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500 font-medium">총 신청 과목 수</span>
                  <span className="font-bold text-zinc-900 font-mono">
                    {cartCount}과목
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500 font-medium">총 신청 학점</span>
                  <span
                    className={`font-bold font-mono ${
                      combinedCredits > 18 ? "text-red-600" : "text-zinc-900"
                    }`}
                  >
                    장바구니 {totalCredits}학점 + 신청완료 {orderedCredits}학점 / 최대 18학점
                  </span>
                </div>
                <div className="pt-3 border-t border-zinc-100 flex justify-between items-center">
                  <span className="text-xs font-bold text-zinc-900">총 결제금액</span>
                  <span className="text-lg font-bold text-zinc-900 font-mono tracking-tight text-amber-600">
                    {totalPrice.toLocaleString()}원
                  </span>
                </div>
              </div>

              {/* 결제하기/수강신청하기 버튼 */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleOpenConfirm}
                  disabled={isCheckoutDisabled}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-xs font-bold tracking-tight transition-all shadow-sm ${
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
            </div>
          </div>
        </div>
      )}

      {/* 결제 확인 대화상자 */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-zinc-100 flex flex-col space-y-5 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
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
                <span className="font-bold text-zinc-900">총 결제금액</span>
                <span className="text-sm font-bold text-amber-600 font-mono">
                  {totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>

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
                onClick={handleConfirmPayment}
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
